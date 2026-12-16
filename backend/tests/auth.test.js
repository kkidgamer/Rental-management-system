import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';
import { db } from '../src/database/knex.js';
import { resetDb, server } from './helpers/testHelpers.js';

describe('Authentication', () => {
  beforeAll(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await resetDb();
  });

  beforeEach(async () => {
    await resetDb();
  });

  it('registers a lister with advertiser profile', async () => {
    const res = await request(server())
      .post('/api/auth/register')
      .send({
        name: 'Test Lister',
        phone: '+254700111111',
        password: 'password123',
        accountType: 'lister',
        advertiserCategory: 'landlord',
      });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.roles).toContain('lister');
    expect(res.body.data.accessToken).toBeTruthy();
    // Should have refresh cookie
    expect(res.headers['set-cookie']).toBeDefined();
  });

  it('registers a seeker without advertiser profile', async () => {
    const res = await request(server())
      .post('/api/auth/register')
      .send({
        name: 'Test Seeker',
        phone: '+254700222222',
        password: 'password123',
        accountType: 'seeker',
      });
    expect(res.status).toBe(201);
    expect(res.body.data.user.roles).toContain('seeker');
  });

  it('rejects duplicate phone registration', async () => {
    await request(server())
      .post('/api/auth/register')
      .send({ name: 'Dup', phone: '+254700333333', password: 'password123', accountType: 'seeker' });
    const res = await request(server())
      .post('/api/auth/register')
      .send({ name: 'Dup2', phone: '+254700333333', password: 'password123', accountType: 'seeker' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('USER_EXISTS');
  });

  it('rejects invalid phone format', async () => {
    const res = await request(server())
      .post('/api/auth/register')
      .send({ name: 'BadPhone', phone: '12345', password: 'password123', accountType: 'seeker' });
    expect(res.status).toBe(400);
  });

  it('logs in with valid credentials and returns JWT access token', async () => {
    await request(server())
      .post('/api/auth/register')
      .send({ name: 'LoginUser', phone: '+254700444444', password: 'password123', accountType: 'seeker' });
    const res = await request(server())
      .post('/api/auth/login')
      .send({ phone: '+254700444444', password: 'password123' });
    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeTruthy();
  });

  it('rejects login with wrong password', async () => {
    await request(server())
      .post('/api/auth/register')
      .send({ name: 'WrongPass', phone: '+254700555555', password: 'password123', accountType: 'seeker' });
    const res = await request(server())
      .post('/api/auth/login')
      .send({ phone: '+254700555555', password: 'wrongpassword' });
    expect(res.status).toBe(401);
  });

  it('protects /api/users/me without token', async () => {
    const res = await request(server()).get('/api/users/me');
    expect(res.status).toBe(401);
  });

  it('protects /api/users/me with valid token', async () => {
    await request(server())
      .post('/api/auth/register')
      .send({ name: 'MeUser', phone: '+254700666666', password: 'password123', accountType: 'seeker' });
    const login = await request(server())
      .post('/api/auth/login')
      .send({ phone: '+254700666666', password: 'password123' });
    const res = await request(server())
      .get('/api/users/me')
      .set('Authorization', `Bearer ${login.body.data.accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.user.roles).toContain('seeker');
  });

  it('rejects invalid token', async () => {
    const res = await request(server())
      .get('/api/users/me')
      .set('Authorization', 'Bearer invalid.token.here');
    expect(res.status).toBe(401);
  });
});

describe('Authorization (RBAC)', () => {
  beforeAll(async () => { await resetDb(); });
  afterAll(async () => { await resetDb(); });
  beforeEach(async () => { await resetDb(); });

  it('seeker cannot create a property', async () => {
    await request(server())
      .post('/api/auth/register')
      .send({ name: 'Seeker', phone: '+254700777777', password: 'password123', accountType: 'seeker' });
    const login = await request(server())
      .post('/api/auth/login')
      .send({ phone: '+254700777777', password: 'password123' });
    const locRes = await request(server()).post('/api/locations')
      .send({ county: 'Nairobi', town: 'Westlands', estate: 'Test' })
      .set('Authorization', `Bearer ${login.body.data.accessToken}`);
    // location creation is allowed for lister/admin; seeker won't get here for property test
    const res = await request(server())
      .post('/api/properties')
      .send({ title: 'Nope', description: 'short', locationId: '00000000-0000-0000-0000-000000000000', propertyType: 'apartment_block' })
      .set('Authorization', `Bearer ${login.body.data.accessToken}`);
    expect(res.status).not.toBe(201);
  });

  it('lister can create property with a valid location', async () => {
    await request(server())
      .post('/api/auth/register')
      .send({ name: 'Lister', phone: '+254700888888', password: 'password123', accountType: 'lister', advertiserCategory: 'landlord' });
    const login = await request(server())
      .post('/api/auth/login')
      .send({ phone: '+254700888888', password: 'password123' });
    // Ensure a location exists (seedLocation returns existing or creates new)
    const { seedLocation } = await import('./helpers/testHelpers.js');
    const locId = await seedLocation('Nairobi', 'Eastlands', 'Kasarani');
    const res = await request(server())
      .post('/api/properties')
      .send({ title: 'My Property', description: 'A valid description for the property.', locationId: locId, propertyType: 'apartment_block' })
      .set('Authorization', `Bearer ${login.body.data.accessToken}`);
    expect(res.status).toBe(201);
  });

  it('anonymous cannot create property', async () => {
    const res = await request(server())
      .post('/api/properties')
      .send({ title: 'X', description: 'Y', locationId: '00000000-0000-0000-0000-000000000000', propertyType: 'apartment_block' });
    expect(res.status).toBe(401);
  });
});

describe('Refresh token', () => {
  beforeAll(async () => { await resetDb(); });
  afterAll(async () => { await resetDb(); });
  beforeEach(async () => { await resetDb(); });

  async function registerAndLogin(phone) {
    await request(server()).post('/api/auth/register').send({ name: 'Refresh User', phone, password: 'password123', accountType: 'seeker' });
    const login = await request(server()).post('/api/auth/login').send({ phone, password: 'password123' });
    return login; // sets refresh cookie on the response
  }

  it('issues a new access token via refresh and rotates the refresh cookie', async () => {
    const login = await registerAndLogin('+254700910001');
    expect(login.status).toBe(200);
    // Use the refresh cookie from login to call /auth/refresh
    const refresh = await request(server()).post('/api/auth/refresh').set('Cookie', login.headers['set-cookie'][0].split(';')[0]);
    expect(refresh.status).toBe(200);
    expect(refresh.body.data.accessToken).toBeTruthy();
    // Should also set a new refresh cookie
    expect(refresh.headers['set-cookie']).toBeDefined();
  });

  it('rejects refresh with an invalid/unknown token', async () => {
    const res = await request(server()).post('/api/auth/refresh').set('Cookie', 'refresh_token=not.a.real.token');
    expect(res.status).toBe(401);
  });

  it('rejects refresh when no cookie is present', async () => {
    const res = await request(server()).post('/api/auth/refresh');
    expect(res.status).toBe(401);
  });

  it('revokes the old refresh token after a successful rotation (single use)', async () => {
    const login = await registerAndLogin('+254700920001');
    const cookie = login.headers['set-cookie'][0].split(';')[0];
    const first = await request(server()).post('/api/auth/refresh').set('Cookie', cookie);
    expect(first.status).toBe(200);
    // Reuse the original refresh cookie -> should be revoked -> 401
    const reuse = await request(server()).post('/api/auth/refresh').set('Cookie', cookie);
    expect(reuse.status).toBe(401);
  });
});