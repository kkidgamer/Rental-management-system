import { z } from 'zod';
import { db } from '../../database/knex.js';

const createInquiryBody = z.object({
  unitId: z.string().uuid(),
  message: z.string().min(10).max(1000),
  inquiryType: z.enum(['availability', 'viewing', 'interest', 'other']),
});

const myInquiriesQuery = z.object({
  status: z.enum(['pending', 'responded', 'resolved', 'all']).default('all'),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(50).default(20),
});

export async function createInquiry(req, res) {
  const parsed = createInquiryBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.flatten().fieldErrors } });
  }
  const { unitId, message, inquiryType } = parsed.data;

  // Only allow inquiries on units belonging to a published property.
  const unit = await db('units as u')
    .join('properties as p', 'u.property_id', 'p.id')
    .select('u.id', 'u.availability', 'p.advertiser_id', 'p.status')
    .where('u.id', unitId)
    .first();
  if (!unit) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Unit not found' } });
  if (unit.status !== 'published') {
    return res.status(403).json({ success: false, error: { code: 'NOT_PUBLISHED', message: 'This listing is not available for inquiries' } });
  }
  if (unit.availability !== 'available') {
    return res.status(409).json({ success: false, error: { code: 'UNAVAILABLE', message: 'This unit is no longer available' } });
  }

  // Prevent exact duplicate inquiries from the same tenant for the same unit.
  const duplicate = await db('inquiries')
    .where('tenant_id', req.user.id)
    .where('unit_id', unitId)
    .whereIn('status', ['pending', 'responded'])
    .first();
  if (duplicate) {
    return res.status(409).json({ success: false, error: { code: 'DUPLICATE_INQUIRY', message: 'You already have an active inquiry for this unit' } });
  }

  const [inquiry] = await db('inquiries')
    .insert({ tenant_id: req.user.id, unit_id: unitId, message, inquiry_type: inquiryType, status: 'pending' })
    .returning('*');
  return res.status(201).json({ success: true, data: inquiry });
}

export async function myInquiries(req, res) {
  const parsed = myInquiriesQuery.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.flatten().fieldErrors } });
  }
  const { status, page, limit } = parsed.data;
  const offset = (page - 1) * limit;

  // Count query mirrors the filters so pagination totals agree with results.
  const countQuery = db('inquiries as i')
    .join('units as u', 'i.unit_id', 'u.id')
    .join('properties as p', 'u.property_id', 'p.id')
    .select(db.raw('count(*) as count'))
    .where('i.tenant_id', req.user.id);
  if (status !== 'all') countQuery.andWhere('i.status', status);

  const countRows = await countQuery;
  const total = Number(countRows[0]?.count || 0);

  let q = db('inquiries as i')
    .join('units as u', 'i.unit_id', 'u.id')
    .join('properties as p', 'u.property_id', 'p.id')
    .select('i.id', 'i.message', 'i.inquiry_type as inquiryType', 'i.status', 'i.created_at', 'i.updated_at',
      'u.id as unitId', 'u.unit_type', 'u.rent', 'p.id as propertyId', 'p.title as propertyTitle')
    .where('i.tenant_id', req.user.id);
  if (status !== 'all') q = q.andWhere('i.status', status);

  const rows = await q.orderBy('i.created_at', 'desc').limit(limit).offset(offset);

  return res.json({
    success: true,
    data: rows,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}
