// Minimal test environment helpers. Tests run against the real DB using the
// rentals database. Each test suite cleans up what it creates.
import request from 'supertest';
import { app } from '../../src/app.js';
import { db } from '../../src/database/knex.js';

// supertest accepts the express app directly; server() returns it for convenience.
export const server = () => app;
export { app };

export async function registerUser(payload) {
  const res = await request(server())
    .post('/api/auth/register')
    .send(payload);
  return res;
}

export async function loginUser(phone, password) {
  const res = await request(server())
    .post('/api/auth/login')
    .send({ phone, password });
  return res;
}

export function authHeader(token) {
  return { Authorization: `Bearer ${token}` };
}

export async function resetDb() {
  await db('sessions').delete();
  await db('verification_records').delete();
  await db('inspection_reports').delete();
  await db('verification_documents').delete();
  await db('property_authorizations').delete();
  await db('saved_properties').delete();
  await db('inquiries').delete();
  await db('housing_requests').delete();
  await db('property_amenities').delete();
  await db('property_images').delete();
  await db('units').delete();
  await db('properties').delete();
  await db('advertiser_profiles').delete();
  await db('users').delete();
}

export async function seedLocation(county, town, estate) {
  const [loc] = await db('locations')
    .insert({ county, town, estate })
    .onConflict().ignore()
    .returning('*');
  if (loc) return loc.id;
  const existing = await db('locations').where({ county, town, estate }).first();
  return existing.id;
}

export async function seedAdvertiserProfile(userId) {
  await db('advertiser_profiles')
    .insert({ user_id: userId, advertiser_type: 'landlord', verification_status: 'phone_confirmed' })
    .onConflict().ignore();
}