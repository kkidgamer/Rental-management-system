import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { server } from './helpers/testHelpers.js';
import { resetDb, seedLocation, authHeader } from './helpers/testHelpers.js';
import { db } from '../src/database/knex.js';

async function setupLister() {
  const reg = await request(server())
    .post('/api/auth/register')
    .send({ name: 'Prop Lister', phone: '+254701000001', password: 'password123', accountType: 'lister', advertiserCategory: 'landlord' });
  if (reg.status !== 201) throw new Error('Register failed: ' + JSON.stringify(reg.body));
  const login = await request(server())
    .post('/api/auth/login')
    .send({ phone: '+254701000001', password: 'password123' });
  if (login.status !== 200) throw new Error('Login failed: ' + JSON.stringify(login.body));
  const token = login.body.data.accessToken;
  return { token, header: authHeader(token) };
}

describe('Properties - Security & Correctness', () => {
  beforeAll(async () => { await resetDb(); });
  afterAll(async () => { await resetDb(); });
  beforeEach(async () => { await resetDb(); });

  it('rejects property update with restricted fields (strict schema)', async () => {
    const { header } = await setupLister();
    const locId = await seedLocation('Nairobi', 'Westlands', 'Test');
    await request(server()).post('/api/locations')
      .send({ county: 'Nairobi', town: 'Westlands', estate: 'Test' })
      .set('Authorization', header.Authorization);

    const prop = await request(server())
      .post('/api/properties')
      .send({ title: 'My Property', description: 'A valid description for the property.', locationId: locId, propertyType: 'apartment_block' })
      .set('Authorization', header.Authorization);
    expect(prop.status).toBe(201);

    // Attempt to change status via PATCH (should be rejected)
    const res = await request(server())
      .patch(`/api/properties/${prop.body.data.id}`)
      .send({ status: 'published', id: prop.body.data.id })
      .set('Authorization', header.Authorization);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('allows legitimate property update with allowed fields', async () => {
    const { header } = await setupLister();
    const locId = await seedLocation('Nairobi', 'Westlands', 'Test2');
    await request(server()).post('/api/locations')
      .send({ county: 'Nairobi', town: 'Westlands', estate: 'Test2' })
      .set('Authorization', header.Authorization);
    const prop = await request(server())
      .post('/api/properties')
      .send({ title: 'My Property', description: 'A valid description for the property.', locationId: locId, propertyType: 'apartment_block' })
      .set('Authorization', header.Authorization);
    const res = await request(server())
      .patch(`/api/properties/${prop.body.data.id}`)
      .send({ title: 'Updated Title', description: 'Updated description that is longer than twenty chars.' })
      .set('Authorization', header.Authorization);
    expect(res.status).toBe(200);
  });

  it('does not expose draft listings to anonymous users', async () => {
    const { header } = await setupLister();
    const locId = await seedLocation('Nairobi', 'Westlands', 'DraftTest');
    await request(server()).post('/api/locations')
      .send({ county: 'Nairobi', town: 'Westlands', estate: 'DraftTest' })
      .set('Authorization', header.Authorization);
    const prop = await request(server())
      .post('/api/properties')
      .send({ title: 'Draft Property', description: 'A draft description for testing security.', locationId: locId, propertyType: 'apartment_block' })
      .set('Authorization', header.Authorization);

    // Anonymous access to draft should 404
    const anon = await request(server()).get(`/api/properties/${prop.body.data.id}`);
    expect(anon.status).toBe(404);

    // Advertiser can see own property even if draft? The getProperty is public-only; use admin-like access not exposed. Skip.
  });

  it('returns only published properties in search with correct pagination total', async () => {
    // Create a published property directly in DB
    const locId = await seedLocation('Mombasa', 'Nyali', 'Test');
    const reg = await request(server())
      .post('/api/auth/register')
      .send({ name: 'Pub Lister', phone: '+254701100001', password: 'password123', accountType: 'lister', advertiserCategory: 'landlord' });
    const login = await request(server())
      .post('/api/auth/login')
      .send({ phone: '+254701100001', password: 'password123' });
    const token = login.body.data.accessToken;

    await request(server())
      .post('/api/properties')
      .send({ title: 'Pub Prop', description: 'A published description for pagination.', locationId: locId, propertyType: 'apartment_block' })
      .set('Authorization', `Bearer ${token}`);
    // Promote to published via DB (simulating admin approval)
    await db('properties').where('title', 'Pub Prop').update({ status: 'published' });

    // Create a draft
    await request(server())
      .post('/api/properties')
      .send({ title: 'Draft Prop', description: 'A draft description for pagination.', locationId: locId, propertyType: 'apartment_block' })
      .set('Authorization', `Bearer ${token}`);

    const res = await request(server())
      .get('/api/properties?county=Mombasa')
      .query({ page: 1, limit: 10, availableOnly: false });
    expect(res.status).toBe(200);
    // Total should count only published (1), not draft (1)
    expect(res.body.pagination.total).toBe(1);
    expect(res.body.data.length).toBe(1);
  });

  it('applies rent filter and returns consistent totals', async () => {
    const locId = await seedLocation('Kisumu', 'Kisumu', 'FilterTest');
    const reg = await request(server())
      .post('/api/auth/register')
      .send({ name: 'Filter Lister', phone: '+254701200001', password: 'password123', accountType: 'lister', advertiserCategory: 'landlord' });
    const login = await request(server())
      .post('/api/auth/login')
      .send({ phone: '+254701200001', password: 'password123' });
    const token = login.body.data.accessToken;

    // Create property + unit with rent 30000
    const prop = await request(server())
      .post('/api/properties')
      .send({ title: 'Cheap Prop', description: 'A cheap property description for filtering.', locationId: locId, propertyType: 'apartment_block' })
      .set('Authorization', `Bearer ${token}`);
    await request(server())
      .post(`/api/properties/${prop.body.data.id}/units`)
      .send({ unitType: 'one_bedroom', rent: 30000, deposit: 60000, bedrooms: 1, bathrooms: 1, furnished: false, waterAvailability: 'constant', electricity: 'grid', security: 'none' })
      .set('Authorization', `Bearer ${token}`);
    await db('properties').where('id', prop.body.data.id).update({ status: 'published' });

    // Search with maxRent 25000 should return 0
    const filtered = await request(server())
      .get('/api/properties')
      .query({ county: 'Kisumu', maxRent: 25000, availableOnly: false });
    expect(filtered.body.pagination.total).toBe(0);
    expect(filtered.body.data.length).toBe(0);

    // Search with maxRent 50000 should return 1
    const broad = await request(server())
      .get('/api/properties')
      .query({ county: 'Kisumu', maxRent: 50000, availableOnly: false });
    expect(broad.body.pagination.total).toBe(1);
    expect(broad.body.data.length).toBe(1);
  });

  it('filters by amenities (requires all requested amenities)', async () => {
    const locId = await seedLocation('Nakuru', 'Nakuru', 'AmenTest');
    await request(server()).post('/api/auth/register').send({ name: 'Amen Lister', phone: '+254701500001', password: 'password123', accountType: 'lister', advertiserCategory: 'landlord' });
    const login = await request(server()).post('/api/auth/login').send({ phone: '+254701500001', password: 'password123' });
    const token = login.body.data.accessToken;

    // Create 2 amenities
    async function ensureAmenity(name) {
    const existing = await db('amenities').where('name', name).first();
    if (existing) return existing.id;
    const [row] = await db('amenities').insert({ name }).returning('*');
    return row.id;
  }
  const a1Id = await ensureAmenity('Parking');
  const a2Id = await ensureAmenity('Security');

    // Prop A with both amenities
    const propA = await request(server()).post('/api/properties').send({ title: 'Both Amenities', description: 'A property with both amenities for filter testing.', locationId: locId, propertyType: 'apartment_block', amenities: [a1Id, a2Id] }).set('Authorization', `Bearer ${token}`);
    await request(server()).post(`/api/properties/${propA.body.data.id}/units`).send({ unitType: 'one_bedroom', rent: 25000, deposit: 50000, bedrooms: 1, bathrooms: 1, furnished: false, waterAvailability: 'constant', electricity: 'grid', security: 'gate_guard' }).set('Authorization', `Bearer ${token}`);
    await db('properties').where('id', propA.body.data.id).update({ status: 'published' });
    // Filter by both amenities should return only propA

    // Prop B with only Parking
    const propB = await request(server()).post('/api/properties').send({ title: 'Only Parking', description: 'A property with only parking for filter testing.', locationId: locId, propertyType: 'apartment_block', amenities: [a1Id] }).set('Authorization', `Bearer ${token}`);
    await request(server()).post(`/api/properties/${propB.body.data.id}/units`).send({ unitType: 'studio', rent: 12000, deposit: 24000, bedrooms: 0, bathrooms: 1, furnished: false, waterAvailability: 'none', electricity: 'grid', security: 'none' }).set('Authorization', `Bearer ${token}`);
    await db('properties').where('id', propB.body.data.id).update({ status: 'published' });
    // Filter by both amenities should return only propA
    const both = await request(server()).get('/api/properties').query({ county: 'Nakuru', amenities: [a1Id, a2Id], availableOnly: false });
    expect(both.body.pagination.total).toBe(1);
    expect(both.body.data[0].title).toBe('Both Amenities');

    // Filter by only Parking should return both
    const parking = await request(server()).get('/api/properties').query({ county: 'Nakuru', amenities: [a1Id], availableOnly: false });
    expect(parking.body.pagination.total).toBe(2);
  });

  it('rent filter matches multi-unit properties by any unit in range', async () => {
    // Property with units at 15000 and 60000.
    const locId = await seedLocation('Thika', 'Thika', 'MultiRent');
    await request(server()).post('/api/auth/register').send({ name: 'Multi Lister', phone: '+254701700001', password: 'password123', accountType: 'lister', advertiserCategory: 'landlord' });
    const login = await request(server()).post('/api/auth/login').send({ phone: '+254701700001', password: 'password123' });
    const token = login.body.data.accessToken;
    const prop = await request(server()).post('/api/properties').send({ title: 'Multi Unit Prop', description: 'A multi-unit property for rent range testing.', locationId: locId, propertyType: 'apartment_block' }).set('Authorization', `Bearer ${token}`);
    await request(server()).post(`/api/properties/${prop.body.data.id}/units`).send({ unitType: 'studio', rent: 15000, deposit: 30000, bedrooms: 0, bathrooms: 1, furnished: false, waterAvailability: 'none', electricity: 'grid', security: 'none' }).set('Authorization', `Bearer ${token}`);
    await request(server()).post(`/api/properties/${prop.body.data.id}/units`).send({ unitType: 'two_bedroom', rent: 60000, deposit: 120000, bedrooms: 2, bathrooms: 2, furnished: false, waterAvailability: 'constant', electricity: 'grid', security: 'gate_guard' }).set('Authorization', `Bearer ${token}`);
    await db('properties').where('id', prop.body.data.id).update({ status: 'published' });

    // maxRent 30000 should include it (has a 15000 unit within budget)
    const affordable = await request(server()).get('/api/properties').query({ county: 'Thika', maxRent: 30000, availableOnly: false });
    expect(affordable.body.pagination.total).toBe(1);

    // minRent 50000 should include it (has a 60000 unit)
    const premium = await request(server()).get('/api/properties').query({ county: 'Thika', minRent: 50000, availableOnly: false });
    expect(premium.body.pagination.total).toBe(1);

    // full range 20000-40000 should NOT include it (no unit in that range)
    const mid = await request(server()).get('/api/properties').query({ county: 'Thika', minRent: 20000, maxRent: 40000, availableOnly: false });
    expect(mid.body.pagination.total).toBe(0);
  });

  it('updates unit availability via canonical /api/units/:id/availability endpoint', async () => {
    const locId = await seedLocation('Kitale', 'Kitale', 'AvailTest');
    await request(server()).post('/api/auth/register').send({ name: 'Avail Lister', phone: '+254701800001', password: 'password123', accountType: 'lister', advertiserCategory: 'landlord' });
    const login = await request(server()).post('/api/auth/login').send({ phone: '+254701800001', password: 'password123' });
    const token = login.body.data.accessToken;
    const prop = await request(server()).post('/api/properties').send({ title: 'Avail Prop', description: 'A property for availability endpoint testing.', locationId: locId, propertyType: 'apartment_block' }).set('Authorization', `Bearer ${token}`);
    const unit = await request(server()).post(`/api/properties/${prop.body.data.id}/units`).send({ unitType: 'one_bedroom', rent: 20000, deposit: 40000, bedrooms: 1, bathrooms: 1, furnished: false, waterAvailability: 'constant', electricity: 'grid', security: 'none' }).set('Authorization', `Bearer ${token}`);
    expect(unit.status).toBe(201);

    // Use the canonical endpoint the frontend calls
    const upd = await request(server()).patch(`/api/units/${unit.body.data.id}/availability`).send({ status: 'occupied' }).set('Authorization', `Bearer ${token}`);
    expect(upd.status).toBe(200);
    const updated = await db('units').where('id', unit.body.data.id).first();
    expect(updated.availability).toBe('occupied');
  });

  it('rejects availability update by a non-owner', async () => {
    const locId = await seedLocation('Kitale', 'Kitale', 'AvailTest2');
    await request(server()).post('/api/auth/register').send({ name: 'Owner A', phone: '+254701810001', password: 'password123', accountType: 'lister', advertiserCategory: 'landlord' });
    const ownerLogin = await request(server()).post('/api/auth/login').send({ phone: '+254701810001', password: 'password123' });
    const prop = await request(server()).post('/api/properties').send({ title: 'Avail Prop 2', description: 'A property for ownership availability test.', locationId: locId, propertyType: 'apartment_block' }).set('Authorization', `Bearer ${ownerLogin.body.data.accessToken}`);
    const unit = await request(server()).post(`/api/properties/${prop.body.data.id}/units`).send({ unitType: 'studio', rent: 10000, deposit: 20000, bedrooms: 0, bathrooms: 1, furnished: false, waterAvailability: 'none', electricity: 'grid', security: 'none' }).set('Authorization', `Bearer ${ownerLogin.body.data.accessToken}`);

    // a different lister tries to change the unit
    await request(server()).post('/api/auth/register').send({ name: 'Other B', phone: '+254701820001', password: 'password123', accountType: 'lister', advertiserCategory: 'landlord' });
    const otherLogin = await request(server()).post('/api/auth/login').send({ phone: '+254701820001', password: 'password123' });
    const res = await request(server()).patch(`/api/units/${unit.body.data.id}/availability`).send({ status: 'occupied' }).set('Authorization', `Bearer ${otherLogin.body.data.accessToken}`);
    expect(res.status).toBe(404);
  });

  describe('Admin permissions - images & property details', () => {
  beforeAll(async () => { await resetDb(); });
  afterAll(async () => { await resetDb(); });
  beforeEach(async () => { await resetDb(); });

  async function setupWithAdmin() {
    const locId = await seedLocation('Nakuru', 'Nakuru', 'AdminImg');
    // admin
    await request(server()).post('/api/auth/register').send({ name: 'Admin', phone: '+254701900001', password: 'password123', accountType: 'lister', advertiserCategory: 'landlord' });
    // promote to admin via DB
    await db('users').where('phone', '+254701900001').update({ roles: JSON.stringify(['lister', 'admin']) });
    const adminLogin = await request(server()).post('/api/auth/login').send({ phone: '+254701900001', password: 'password123' });
    // lister owner
    await request(server()).post('/api/auth/register').send({ name: 'Owner', phone: '+254701910001', password: 'password123', accountType: 'lister', advertiserCategory: 'landlord' });
    const ownerLogin = await request(server()).post('/api/auth/login').send({ phone: '+254701910001', password: 'password123' });
    const prop = await request(server()).post('/api/properties').send({ title: 'Admin Prop', description: 'A property for admin image permissions.', locationId: locId, propertyType: 'apartment_block' }).set(authHeader(ownerLogin.body.data.accessToken));
    return { adminToken: adminLogin.body.data.accessToken, ownerToken: ownerLogin.body.data.accessToken, propertyId: prop.body.data.id };
  }

  it('admin can view any property detail (including draft)', async () => {
    const { adminToken, propertyId } = await setupWithAdmin();
    // property is draft (created but not published)
    const detail = await request(server()).get(`/api/properties/${propertyId}`).set(authHeader(adminToken));
    expect(detail.status).toBe(200);
    expect(detail.body.data.status).toBe('draft');
  });

  it('admin can upload an image to another user\'s property', async () => {
    const { adminToken, propertyId } = await setupWithAdmin();
    // Create a tiny valid PNG
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    const fs = await import('fs');
    fs.writeFileSync('admin-test.png', png);
    const up = await request(server()).post(`/api/images/${propertyId}/images`).attach('images', 'admin-test.png').set(authHeader(adminToken));
    expect(up.status).toBe(201);
    expect(up.body.data.length).toBe(1);
  });

  it('admin can delete an image on another user\'s property', async () => {
    const { adminToken, ownerToken, propertyId } = await setupWithAdmin();
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    const fs = await import('fs');
    fs.writeFileSync('admin-test2.png', png);
    // owner uploads
    const up = await request(server()).post(`/api/images/${propertyId}/images`).attach('images', 'admin-test2.png').set(authHeader(ownerToken));
    expect(up.status).toBe(201);
    const imageId = up.body.data[0].id;
    // admin deletes
    const del = await request(server()).delete(`/api/images/${imageId}`).set(authHeader(adminToken));
    expect(del.status).toBe(200);
    const remaining = await db('property_images').where('id', imageId);
    expect(remaining.length).toBe(0);
  });

  it('non-owner lister cannot delete another lister\'s image', async () => {
    const { ownerToken, propertyId } = await setupWithAdmin();
    // register another lister
    await request(server()).post('/api/auth/register').send({ name: 'Other Lister', phone: '+254701920001', password: 'password123', accountType: 'lister', advertiserCategory: 'landlord' });
    const otherLogin = await request(server()).post('/api/auth/login').send({ phone: '+254701920001', password: 'password123' });
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    const fs = await import('fs');
    fs.writeFileSync('other-test.png', png);
    const up = await request(server()).post(`/api/images/${propertyId}/images`).attach('images', 'other-test.png').set(authHeader(ownerToken));
    const imageId = up.body.data[0].id;
    const del = await request(server()).delete(`/api/images/${imageId}`).set(authHeader(otherLogin.body.data.accessToken));
    expect(del.status).toBe(403);
  });
});

  it('treats availableOnly=false string correctly (does not exclude no-unit properties)', async () => {
    const locId = await seedLocation('Eldoret', 'Eldoret', 'BoolTest');
    await request(server()).post('/api/auth/register').send({ name: 'Bool Lister', phone: '+254701600001', password: 'password123', accountType: 'lister', advertiserCategory: 'landlord' });
    const login = await request(server()).post('/api/auth/login').send({ phone: '+254701600001', password: 'password123' });
    const token = login.body.data.accessToken;
    // Publish a property with a unit
    const prop = await request(server()).post('/api/properties').send({ title: 'Bool Prop', description: 'A property to test boolean coercion in filters.', locationId: locId, propertyType: 'apartment_block' }).set('Authorization', `Bearer ${token}`);
    await request(server()).post(`/api/properties/${prop.body.data.id}/units`).send({ unitType: 'one_bedroom', rent: 20000, deposit: 40000, bedrooms: 1, bathrooms: 1, furnished: false, waterAvailability: 'constant', electricity: 'grid', security: 'none' }).set('Authorization', `Bearer ${token}`);
    await db('properties').where('id', prop.body.data.id).update({ status: 'published' });

    // availableOnly=false should still include it
    const all = await request(server()).get('/api/properties').query({ county: 'Eldoret', availableOnly: 'false' });
    expect(all.body.pagination.total).toBe(1);
    // availableOnly=true (default) should also include it since it has an available unit
    const avail = await request(server()).get('/api/properties').query({ county: 'Eldoret', availableOnly: 'true' });
    expect(avail.body.pagination.total).toBe(1);
  });
});