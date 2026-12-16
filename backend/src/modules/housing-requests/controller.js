import { z } from 'zod';
import { db } from '../../database/knex.js';

const createHousingRequestBody = z.object({
  locationId: z.string().uuid(),
  maxRent: z.number().int().positive(),
  depositPreference: z.enum(['flexible', 'one_month', 'two_months', 'three_months']),
  propertyType: z.enum(['single_room', 'bedsitter', 'studio', 'one_bedroom', 'two_bedroom', 'three_bedroom', 'four_plus_bedroom', 'shared', 'standalone_house']).optional(),
  requiredAmenities: z.array(z.string().uuid()).optional(),
  preferredAmenities: z.array(z.string().uuid()).optional(),
  moveInDate: z.string().date().optional(),
  notes: z.string().max(1000).optional(),
});

export async function createHousingRequest(req, res) {
  const parsed = createHousingRequestBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.flatten().fieldErrors } });
  }
  const { locationId, maxRent, depositPreference, propertyType, requiredAmenities = [], preferredAmenities = [], moveInDate, notes } = parsed.data;
  const [reqRow] = await db('housing_requests')
    .insert({ tenant_id: req.user.id, location_id: locationId, max_rent: maxRent, deposit_preference: depositPreference, property_type: propertyType, move_in_date: moveInDate, notes, status: 'active' })
    .returning('*');
  return res.status(201).json({ success: true, data: reqRow });
}

export async function housingRequests(req, res) {
  const locationId = req.query.locationId;
  const maxRent = req.query.maxRent;
  const propertyType = req.query.propertyType;
  const page = parseInt(req.query.page || '1', 10);
  const limit = Math.min(parseInt(req.query.limit || '20', 10), 50);
  const offset = (page - 1) * limit;

  // Count query mirrors the filters so pagination totals agree with results.
  const countQuery = db('housing_requests as hr')
    .join('users as u', 'hr.tenant_id', 'u.id')
    .join('locations as l', 'hr.location_id', 'l.id')
    .select(db.raw('count(*) as count'))
    .where('hr.status', 'active');
  if (locationId) countQuery.andWhere('hr.location_id', locationId);
  if (maxRent) countQuery.andWhere('hr.max_rent', '<=', parseInt(maxRent, 10));
  if (propertyType) countQuery.andWhere('hr.property_type', propertyType);
  const countRows = await countQuery;
  const total = Number(countRows[0]?.count || 0);

  let q = db('housing_requests as hr')
    .join('users as u', 'hr.tenant_id', 'u.id')
    .join('locations as l', 'hr.location_id', 'l.id')
    .select('hr.id', 'hr.max_rent as maxRent', 'hr.deposit_preference as depositPreference', 'hr.property_type as propertyType', 'hr.move_in_date as moveInDate', 'hr.notes', 'hr.status', 'hr.created_at',
      'u.id as tenantId', 'u.name as tenantName', 'u.phone as tenantPhone',
      'l.county', 'l.town', 'l.estate')
    .where('hr.status', 'active');
  if (locationId) q = q.andWhere('hr.location_id', locationId);
  if (maxRent) q = q.andWhere('hr.max_rent', '<=', parseInt(maxRent, 10));
  if (propertyType) q = q.andWhere('hr.property_type', propertyType);

  const rows = await q.orderBy('hr.created_at', 'desc').limit(limit).offset(offset);
  return res.json({ success: true, data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
}
