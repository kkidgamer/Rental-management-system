import { z } from 'zod';
import { db } from '../../database/knex.js';

const createInquiryBody = z.object({
  unitId: z.string().uuid(),
  message: z.string().min(10).max(1000),
  inquiryType: z.enum(['availability', 'viewing', 'interest', 'other']),
});

export async function createInquiry(req, res) {
  const parsed = createInquiryBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.flatten().fieldErrors } });
  }
  const { unitId, message, inquiryType } = parsed.data;
  const unit = await db('units as u')
    .join('properties as p', 'u.property_id', 'p.id')
    .select('u.id', 'p.advertiser_id')
    .where('u.id', unitId)
    .first();
  if (!unit) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Unit not found' } });
  const [inquiry] = await db('inquiries')
    .insert({ tenant_id: req.user.id, unit_id: unitId, message, inquiry_type: inquiryType, status: 'pending' })
    .returning('*');
  return res.status(201).json({ success: true, data: inquiry });
}

export async function myInquiries(req, res) {
  const status = req.query.status || 'all';
  const page = parseInt(req.query.page || '1', 10);
  const limit = parseInt(req.query.limit || '20', 10);
  const offset = (page - 1) * limit;
  let q = db('inquiries as i')
    .join('units as u', 'i.unit_id', 'u.id')
    .join('properties as p', 'u.property_id', 'p.id')
    .select('i.id', 'i.message', 'i.inquiry_type as inquiryType', 'i.status', 'i.created_at', 'i.updated_at',
      'u.id as unitId', 'u.unit_type', 'u.rent', 'p.id as propertyId', 'p.title as propertyTitle')
    .where('i.tenant_id', req.user.id);
  if (status !== 'all') q = q.andWhere('i.status', status);
  const rows = await q.orderBy('i.created_at', 'desc').limit(limit).offset(offset);
  return res.json({ success: true, data: rows, pagination: { page, limit, total: rows.length, totalPages: 1 } });
}
