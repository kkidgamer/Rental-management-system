import express from 'express';
import multer from 'multer';
import { z } from 'zod';
import { db } from '../../database/knex.js';
import { authenticate, authorize } from '../../middleware/auth.js';

// Uploads are stored on local disk in development. In production, swap this for
// Cloudinary (set CLOUDINARY_CLOUD_NAME etc.) or S3-compatible storage via the
// STORAGE_PROVIDER env var. The endpoint contract stays the same.
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, process.env.UPLOAD_DIR || './uploads');
  },
  filename: (req, file, cb) => {
    const ext = (file.originalname.split('.').pop() || 'jpg').toLowerCase();
    cb(null, `img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB per image
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) return cb(null, true);
    cb(new Error('Unsupported file type. Use JPEG, PNG, or WebP.'));
  },
});

const router = express.Router();

// Upload images for a property (owner, or admin for any property).
router.post('/:propertyId/images', authenticate, authorize('lister', 'admin'), upload.array('images', 10), async (req, res) => {
  try {
    const { propertyId } = req.params;
    const isAdmin = req.user.roles?.includes('admin');
    const prop = isAdmin
      ? await db('properties').where('id', propertyId).first()
      : await db('properties').where('id', propertyId).where('advertiser_id', req.user.id).first();
    if (!prop) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Property not found' } });

    const files = req.files || [];
    if (files.length === 0) {
      return res.status(400).json({ success: false, error: { code: 'NO_FILES', message: 'No files uploaded' } });
    }

    const inserted = [];
    for (const file of files) {
      const [img] = await db('property_images')
        .insert({ property_id: propertyId, image_url: `/uploads/${file.filename}`, sort_order: 0 })
        .returning('*');
      inserted.push(img);
    }
    return res.status(201).json({ success: true, data: inserted });
  } catch (err) {
    if (err.message?.includes('Unsupported file type')) {
      return res.status(400).json({ success: false, error: { code: 'INVALID_FILE_TYPE', message: err.message } });
    }
    console.error('POST images', err);
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Upload failed' } });
  }
});

// Delete an image (owner, or admin for any property).
router.delete('/:imageId', authenticate, authorize('lister', 'admin'), async (req, res) => {
  try {
    const { imageId } = req.params;
    const isAdmin = req.user.roles?.includes('admin');
    const img = await db('property_images').where('id', imageId).first();
    if (!img) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Image not found' } });
    const prop = isAdmin
      ? await db('properties').where('id', img.property_id).first()
      : await db('properties').where('id', img.property_id).where('advertiser_id', req.user.id).first();
    if (!prop) return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Not your image' } });
    await db('property_images').where('id', imageId).del();
    return res.json({ success: true, data: { imageId } });
  } catch (err) {
    console.error('DELETE image', err);
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Delete failed' } });
  }
});

export default router;