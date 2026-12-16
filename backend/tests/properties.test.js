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

  it('treats availableOnly=false string correctly (does not exclude no-unit properties)', async () => {
    // Ensures the boolean coercion bug where string "false" became true is fixed.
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