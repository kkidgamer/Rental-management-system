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
});