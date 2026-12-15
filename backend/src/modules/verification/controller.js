import { z } from 'zod';
import { db } from '../../database/knex.js';

const requestPhoneOtpBody = z.object({
  phone: z.string().regex(/^\+254[17]\d{8}$/),
});

const verifyOtpBody = z.object({
  phone: z.string().regex(/^\+254[17]\d{8}$/),
  otp: z.string().length(6),
});

const submitIdentityBody = z.object({
  documentType: z.enum(['national_id', 'passport', 'alien_id']),
  documentNumber: z.string().min(2).max(50),
  documentUrl: z.string().url(),
});

const submitAuthorizationBody = z.object({
  authorizationType: z.enum(['ownership', 'agency', 'management']),
  evidenceUrl: z.string().url(),
  propertyId: z.string().uuid().optional(),
});

const requestPhysicalBody = z.object({
  propertyId: z.string().uuid(),
  preferredDate: z.string().date().optional(),
  notes: z.string().max(500).optional(),
});

const submitInspectionReportBody = z.object({
  verificationRecordId: z.string().uuid(),
  result: z.enum(['passed', 'failed']),
  reportNotes: z.string().max(1000),
  photoUrls: z.array(z.string().url()).optional(),
});

const reviewVerificationBody = z.object({
  action: z.enum(['approve', 'reject']),
  rejectionReason: z.string().max(500).optional(),
});

const otpStore = new Map();

export async function requestPhoneOtp(req, res) {
  const parsed = requestPhoneOtpBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.flatten().fieldErrors } });
  }
  const { phone } = parsed.data;
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  otpStore.set(phone, { otp, expiresAt: Date.now() + 5 * 60 * 1000, attempts: 0 });
  console.log(`[OTP] ${phone}: ${otp}`);
  // Never return the OTP in the response; in production this is delivered via SMS.
  return res.json({ success: true, data: { message: 'OTP sent' } });
}

export async function verifyOtp(req, res) {
  const parsed = verifyOtpBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.flatten().fieldErrors } });
  }
  const { phone, otp } = parsed.data;
  const record = otpStore.get(phone);
  if (!record) return res.status(400).json({ success: false, error: { code: 'OTP_NOT_FOUND', message: 'No OTP requested for this phone' } });
  if (Date.now() > record.expiresAt) {
    otpStore.delete(phone);
    return res.status(400).json({ success: false, error: { code: 'OTP_EXPIRED', message: 'OTP has expired' } });
  }
  if (record.attempts >= 3) {
    otpStore.delete(phone);
    return res.status(400).json({ success: false, error: { code: 'OTP_LOCKED', message: 'Too many attempts' } });
  }
  record.attempts++;
  if (record.otp !== otp) return res.status(400).json({ success: false, error: { code: 'INVALID_OTP', message: 'Invalid OTP' } });
  otpStore.delete(phone);

  const user = await db('users').where('phone', phone).first();
  if (!user) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found' } });

  let profile = await db('advertiser_profiles').where('user_id', user.id).first();
  if (!profile) {
    [profile] = await db('advertiser_profiles').insert({ user_id: user.id, advertiser_type: 'landlord', verification_status: 'phone_confirmed' }).returning('*');
  } else {
    await db('advertiser_profiles').where('id', profile.id).update({ verification_status: 'phone_confirmed' });
  }
  await db('verification_records').insert({
    subject_id: user.id, type: 'phone', result: 'passed', notes: 'Phone OTP verified',
  });
  return res.json({ success: true, data: { verificationStatus: 'phone_confirmed' } });
}

export async function submitIdentity(req, res) {
  const parsed = submitIdentityBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.flatten().fieldErrors } });
  }
  const { documentType, documentNumber, documentUrl } = parsed.data;
  const profile = await db('advertiser_profiles').where('user_id', req.user.id).first();
  if (!profile) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Advertiser profile not found' } });
  await db('verification_documents').insert({
    subject_id: req.user.id, document_type: documentType, document_number: documentNumber, file_path: documentUrl, access_restricted: true,
  });
  await db('verification_records').insert({ subject_id: req.user.id, type: 'identity', result: 'pending', notes: 'Identity docs submitted' });
  return res.json({ success: true, data: { status: 'identity_pending' } });
}

export async function submitAuthorization(req, res) {
  const parsed = submitAuthorizationBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.flatten().fieldErrors } });
  }
  const { authorizationType, evidenceUrl, propertyId } = parsed.data;
  const profile = await db('advertiser_profiles').where('user_id', req.user.id).first();
  if (!profile) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Advertiser profile not found' } });
  await db('property_authorizations').insert({
    advertiser_id: req.user.id, property_id: propertyId, authorization_type: authorizationType, evidence_url: evidenceUrl,
  });
  await db('verification_records').insert({ subject_id: req.user.id, type: 'authorization', result: 'pending', notes: 'Authorization evidence submitted' });
  return res.json({ success: true, data: { status: 'authorization_pending' } });
}

export async function requestPhysical(req, res) {
  const parsed = requestPhysicalBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.flatten().fieldErrors } });
  }
  const { propertyId, preferredDate, notes } = parsed.data;
  const prop = await db('properties').where('id', propertyId).where('advertiser_id', req.user.id).first();
  if (!prop) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Property not found' } });
  await db('verification_records').insert({
    subject_id: req.user.id, type: 'physical', result: 'pending', notes: `Physical inspection requested for property ${propertyId}. ${notes || ''}`,
  });
  return res.json({ success: true, data: { status: 'physical_pending' } });
}

export async function listVerifications(req, res) {
  const rows = await db('verification_records as vr')
    .join('users as u', 'vr.subject_id', 'u.id')
    .select('vr.id', 'vr.subject_id', 'u.name as subjectName', 'u.phone as subjectPhone', 'vr.type', 'vr.result', 'vr.date', 'vr.notes', 'vr.verifier_id')
    .orderBy('vr.date', 'desc');
  return res.json({ success: true, data: rows });
}

export async function submitInspectionReport(req, res) {
  const parsed = submitInspectionReportBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.flatten().fieldErrors } });
  }
  const { verificationRecordId, result, reportNotes, photoUrls = [] } = parsed.data;
  const record = await db('verification_records').where('id', verificationRecordId).where('type', 'physical').first();
  if (!record) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Verification record not found' } });
  await db('verification_records').where('id', verificationRecordId).update({ result, notes: reportNotes, verifier_id: req.user.id });
  await db('inspection_reports').insert({
    verification_record_id: verificationRecordId, verifier_id: req.user.id, result, notes: reportNotes, photo_urls: JSON.stringify(photoUrls),
  });
  return res.json({ success: true, data: { verificationRecordId, result } });
}

export async function reviewVerification(req, res) {
  const parsed = reviewVerificationBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.flatten().fieldErrors } });
  }
  const { id } = req.params;
  const { action, rejectionReason } = parsed.data;
  const record = await db('verification_records').where('id', id).first();
  if (!record) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Verification record not found' } });
  const result = action === 'approve' ? 'passed' : 'failed';
  await db('verification_records').where('id', id).update({ result, verifier_id: req.user.id, notes: rejectionReason || record.notes });
  const profile = await db('advertiser_profiles').where('user_id', record.subject_id).first();
  if (profile) {
    let nextStatus = profile.verification_status;
    if (record.type === 'identity') nextStatus = action === 'approve' ? 'identity_checked' : profile.verification_status;
    if (record.type === 'authorization') nextStatus = action === 'approve' ? 'authorization_checked' : profile.verification_status;
    if (record.type === 'physical') nextStatus = action === 'approve' ? 'physically_inspected' : profile.verification_status;
    await db('advertiser_profiles').where('id', profile.id).update({ verification_status: nextStatus });
  }
  return res.json({ success: true, data: { id, action, result } });
}
