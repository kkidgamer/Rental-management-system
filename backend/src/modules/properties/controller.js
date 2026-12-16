import { z } from 'zod';
import { db } from '../../database/knex.js';

// Coerce booleans from query strings robustly: "true"/"false" (and 1/0) map correctly.
const coerceBoolean = z.preprocess(
  (v) => {
    if (v === 'true' || v === '1' || v === true) return true;
    if (v === 'false' || v === '0' || v === false) return false;
    if (v === undefined) return undefined;
    return Boolean(v);
  },
  z.boolean()
);

// amenities may arrive as repeated params (amenities=id1&amenities=id2) or a
// single comma-separated string; normalize to an array of UUIDs.
const amenitiesParam = z.preprocess(
  (v) => {
    if (v === undefined || v === null || v === '') return undefined;
    if (Array.isArray(v)) return v.flat();
    if (typeof v === 'string') return v.split(',').map((s) => s.trim()).filter(Boolean);
    return v;
  },
  z.array(z.string().uuid()).optional()
);

const searchQuery = z.object({
  county: z.string().optional(),
  town: z.string().optional(),
  estate: z.string().optional(),
  minRent: z.coerce.number().int().positive().optional(),
  maxRent: z.coerce.number().int().positive().optional(),
  propertyType: z.enum(['single_room', 'bedsitter', 'studio', 'one_bedroom', 'two_bedroom', 'three_bedroom', 'four_plus_bedroom', 'shared', 'standalone_house']).optional(),
  bedrooms: z.coerce.number().int().min(0).max(10).optional(),
  bathrooms: z.coerce.number().int().min(0).max(10).optional(),
  furnished: coerceBoolean.optional(),
  amenities: amenitiesParam,
  availableOnly: coerceBoolean.default(true),
  sort: z.enum(['recent', 'rent_asc', 'rent_desc', 'availability_confirmed']).default('recent'),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(50).default(20),
});

const createPropertyBody = z.object({
  title: z.string().min(5).max(150),
  description: z.string().min(20).max(5000),
  locationId: z.string().uuid(),
  propertyType: z.enum(['apartment_block', 'standalone_house', 'gated_community', 'commercial']),
  amenities: z.array(z.string().uuid()).optional(),
});

export async function searchProperties(req, res) {
  const parsed = searchQuery.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.flatten().fieldErrors } });
  }
  const { county, town, estate, minRent, maxRent, propertyType, bedrooms, bathrooms, furnished, amenities, availableOnly, sort, page, limit } = parsed.data;
  const offset = (page - 1) * limit;
  let q = db('properties as p')
    .join('locations as l', 'p.location_id', 'l.id')
    .leftJoin('units as u', 'u.property_id', 'p.id')
    .select(
      'p.id', 'p.title', 'p.description', 'p.status', 'p.property_type',
      'l.county', 'l.town', 'l.estate',
      db.raw('coalesce(min(u.rent)) as min_rent'),
      db.raw('coalesce(max(u.rent)) as max_rent'),
      db.raw('coalesce(bool_or(u.availability = \'available\'), false) as has_available_unit')
    )
    .groupBy('p.id', 'p.title', 'p.description', 'p.status', 'p.property_type', 'l.county', 'l.town', 'l.estate')
    .where('p.status', 'published');
  if (county) q = q.andWhere('l.county', 'ILIKE', `%${county}%`);
  if (town) q = q.andWhere('l.town', 'ILIKE', `%${town}%`);
  if (estate) q = q.andWhere('l.estate', 'ILIKE', `%${estate}%`);
  if (propertyType) q = q.andWhere('p.property_type', propertyType);
  // Rent filtering for multi-unit properties: a property matches if it has at
  // least one unit within the tenant's budget [minRent, maxRent].
  //   maxRent only        -> some unit is affordable (min rent <= maxRent)
  //   minRent only        -> some unit is premium (max rent >= minRent)
  //   both                -> some unit falls within the range
  if (minRent || maxRent) {
    const clauses = [];
    if (minRent && maxRent) clauses.push('u2.rent BETWEEN ? AND ?');
    else if (minRent) clauses.push('u2.rent >= ?');
    else clauses.push('u2.rent <= ?');
    const params = minRent && maxRent ? [minRent, maxRent] : minRent ? [minRent] : [maxRent];
    q = q.andWhereRaw(`EXISTS (SELECT 1 FROM units u2 WHERE u2.property_id = p.id AND ${clauses[0]})`, params);
  }
  if (bedrooms !== undefined) q = q.havingRaw('bool_or(u.bedrooms = ?)', [bedrooms]);
  if (bathrooms !== undefined) q = q.havingRaw('bool_or(u.bathrooms = ?)', [bathrooms]);
  if (furnished !== undefined) q = q.havingRaw('bool_or(u.furnished = ?)', [furnished]);
  if (availableOnly) q = q.havingRaw('bool_or(u.availability = \'available\')');
  if (amenities && amenities.length) {
    // Property must include ALL requested amenities (EXISTS subquery per amenity).
    const clauses = amenities.map(() => 'EXISTS (SELECT 1 FROM property_amenities pa WHERE pa.property_id = p.id AND pa.amenity_id = ?)');
    q = q.andWhereRaw(clauses.join(' AND '), amenities);
  }
  if (sort === 'rent_asc') q = q.orderBy('min_rent', 'asc');
  else if (sort === 'rent_desc') q = q.orderBy('min_rent', 'desc');
  else if (sort === 'availability_confirmed') q = q.orderBy('p.availability_confirmed_at', 'desc').nullsLast();
  else q = q.orderBy('p.created_at', 'desc');
  q = q.limit(limit).offset(offset);
  // Count query mirrors the same filters so pagination totals agree with results.
  const countQuery2 = db('properties as p')
    .join('locations as l', 'p.location_id', 'l.id')
    .leftJoin('units as u', 'u.property_id', 'p.id')
    .select(db.raw('count(distinct p.id) as count'))
    .groupBy('p.id', 'l.county', 'l.town', 'l.estate', 'p.property_type');
  if (county) countQuery2.andWhere('l.county', 'ILIKE', `%${county}%`);
  if (town) countQuery2.andWhere('l.town', 'ILIKE', `%${town}%`);
  if (estate) countQuery2.andWhere('l.estate', 'ILIKE', `%${estate}%`);
  if (propertyType) countQuery2.andWhere('p.property_type', propertyType);
  // Rent filtering: same EXISTS logic as the page query so totals agree.
  if (minRent || maxRent) {
    const clauses = [];
    if (minRent && maxRent) clauses.push('u2.rent BETWEEN ? AND ?');
    else if (minRent) clauses.push('u2.rent >= ?');
    else clauses.push('u2.rent <= ?');
    const params = minRent && maxRent ? [minRent, maxRent] : minRent ? [minRent] : [maxRent];
    countQuery2.andWhereRaw(`EXISTS (SELECT 1 FROM units u2 WHERE u2.property_id = p.id AND ${clauses[0]})`, params);
  }
  if (bedrooms !== undefined) countQuery2.havingRaw('bool_or(u.bedrooms = ?)', [bedrooms]);
  if (bathrooms !== undefined) countQuery2.havingRaw('bool_or(u.bathrooms = ?)', [bathrooms]);
  if (furnished !== undefined) countQuery2.havingRaw('bool_or(u.furnished = ?)', [furnished]);
  if (availableOnly) countQuery2.havingRaw('bool_or(u.availability = \'available\')');
  if (amenities && amenities.length) {
    const clauses = amenities.map(() => 'EXISTS (SELECT 1 FROM property_amenities pa WHERE pa.property_id = p.id AND pa.amenity_id = ?)');
    countQuery2.andWhereRaw(clauses.join(' AND '), amenities);
  }
  // Only published properties appear in public search results
  countQuery2.andWhere('p.status', 'published');
  const countRows = await countQuery2;
  const total = countRows.reduce((sum, row) => sum + Number(row.count), 0);
  const rows = await q;
  return res.json({
    success: true,
    data: rows,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

export async function getProperty(req, res) {
  const { id } = req.params;
  const isAdmin = req.user?.roles?.includes('admin');
  // Public sees only published; admins see any status
  let q = db('properties as p')
    .join('locations as l', 'p.location_id', 'l.id')
    .select('p.*', 'l.county', 'l.town', 'l.estate')
    .where('p.id', id);
  if (!isAdmin) q = q.where('p.status', 'published');
  const prop = await q.first();
  if (!prop) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Property not found' } });
  const units = await db('units').where('property_id', id);
  const images = await db('property_images').where('property_id', id).orderBy('sort_order', 'asc');
  const amenities = await db('amenities as a')
    .join('property_amenities as pa', 'a.id', 'pa.amenity_id')
    .where('pa.property_id', id)
    .select('a.id', 'a.name');
  return res.json({ success: true, data: { ...prop, units, images, amenities } });
}

export async function createProperty(req, res) {
  const parsed = createPropertyBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.flatten().fieldErrors } });
  }
  const { title, description, locationId, propertyType, amenities = [] } = parsed.data;
  const [prop] = await db('properties')
    .insert({ advertiser_id: req.user.id, location_id: locationId, title, description, property_type: propertyType, status: 'draft' })
    .returning('*');
  if (amenities.length) {
    await db('property_amenities').insert(amenities.map((a) => ({ property_id: prop.id, amenity_id: a })));
  }
  return res.status(201).json({ success: true, data: prop });
}

const updatePropertyBody = z.object({
  title: z.string().min(5).max(150).optional(),
  description: z.string().min(20).max(5000).optional(),
  locationId: z.string().uuid().optional(),
  propertyType: z.enum(['apartment_block', 'standalone_house', 'gated_community', 'commercial']).optional(),
  amenities: z.array(z.string().uuid()).optional(),
}).strict(); // reject unknown fields

export async function updateProperty(req, res) {
  const { id } = req.params;
  const parsed = updatePropertyBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.flatten().fieldErrors } });
  }
  const prop = await db('properties').where('id', id).where('advertiser_id', req.user.id).first();
  if (!prop) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Property not found' } });
  const { title, description, locationId, propertyType, amenities } = parsed.data;
  const updates = { updated_at: new Date() };
  if (title !== undefined) updates.title = title;
  if (description !== undefined) updates.description = description;
  if (locationId !== undefined) updates.location_id = locationId;
  if (propertyType !== undefined) updates.property_type = propertyType;
  await db('properties').where('id', id).update(updates);
  if (amenities !== undefined) {
    await db('property_amenities').where('property_id', id).del();
    if (amenities.length) {
      await db('property_amenities').insert(amenities.map((a) => ({ property_id: id, amenity_id: a })));
    }
  }
  return res.json({ success: true, data: { id } });
}

export async function archiveProperty(req, res) {
  const { id } = req.params;
  await db('properties').where('id', id).where('advertiser_id', req.user.id).update({ status: 'unavailable', updated_at: new Date() });
  return res.json({ success: true, data: { id } });
}

const createUnitBody = z.object({
  unitType: z.enum(['single_room', 'bedsitter', 'studio', 'one_bedroom', 'two_bedroom', 'three_bedroom', 'four_plus_bedroom', 'shared', 'standalone_house']),
  rent: z.number().int().positive(),
  deposit: z.number().int().positive(),
  bedrooms: z.number().int().min(0).max(10),
  bathrooms: z.number().int().min(0).max(10),
  furnished: z.boolean(),
  waterAvailability: z.enum(['constant', 'scheduled', 'borehole', 'none']),
  electricity: z.enum(['grid', 'solar', 'backup_generator', 'none']),
  security: z.enum(['gate_guard', 'cctv', 'electric_fence', 'none']),
  amenities: z.array(z.string().uuid()).optional(),
});

export async function createUnit(req, res) {
  const { id: propertyId } = req.params;
  const parsed = createUnitBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.flatten().fieldErrors } });
  }
  const prop = await db('properties').where('id', propertyId).where('advertiser_id', req.user.id).first();
  if (!prop) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Property not found' } });
  const { unitType, rent, deposit, bedrooms, bathrooms, furnished, waterAvailability, electricity, security, amenities = [] } = parsed.data;
  const [unit] = await db('units')
    .insert({
      property_id: propertyId, unit_type: unitType, rent, deposit, bedrooms, bathrooms,
      furnished, water_availability: waterAvailability, electricity, security,
    })
    .returning('*');
  if (amenities.length) {
    await db('property_amenities').insert(amenities.map((a) => ({ property_id: propertyId, amenity_id: a })));
  }
  return res.status(201).json({ success: true, data: unit });
}

const updateAvailabilityBody = z.object({
  status: z.enum(['available', 'occupied', 'unavailable']),
  availableFrom: z.string().datetime().optional(),
});

export async function updateAvailability(req, res) {
  const { id } = req.params;
  const parsed = updateAvailabilityBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.flatten().fieldErrors } });
  }
  const unit = await db('units')
    .where('units.id', id)
    .join('properties', 'units.property_id', 'properties.id')
    .where('properties.advertiser_id', req.user.id)
    .first();
  if (!unit) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Unit not found' } });
  const updates = { availability: parsed.data.status, updated_at: new Date() };
  if (parsed.data.status === 'available') updates.availability_confirmed_at = new Date();
  await db('units').where('id', id).update(updates);
  return res.json({ success: true, data: { id } });
}
