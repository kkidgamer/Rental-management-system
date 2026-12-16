import { z } from 'zod';
import { db } from '../../database/knex.js';

export async function listSaved(req, res) {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '20', 10);
    const offset = (page - 1) * limit;
    const rows = await db('saved_properties as sp')
      .join('properties as p', 'sp.property_id', 'p.id')
      .join('locations as l', 'p.location_id', 'l.id')
      .leftJoin('units as u', 'u.property_id', 'p.id')
      .select('p.id', 'p.title', 'p.description', 'p.status', 'p.property_type',
        'l.county', 'l.town', 'l.estate',
        db.raw('min(u.rent) as min_rent'),
        db.raw('bool_or(u.availability = \'available\') as has_available_unit'))
      .where('sp.user_id', req.user.id)
      .where('p.status', 'published')
      .groupBy('p.id', 'p.title', 'p.description', 'p.status', 'p.property_type', 'l.county', 'l.town', 'l.estate', 'sp.created_at')
      .orderBy('sp.created_at', 'desc')
      .limit(limit).offset(offset);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GET /api/saved-properties', err);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to load saved properties' } });
  }
}

export async function addSaved(req, res) {
  try {
    const { propertyId } = req.params;
    if (!/^[0-9a-f-]{36}$/i.test(propertyId)) {
      return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid property id' } });
    }
    const prop = await db('properties').where('id', propertyId).where('status', 'published').first();
    if (!prop) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Published property not found' } });
    await db('saved_properties').insert({ user_id: req.user.id, property_id: propertyId }).onConflict().ignore();
    res.status(201).json({ success: true, data: { propertyId } });
  } catch (err) {
    console.error('POST /api/saved-properties/:id', err);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to save property' } });
  }
}

export async function removeSaved(req, res) {
  try {
    const { propertyId } = req.params;
    const result = await db('saved_properties')
      .where('user_id', req.user.id)
      .where('property_id', propertyId)
      .del();
    if (result === 0) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Saved property not found' } });
    }
    res.json({ success: true, data: { propertyId } });
  } catch (err) {
    console.error('DELETE /api/saved-properties/:id', err);
    res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to remove property' } });
  }
}