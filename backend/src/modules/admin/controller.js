import { z } from 'zod';
import { db } from '../../database/knex.js';

const reviewListingBody = z.object({
  action: z.enum(['approve', 'reject']),
  rejectionReason: z.string().max(500).optional(),
});

export async function pendingListings(req, res) {
  const status = req.query.status || 'pending_approval';
  const page = parseInt(req.query.page || '1', 10);
  const limit = parseInt(req.query.limit || '20', 10);
  const offset = (page - 1) * limit;
  let q = db('properties as p')
    .join('locations as l', 'p.location_id', 'l.id')
    .join('users as u', 'p.advertiser_id', 'u.id')
    .select('p.id', 'p.title', 'p.description', 'p.status', 'p.created_at',
      'l.county', 'l.town', 'l.estate',
      'u.id as advertiserId', 'u.name as advertiserName', 'u.phone as advertiserPhone');
  if (status !== 'all') q = q.where('p.status', status);
  const rows = await q.orderBy('p.created_at', 'desc').limit(limit).offset(offset);
  return res.json({ success: true, data: rows, pagination: { page, limit, total: rows.length, totalPages: 1 } });
}

export async function reviewListing(req, res) {
  const parsed = reviewListingBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.flatten().fieldErrors } });
  }
  const { id } = req.params;
  const { action, rejectionReason } = parsed.data;
  const prop = await db('properties').where('id', id).first();
  if (!prop) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Property not found' } });
  const newStatus = action === 'approve' ? 'published' : 'rejected';
  await db('properties').where('id', id).update({ status: newStatus, updated_at: new Date() });
  await db('audit_logs').insert({
    actor_id: req.user.id, action: `admin_${action}_listing`, entity_type: 'property', entity_id: id,
  });
  return res.json({ success: true, data: { id, action, status: newStatus } });
}

export async function suspendListing(req, res) {
  const { id } = req.params;
  await db('properties').where('id', id).update({ status: 'suspended', updated_at: new Date() });
  await db('audit_logs').insert({
    actor_id: req.user.id, action: 'admin_suspend_listing', entity_type: 'property', entity_id: id,
  });
  return res.json({ success: true, data: { id, action: 'suspend' } });
}

export async function listUsers(req, res) {
  const page = parseInt(req.query.page || '1', 10);
  const limit = parseInt(req.query.limit || '20', 10);
  const offset = (page - 1) * limit;
  const rows = await db('users')
    .select('id', 'name', 'phone', 'email', 'status', 'roles', 'created_at')
    .orderBy('created_at', 'desc')
    .limit(limit).offset(offset);
  return res.json({ success: true, data: rows, pagination: { page, limit, total: rows.length, totalPages: 1 } });
}

export async function suspendUser(req, res) {
  const { id } = req.params;
  await db('users').where('id', id).update({ status: 'suspended', updated_at: new Date() });
  await db('audit_logs').insert({
    actor_id: req.user.id, action: 'admin_suspend_user', entity_type: 'user', entity_id: id,
  });
  return res.json({ success: true, data: { id, action: 'suspend' } });
}

export async function listReports(req, res) {
  const page = parseInt(req.query.page || '1', 10);
  const limit = parseInt(req.query.limit || '20', 10);
  const offset = (page - 1) * limit;
  const rows = await db('reports as r')
    .join('users as u', 'r.reporter_id', 'u.id')
    .join('properties as p', 'r.property_id', 'p.id')
    .select('r.id', 'r.reason', 'r.description', 'r.status', 'r.created_at',
      'u.id as reporterId', 'u.name as reporterName',
      'p.id as propertyId', 'p.title as propertyTitle')
    .orderBy('r.created_at', 'desc')
    .limit(limit).offset(offset);
  return res.json({ success: true, data: rows, pagination: { page, limit, total: rows.length, totalPages: 1 } });
}

export async function reviewReport(req, res) {
  const { id } = req.params;
  const { action } = req.body;
  const newStatus = action === 'resolve' ? 'resolved' : action === 'dismiss' ? 'dismissed' : 'reviewed';
  await db('reports').where('id', id).update({ status: newStatus, updated_at: new Date() });
  await db('audit_logs').insert({
    actor_id: req.user.id, action: `admin_review_report_${action}`, entity_type: 'report', entity_id: id,
  });
  return res.json({ success: true, data: { id, action, status: newStatus } });
}

export async function auditLogs(req, res) {
  const page = parseInt(req.query.page || '1', 10);
  const limit = parseInt(req.query.limit || '50', 10);
  const offset = (page - 1) * limit;
  const rows = await db('audit_logs as al')
    .leftJoin('users as u', 'al.actor_id', 'u.id')
    .select('al.id', 'al.action', 'al.entity_type', 'al.entity_id', 'al.created_at', 'u.name as actorName')
    .orderBy('al.created_at', 'desc')
    .limit(limit).offset(offset);
  return res.json({ success: true, data: rows, pagination: { page, limit, total: rows.length, totalPages: 1 } });
}
