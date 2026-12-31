const express = require('express');
const { body, param } = require('express-validator');
const { pool } = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { analyzeConsecutiveSkips, getTodayDateString, isValidDateString } = require('../utils/calculations');
const { ensureDailyRoutine, syncCalorieTracking, getRecoveryFoods } = require('../services/syncService');

const router = express.Router();

// GET /api/routines?date=YYYY-MM-DD
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const routineDate = isValidDateString(req.query.date) ? req.query.date : getTodayDateString();
    await ensureDailyRoutine(req.user.id, routineDate);

    const [[profile]] = await pool.query(
      'SELECT skip_alert_threshold, reminders_enabled, skipped_meal_alerts FROM user_profiles WHERE user_id = ?',
      [req.user.id]
    );
    const threshold = profile ? Number(profile.skip_alert_threshold) : 3;

    const [slots] = await pool.query(
      `SELECT r.id, r.routine_date, r.slot_time, r.sort_order, r.meal_type,
              r.planned_food_id, r.status, r.reminder_enabled, r.notes, r.updated_at,
              f.name AS food_name, f.calories, f.protein_g, f.carbs_g, f.fat_g, f.serving_size
       FROM daily_routines r
       LEFT JOIN food_items f ON f.id = r.planned_food_id
       WHERE r.user_id = ? AND r.routine_date = ?
       ORDER BY r.sort_order ASC`,
      [req.user.id, routineDate]
    );

    const skipAnalysis = analyzeConsecutiveSkips(slots, threshold);
    const recoveryFoods = skipAnalysis.warningTriggered ? await getRecoveryFoods() : [];
    const totalSlots = slots.length || 14;
    const progressPct = Math.round((skipAnalysis.totalCompleted / totalSlots) * 100);

    await syncCalorieTracking(req.user.id, routineDate);

    return res.json({
      date: routineDate,
      slots,
      skipAnalysis,
      recoveryFoods,
      progressPct,
      settings: {
        skipAlertThreshold: threshold,
        remindersEnabled: profile ? Boolean(profile.reminders_enabled) : true,
        skippedMealAlerts: profile ? Boolean(profile.skipped_meal_alerts) : true,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/routines/:id
router.put(
  '/:id',
  requireAuth,
  [
    param('id').isInt({ min: 1 }),
    body('status').optional().isIn(['pending', 'completed', 'skipped']),
    body('reminderEnabled').optional().isBoolean(),
    body('plannedFoodId').optional({ nullable: true }).isInt({ min: 1 }),
    body('notes').optional({ nullable: true }).trim().isLength({ max: 255 }),
    body('logToMeals').optional().isBoolean(),
    handleValidation,
  ],
  async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const [[existing]] = await pool.query(
        'SELECT * FROM daily_routines WHERE id = ? AND user_id = ?',
        [id, req.user.id]
      );
      if (!existing) {
        return res.status(404).json({ error: 'Routine slot not found.' });
      }

      const status = req.body.status || existing.status;
      const reminderEnabled = req.body.reminderEnabled !== undefined
        ? (req.body.reminderEnabled ? 1 : 0)
        : existing.reminder_enabled;
      const plannedFoodId = req.body.plannedFoodId !== undefined
        ? (req.body.plannedFoodId ? Number(req.body.plannedFoodId) : null)
        : existing.planned_food_id;
      const notes = req.body.notes !== undefined ? req.body.notes : existing.notes;

      await pool.query(
        `UPDATE daily_routines
         SET status = ?, reminder_enabled = ?, planned_food_id = ?, notes = ?
         WHERE id = ? AND user_id = ?`,
        [status, reminderEnabled, plannedFoodId, notes, id, req.user.id]
      );

      // Optional: automatically log the planned food into meal_records when marking completed
      if (req.body.logToMeals && status === 'completed' && plannedFoodId) {
        const [[existingMeal]] = await pool.query(
          `SELECT id FROM meal_records
           WHERE user_id = ? AND meal_date = ? AND slot_time = ? LIMIT 1`,
          [req.user.id, existing.routine_date, existing.slot_time]
        );
        if (!existingMeal) {
          const [[food]] = await pool.query('SELECT * FROM food_items WHERE id = ?', [plannedFoodId]);
          if (food) {
            await pool.query(
              `INSERT INTO meal_records
                (user_id, meal_date, meal_type, slot_time, food_item_id, food_name_snapshot,
                 quantity, unit_calories, total_calories, protein_g, carbs_g, fat_g, status)
               VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, 'completed')`,
              [
                req.user.id, existing.routine_date, existing.meal_type, existing.slot_time,
                food.id, food.name, food.calories, food.calories,
                food.protein_g, food.carbs_g, food.fat_g,
              ]
            );
          }
        }
      }

      const [slots] = await pool.query(
        `SELECT r.*, f.name AS food_name, f.calories, f.protein_g, f.carbs_g, f.fat_g, f.serving_size
         FROM daily_routines r
         LEFT JOIN food_items f ON f.id = r.planned_food_id
         WHERE r.user_id = ? AND r.routine_date = ?
         ORDER BY r.sort_order ASC`,
        [req.user.id, existing.routine_date]
      );

      const [[profile]] = await pool.query(
        'SELECT skip_alert_threshold FROM user_profiles WHERE user_id = ?',
        [req.user.id]
      );
      const threshold = profile ? Number(profile.skip_alert_threshold) : 3;
      const skipAnalysis = analyzeConsecutiveSkips(slots, threshold);
      const recoveryFoods = skipAnalysis.warningTriggered ? await getRecoveryFoods() : [];
      const summary = await syncCalorieTracking(req.user.id, existing.routine_date);

      return res.json({
        message: `${existing.slot_time} marked as ${status}.`,
        slots,
        skipAnalysis,
        recoveryFoods,
        summary,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// POST /api/routines/reset-date
router.post(
  '/reset-date',
  requireAuth,
  [
    body('date').optional().custom((v) => isValidDateString(v)).withMessage('Date must be YYYY-MM-DD.'),
    handleValidation,
  ],
  async (req, res, next) => {
    try {
      const routineDate = req.body.date || getTodayDateString();
      await pool.query(
        'DELETE FROM daily_routines WHERE user_id = ? AND routine_date = ?',
        [req.user.id, routineDate]
      );
      await ensureDailyRoutine(req.user.id, routineDate);
      await syncCalorieTracking(req.user.id, routineDate);
      return res.json({ message: 'Daily routine reset to the original 14-slot C++ schedule.' });
    } catch (err) {
      return next(err);
    }
  }
);

// PUT /api/routines/settings/rule
router.put(
  '/settings/rule',
  requireAuth,
  [
    body('skipAlertThreshold').isInt({ min: 1, max: 10 }).withMessage('Threshold must be between 1 and 10.'),
    handleValidation,
  ],
  async (req, res, next) => {
    try {
      const threshold = Number(req.body.skipAlertThreshold);
      await pool.query(
        'UPDATE user_profiles SET skip_alert_threshold = ? WHERE user_id = ?',
        [threshold, req.user.id]
      );
      await syncCalorieTracking(req.user.id, getTodayDateString());
      return res.json({ message: `Skipped-meal alert threshold updated to ${threshold}.`, skipAlertThreshold: threshold });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
