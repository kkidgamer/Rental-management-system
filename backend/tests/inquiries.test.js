import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { server, resetDb, seedLocation, authHeader } from './helpers/testHelpers.js';
import { db } from '../src/database/knex.js';

describe('Inquiries - validation & pagination', () => {
  beforeAll(async () => { await resetDb(); });
  afterAll(async () => { await resetDb(); });
  beforeEach(async () => { await resetDb(); });

  async function setup() {
    const locId = await seedLocation('Nairobi', 'Westlands', 'InquiryTest');
    // lister
    await request(server()).post('/api/auth/register').send({ name: 'Lister Q', phone: '+254702000001', password: 'password123', accountType: 'lister', advertiserCategory: 'landlord' });
    const listerLogin = await request(server()).post('/api/auth/login').send({ phone: '+254702000001', password: 'password123' });
    expect(listerLogin.status).toBe(200);
    const listerToken = listerLogin.body.data.accessToken;
    const listerAuth = authHeader(listerToken);
    const prop = await request(server()).post('/api/properties').send({ title: 'Inquiry Prop', description: 'A property description for inquiry tests.', locationId: locId, propertyType: 'apartment_block' }).set(listerAuth);
    expect(prop.status).toBe(201);
    const unit = await request(server()).post('/api/properties/' + prop.body.data.id + '/units').send({ unitType: 'one_bedroom', rent: 25000, deposit: 50000, bedrooms: 1, bathrooms: 1, furnished: false, waterAvailability: 'constant', electricity: 'grid', security: 'none' }).set(listerAuth);
    expect(unit.status).toBe(201);
    await db('properties').where('id', prop.body.data.id).update({ status: 'published' });
    // seeker
    await request(server()).post('/api/auth/register').send({ name: 'Seeker Q', phone: '+254702000002', password: 'password123', accountType: 'seeker' });
    const seekerLogin = await request(server()).post('/api/auth/login').send({ phone: '+254702000002', password: 'password123' });
    expect(seekerLogin.status).toBe(200);
    return { unitId: unit.body.data.id, listerToken, seekerToken: seekerLogin.body.data.accessToken };
  }

  it('creates a valid inquiry', async () => {
    const { unitId, seekerToken } = await setup();
    const res = await request(server()).post('/api/inquiries').send({ unitId, message: 'I am very interested in this unit.', inquiryType: 'interest' }).set(authHeader(seekerToken));
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('pending');
  });

  it('rejects duplicate inquiry for same unit', async () => {
    const { unitId, seekerToken } = await setup();
    await request(server()).post('/api/inquiries').send({ unitId, message: 'First inquiry for the unit.', inquiryType: 'interest' }).set(authHeader(seekerToken));
    const dup = await request(server()).post('/api/inquiries').send({ unitId, message: 'Second inquiry for the same unit.', inquiryType: 'interest' }).set(authHeader(seekerToken));
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('DUPLICATE_INQUIRY');
  });

  it('rejects inquiry on unpublished property', async () => {
    const locId = await seedLocation('Nairobi', 'Westlands', 'DraftInq');
    await request(server()).post('/api/auth/register').send({ name: 'Lister D', phone: '+254702000003', password: 'password123', accountType: 'lister', advertiserCategory: 'landlord' });
    const listerLogin = await request(server()).post('/api/auth/login').send({ phone: '+254702000003', password: 'password123' });
    const prop = await request(server()).post('/api/properties').send({ title: 'Draft Prop', description: 'A draft property for inquiry test.', locationId: locId, propertyType: 'apartment_block' }).set(authHeader(listerLogin.body.data.accessToken));
    const unit = await request(server()).post('/api/properties/' + prop.body.data.id + '/units').send({ unitType: 'studio', rent: 15000, deposit: 30000, bedrooms: 0, bathrooms: 1, furnished: false, waterAvailability: 'none', electricity: 'grid', security: 'none' }).set(authHeader(listerLogin.body.data.accessToken));
    await request(server()).post('/api/auth/register').send({ name: 'Seeker D', phone: '+254702000004', password: 'password123', accountType: 'seeker' });
    const seekerLogin = await request(server()).post('/api/auth/login').send({ phone: '+254702000004', password: 'password123' });
    const res = await request(server()).post('/api/inquiries').send({ unitId: unit.body.data.id, message: 'Trying to inquire on a draft unit.', inquiryType: 'interest' }).set(authHeader(seekerLogin.body.data.accessToken));
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('NOT_PUBLISHED');
  });

  it('rejects inquiry on unavailable (occupied) unit', async () => {
    const { unitId } = await setup();
    await db('units').where('id', unitId).update({ availability: 'occupied' });
    await request(server()).post('/api/auth/register').send({ name: 'Seeker U', phone: '+254702000005', password: 'password123', accountType: 'seeker' });
    const seekerLogin = await request(server()).post('/api/auth/login').send({ phone: '+254702000005', password: 'password123' });
    const res = await request(server()).post('/api/inquiries').send({ unitId, message: 'Trying to inquire on occupied unit.', inquiryType: 'interest' }).set(authHeader(seekerLogin.body.data.accessToken));
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('UNAVAILABLE');
  });

  it('rejects too-short message', async () => {
    const { unitId, seekerToken } = await setup();
    const res = await request(server()).post('/api/inquiries').send({ unitId, message: 'hi', inquiryType: 'interest' }).set(authHeader(seekerToken));
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  describe('Saved properties - CRUD', () => {
  beforeAll(async () => { await resetDb(); });
  afterAll(async () => { await resetDb(); });
  beforeEach(async () => { await resetDb(); });

  async function setupPublishedProperty() {
    const locId = await seedLocation('Nairobi', 'Westlands', 'SaveTest');
    await request(server()).post('/api/auth/register').send({ name: 'Lister S', phone: '+254703000001', password: 'password123', accountType: 'lister', advertiserCategory: 'landlord' });
    const ll = await request(server()).post('/api/auth/login').send({ phone: '+254703000001', password: 'password123' });
    const prop = await request(server()).post('/api/properties').send({ title: 'Save Prop', description: 'A property for saved-property testing.', locationId: locId, propertyType: 'apartment_block' }).set(authHeader(ll.body.data.accessToken));
    expect(prop.status).toBe(201);
    await request(server()).post('/api/properties/' + prop.body.data.id + '/units').send({ unitType: 'one_bedroom', rent: 20000, deposit: 40000, bedrooms: 1, bathrooms: 1, furnished: false, waterAvailability: 'constant', electricity: 'grid', security: 'none' }).set(authHeader(ll.body.data.accessToken));
    await db('properties').where('id', prop.body.data.id).update({ status: 'published' });
    await request(server()).post('/api/auth/register').send({ name: 'Seeker S', phone: '+254703000002', password: 'password123', accountType: 'seeker' });
    const sl = await request(server()).post('/api/auth/login').send({ phone: '+254703000002', password: 'password123' });
    return { propertyId: prop.body.data.id, seekerToken: sl.body.data.accessToken };
  }

  it('saves and lists a published property', async () => {
    const { propertyId, seekerToken } = await setupPublishedProperty();
    const save = await request(server()).post('/api/saved-properties/' + propertyId).set(authHeader(seekerToken));
    expect(save.status).toBe(201);
    const list = await request(server()).get('/api/saved-properties').set(authHeader(seekerToken));
    expect(list.status).toBe(200);
    expect(list.body.data.length).toBe(1);
    expect(list.body.data[0].id).toBe(propertyId);
  });

  it('removes a saved property', async () => {
    const { propertyId, seekerToken } = await setupPublishedProperty();
    await request(server()).post('/api/saved-properties/' + propertyId).set(authHeader(seekerToken));
    const del = await request(server()).delete('/api/saved-properties/' + propertyId).set(authHeader(seekerToken));
    expect(del.status).toBe(200);
    const list = await request(server()).get('/api/saved-properties').set(authHeader(seekerToken));
    expect(list.body.data.length).toBe(0);
  });

  it('does not save an unpublished (draft) property', async () => {
    const locId = await seedLocation('Nairobi', 'Westlands', 'DraftSave');
    await request(server()).post('/api/auth/register').send({ name: 'Lister DS', phone: '+254703000003', password: 'password123', accountType: 'lister', advertiserCategory: 'landlord' });
    const ll = await request(server()).post('/api/auth/login').send({ phone: '+254703000003', password: 'password123' });
    const prop = await request(server()).post('/api/properties').send({ title: 'Draft Save', description: 'A draft property for save testing.', locationId: locId, propertyType: 'apartment_block' }).set(authHeader(ll.body.data.accessToken));
    await request(server()).post('/api/auth/register').send({ name: 'Seeker DS', phone: '+254703000004', password: 'password123', accountType: 'seeker' });
    const sl = await request(server()).post('/api/auth/login').send({ phone: '+254703000004', password: 'password123' });
    const res = await request(server()).post('/api/saved-properties/' + prop.body.data.id).set(authHeader(sl.body.data.accessToken));
    expect(res.status).toBe(404);
  });
});

  it('myInquiries returns real pagination total', async () => {
    const locId = await seedLocation('Nairobi', 'Westlands', 'PagTest');
    await request(server()).post('/api/auth/register').send({ name: 'Lister P', phone: '+254702000006', password: 'password123', accountType: 'lister', advertiserCategory: 'landlord' });
    const listerLogin = await request(server()).post('/api/auth/login').send({ phone: '+254702000006', password: 'password123' });
    const prop = await request(server()).post('/api/properties').send({ title: 'Pag Prop', description: 'A property for pagination test.', locationId: locId, propertyType: 'apartment_block' }).set(authHeader(listerLogin.body.data.accessToken));
    const u1 = await request(server()).post('/api/properties/' + prop.body.data.id + '/units').send({ unitType: 'one_bedroom', rent: 20000, deposit: 40000, bedrooms: 1, bathrooms: 1, furnished: false, waterAvailability: 'constant', electricity: 'grid', security: 'none' }).set(authHeader(listerLogin.body.data.accessToken));
    await db('properties').where('id', prop.body.data.id).update({ status: 'published' });
    await request(server()).post('/api/auth/register').send({ name: 'Seeker Pg', phone: '+254702000007', password: 'password123', accountType: 'seeker' });
    const sgLogin = await request(server()).post('/api/auth/login').send({ phone: '+254702000007', password: 'password123' });
    const tok = sgLogin.body.data.accessToken;
    await request(server()).post('/api/inquiries').send({ unitId: u1.body.data.id, message: 'Inquiry one for pagination.', inquiryType: 'interest' }).set(authHeader(tok));
    const res = await request(server()).get('/api/inquiries/mine').query({ status: 'all', page: 1, limit: 20 }).set(authHeader(tok));
    expect(res.status).toBe(200);
    expect(res.body.pagination.total).toBe(1);
    expect(res.body.pagination.totalPages).toBe(1);
    expect(res.body.data.length).toBe(1);
  });
});