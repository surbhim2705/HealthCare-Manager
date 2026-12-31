const express = require('express');
const { body, param } = require('express-validator');
const { pool } = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { MEAL_TYPES } = require('../config/constants');
const { getTodayDateString, isValidDateString, round2 } = require('../utils/calculations');
const { ensureDailyRoutine, syncCalorieTracking } = require('../services/syncService');

const router = express.Router();

// GET /api/meals?date=YYYY-MM-DD
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const mealDate = isValidDateString(req.query.date) ? req.query.date : getTodayDateString();
    await ensureDailyRoutine(req.user.id, mealDate);

    const [records] = await pool.query(
      `SELECT m.*, f.category, f.serving_size
       FROM meal_records m
       LEFT JOIN food_items f ON f.id = m.food_item_id
       WHERE m.user_id = ? AND m.meal_date = ?
       ORDER BY FIELD(m.meal_type, 'Breakfast', 'Lunch', 'Evening Snacks', 'Dinner'), m.created_at ASC`,
      [req.user.id, mealDate]
    );

    const summary = await syncCalorieTracking(req.user.id, mealDate);

    const grouped = {};
    for (const type of MEAL_TYPES) {
      const items = records.filter((r) => r.meal_type === type);
      const completedItems = items.filter((r) => r.status === 'completed');
      const totalCalories = round2(completedItems.reduce((sum, i) => sum + Number(i.total_calories), 0));
      const protein = round2(completedItems.reduce((sum, i) => sum + Number(i.protein_g), 0));
      const carbs = round2(completedItems.reduce((sum, i) => sum + Number(i.carbs_g), 0));
      const fat = round2(completedItems.reduce((sum, i) => sum + Number(i.fat_g), 0));
      const hasSkipped = items.some((i) => i.status === 'skipped');

      grouped[type] = {
        mealType: type,
        items,
        totalCalories,
        protein_g: protein,
        carbs_g: carbs,
        fat_g: fat,
        completionStatus: completedItems.length > 0 ? 'completed' : (hasSkipped ? 'skipped' : 'pending'),
      };
    }

    return res.json({
      date: mealDate,
      meals: grouped,
      records,
      summary,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/meals
router.post(
  '/',
  requireAuth,
  [
    body('mealDate').optional().custom((v) => isValidDateString(v)).withMessage('Date must be YYYY-MM-DD.'),
    body('mealType').isIn(MEAL_TYPES).withMessage('Invalid meal type.'),
    body('foodItemId').isInt({ min: 1 }).withMessage('Please select a valid food item.'),
    body('quantity').isFloat({ min: 0.25, max: 20 }).withMessage('Quantity must be between 0.25 and 20.'),
    body('slotTime').optional({ nullable: true }).trim().isLength({ max: 20 }),
    body('status').optional().isIn(['completed', 'pending', 'skipped']),
    body('notes').optional({ nullable: true }).trim().isLength({ max: 255 }),
    handleValidation,
  ],
  async (req, res, next) => {
    try {
      const mealDate = req.body.mealDate || getTodayDateString();
      const { mealType, foodItemId, quantity, slotTime = null, status = 'completed', notes = null } = req.body;

      const [[food]] = await pool.query(
        'SELECT * FROM food_items WHERE id = ? AND (created_by IS NULL OR created_by = ?)',
        [Number(foodItemId), req.user.id]
      );
      if (!food) {
        return res.status(404).json({ error: 'Selected food item not found.' });
      }

      const qty = Number(quantity);
      const totalCalories = status === 'skipped' ? 0 : round2(Number(food.calories) * qty);
      const protein = status === 'skipped' ? 0 : round2(Number(food.protein_g) * qty);
      const carbs = status === 'skipped' ? 0 : round2(Number(food.carbs_g) * qty);
      const fat = status === 'skipped' ? 0 : round2(Number(food.fat_g) * qty);

      const [result] = await pool.query(
        `INSERT INTO meal_records
          (user_id, meal_date, meal_type, slot_time, food_item_id, food_name_snapshot,
           quantity, unit_calories, total_calories, protein_g, carbs_g, fat_g, status, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          req.user.id, mealDate, mealType, slotTime, food.id, food.name,
          qty, Number(food.calories), totalCalories, protein, carbs, fat, status, notes,
        ]
      );

      // Sync corresponding slot in daily_routines if slotTime matches
      if (slotTime) {
        await ensureDailyRoutine(req.user.id, mealDate);
        await pool.query(
          'UPDATE daily_routines SET status = ? WHERE user_id = ? AND routine_date = ? AND slot_time = ?',
          [status, req.user.id, mealDate, slotTime]
        );
      }

      const summary = await syncCalorieTracking(req.user.id, mealDate);
      const [[created]] = await pool.query('SELECT * FROM meal_records WHERE id = ?', [result.insertId]);

      return res.status(201).json({
        message: `${food.name} added to ${mealType}.`,
        meal: created,
        summary,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// PUT /api/meals/:id
router.put(
  '/:id',
  requireAuth,
  [
    param('id').isInt({ min: 1 }),
    body('mealType').optional().isIn(MEAL_TYPES),
    body('quantity').optional().isFloat({ min: 0.25, max: 20 }),
    body('status').optional().isIn(['completed', 'pending', 'skipped']),
    body('notes').optional({ nullable: true }).trim().isLength({ max: 255 }),
    handleValidation,
  ],
  async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const [[existing]] = await pool.query(
        'SELECT * FROM meal_records WHERE id = ? AND user_id = ?',
        [id, req.user.id]
      );
      if (!existing) {
        return res.status(404).json({ error: 'Meal entry not found.' });
      }

      const mealType = req.body.mealType || existing.meal_type;
      const quantity = req.body.quantity !== undefined ? Number(req.body.quantity) : Number(existing.quantity);
      const status = req.body.status || existing.status;
      const notes = req.body.notes !== undefined ? req.body.notes : existing.notes;

      let unitCalories = Number(existing.unit_calories);
      let unitProtein = existing.quantity > 0 ? Number(existing.protein_g) / Number(existing.quantity) : 0;
      let unitCarbs = existing.quantity > 0 ? Number(existing.carbs_g) / Number(existing.quantity) : 0;
      let unitFat = existing.quantity > 0 ? Number(existing.fat_g) / Number(existing.quantity) : 0;

      if (existing.food_item_id) {
        const [[food]] = await pool.query('SELECT calories, protein_g, carbs_g, fat_g FROM food_items WHERE id = ?', [existing.food_item_id]);
        if (food) {
          unitCalories = Number(food.calories);
          unitProtein = Number(food.protein_g);
          unitCarbs = Number(food.carbs_g);
          unitFat = Number(food.fat_g);
        }
      }

      const totalCalories = status === 'skipped' ? 0 : round2(unitCalories * quantity);
      const protein = status === 'skipped' ? 0 : round2(unitProtein * quantity);
      const carbs = status === 'skipped' ? 0 : round2(unitCarbs * quantity);
      const fat = status === 'skipped' ? 0 : round2(unitFat * quantity);

      await pool.query(
        `UPDATE meal_records
         SET meal_type = ?, quantity = ?, unit_calories = ?, total_calories = ?,
             protein_g = ?, carbs_g = ?, fat_g = ?, status = ?, notes = ?
         WHERE id = ? AND user_id = ?`,
        [mealType, quantity, unitCalories, totalCalories, protein, carbs, fat, status, notes, id, req.user.id]
      );

      if (existing.slot_time) {
        await pool.query(
          'UPDATE daily_routines SET status = ? WHERE user_id = ? AND routine_date = ? AND slot_time = ?',
          [status, req.user.id, existing.meal_date, existing.slot_time]
        );
      }

      const summary = await syncCalorieTracking(req.user.id, existing.meal_date);
      const [[updated]] = await pool.query('SELECT * FROM meal_records WHERE id = ?', [id]);

      return res.json({ message: 'Meal entry updated.', meal: updated, summary });
    } catch (err) {
      return next(err);
    }
  }
);

// DELETE /api/meals/:id
router.delete(
  '/:id',
  requireAuth,
  [param('id').isInt({ min: 1 }), handleValidation],
  async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const [[existing]] = await pool.query(
        'SELECT * FROM meal_records WHERE id = ? AND user_id = ?',
        [id, req.user.id]
      );
      if (!existing) {
        return res.status(404).json({ error: 'Meal entry not found.' });
      }

      await pool.query('DELETE FROM meal_records WHERE id = ? AND user_id = ?', [id, req.user.id]);
      const summary = await syncCalorieTracking(req.user.id, existing.meal_date);

      return res.json({ message: 'Meal entry removed.', summary });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
