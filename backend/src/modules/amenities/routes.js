import express from 'express';
import { db } from '../../database/knex.js';

const router = express.Router();

router.get('/', async (req, res) => {
  const rows = await db('amenities').select('id', 'name').orderBy('name', 'asc').limit(100);
  res.json({ success: true, data: rows });
});

export default router;
