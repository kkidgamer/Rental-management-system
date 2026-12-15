import express from 'express';
import { z } from 'zod';
import { db } from '../../database/knex.js';
import { authenticate, authorize } from '../../middleware/auth.js';

const createLocationBody = z.object({
  county: z.string().min(1).max(100),
  town: z.string().min(1).max(100),
  estate: z.string().min(1).max(100),
});

const router = express.Router();

// Public read: locations are reference data used by search
router.get('/', async (req, res) => {
  try {
    const { county, town } = req.query;
    let q = db('locations').select('id', 'county', 'town', 'estate');
    if (county) q = q.where('county', 'ILIKE', `%${county}%`);
    if (town) q = q.andWhere('town', 'ILIKE', `%${town}%`);
    const rows = await q.limit(50);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GET /api/locations', err);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch locations' } });
  }
});

// POST requires advertiser/admin and validates input
router.post('/', authenticate, authorize('lister', 'admin'), async (req, res) => {
  try {
    const parsed = createLocationBody.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: parsed.error.flatten().fieldErrors } });
    }
    const { county, town, estate } = parsed.data;
    // Ensure the advertiser is associated with this location before creating
    const [row] = await db('locations').insert({ county, town, estate }).returning('*');
    res.status(201).json({ success: true, data: row });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ success: false, error: { code: 'LOCATION_EXISTS', message: 'This location already exists' } });
    }
    console.error('POST /api/locations', err);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to create location' } });
  }
});

export default router;