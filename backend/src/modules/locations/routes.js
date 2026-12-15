import express from 'express';
import { db } from '../../database/knex.js';

const router = express.Router();

router.get('/', async (req, res) => {
  const { county, town } = req.query;
  let q = db('locations').select('id', 'county', 'town', 'estate');
  if (county) q = q.where('county', 'ILIKE', `%${county}%`);
  if (town) q = q.andWhere('town', 'ILIKE', `%${town}%`);
  const rows = await q.limit(50);
  res.json({ success: true, data: rows });
});

router.post('/', async (req, res) => {
  const { county, town, estate } = req.body;
  const [row] = await db('locations').insert({ county, town, estate }).returning('*');
  res.status(201).json({ success: true, data: row });
});

export default router;
