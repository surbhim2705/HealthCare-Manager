const express = require('express');
const { body, param } = require('express-validator');
const { pool } = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

// GET /api/foods?search=&category=&origin=
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const category = String(req.query.category || '').trim();
    const origin = String(req.query.origin || '').trim();

    const params = [req.user.id];
    let sql = `
      SELECT id, name, calories, protein_g, carbs_g, fat_g, category, serving_size,
             is_original_cpp, created_by, created_at, updated_at
      FROM food_items
      WHERE (created_by IS NULL OR created_by = ?)
    `;

    if (search) {
      sql += ' AND name LIKE ?';
      params.push(`%${search}%`);
    }

    if (category && category !== 'All') {
      sql += ' AND category = ?';
      params.push(category);
    }

    if (origin === 'original') {
      sql += ' AND is_original_cpp = 1';
    } else if (origin === 'custom') {
      sql += ' AND created_by = ?';
      params.push(req.user.id);
    }

    sql += ' ORDER BY is_original_cpp DESC, name ASC';

    const [foods] = await pool.query(sql, params);
    const [categories] = await pool.query(
      `SELECT DISTINCT category FROM food_items
       WHERE (created_by IS NULL OR created_by = ?)
       ORDER BY category ASC`,
      [req.user.id]
    );

    return res.json({
      foods,
      categories: ['All', ...categories.map((c) => c.category)],
      totalCount: foods.length,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/foods
router.post(
  '/',
  requireAuth,
  [
    body('name').trim().isLength({ min: 1, max: 120 }).withMessage('Food name is required.'),
    body('calories').isInt({ min: 0, max: 5000 }).withMessage('Calories must be between 0 and 5000.'),
    body('protein_g').optional().isFloat({ min: 0, max: 500 }).withMessage('Protein must be 0–500 g.'),
    body('carbs_g').optional().isFloat({ min: 0, max: 500 }).withMessage('Carbohydrates must be 0–500 g.'),
    body('fat_g').optional().isFloat({ min: 0, max: 500 }).withMessage('Fat must be 0–500 g.'),
    body('category').optional().trim().isLength({ min: 1, max: 60 }),
    body('serving_size').optional().trim().isLength({ min: 1, max: 60 }),
    handleValidation,
  ],
  async (req, res, next) => {
    try {
      const {
        name,
        calories,
        protein_g = 0,
        carbs_g = 0,
        fat_g = 0,
        category = 'General',
        serving_size = '1 serving',
      } = req.body;

      const [result] = await pool.query(
        `INSERT INTO food_items
          (name, calories, protein_g, carbs_g, fat_g, category, serving_size, is_original_cpp, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`,
        [name, Number(calories), Number(protein_g), Number(carbs_g), Number(fat_g), category, serving_size, req.user.id]
      );

      const [[food]] = await pool.query('SELECT * FROM food_items WHERE id = ?', [result.insertId]);
      return res.status(201).json({ message: 'Food item added.', food });
    } catch (err) {
      return next(err);
    }
  }
);

// PUT /api/foods/:id
router.put(
  '/:id',
  requireAuth,
  [
    param('id').isInt({ min: 1 }),
    body('name').trim().isLength({ min: 1, max: 120 }).withMessage('Food name is required.'),
    body('calories').isInt({ min: 0, max: 5000 }).withMessage('Calories must be between 0 and 5000.'),
    body('protein_g').optional().isFloat({ min: 0, max: 500 }),
    body('carbs_g').optional().isFloat({ min: 0, max: 500 }),
    body('fat_g').optional().isFloat({ min: 0, max: 500 }),
    body('category').optional().trim().isLength({ min: 1, max: 60 }),
    body('serving_size').optional().trim().isLength({ min: 1, max: 60 }),
    handleValidation,
  ],
  async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const [[existing]] = await pool.query(
        'SELECT * FROM food_items WHERE id = ? AND (created_by IS NULL OR created_by = ?)',
        [id, req.user.id]
      );
      if (!existing) {
        return res.status(404).json({ error: 'Food item not found.' });
      }

      const {
        name,
        calories,
        protein_g = existing.protein_g,
        carbs_g = existing.carbs_g,
        fat_g = existing.fat_g,
        category = existing.category,
        serving_size = existing.serving_size,
      } = req.body;

      await pool.query(
        `UPDATE food_items
         SET name = ?, calories = ?, protein_g = ?, carbs_g = ?, fat_g = ?, category = ?, serving_size = ?
         WHERE id = ?`,
        [name, Number(calories), Number(protein_g), Number(carbs_g), Number(fat_g), category, serving_size, id]
      );

      const [[updated]] = await pool.query('SELECT * FROM food_items WHERE id = ?', [id]);
      return res.json({ message: 'Food item updated.', food: updated });
    } catch (err) {
      return next(err);
    }
  }
);

// DELETE /api/foods/:id
router.delete(
  '/:id',
  requireAuth,
  [param('id').isInt({ min: 1 }), handleValidation],
  async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const [[existing]] = await pool.query(
        'SELECT * FROM food_items WHERE id = ? AND (created_by IS NULL OR created_by = ?)',
        [id, req.user.id]
      );
      if (!existing) {
        return res.status(404).json({ error: 'Food item not found.' });
      }

      // Prevent deleting food items referenced by system meal_templates
      const [[tpl]] = await pool.query(
        'SELECT COUNT(*) AS cnt FROM meal_templates WHERE food_item_id = ? AND is_system = 1',
        [id]
      );
      if (tpl.cnt > 0) {
        return res.status(400).json({
          error: 'This food belongs to the original predefined C++ meal schedule and cannot be deleted. You can edit its nutrition info instead.',
        });
      }

      await pool.query('DELETE FROM food_items WHERE id = ?', [id]);
      return res.json({ message: 'Food item deleted.' });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
