const express = require('express');
const { body } = require('express-validator');
const { pool } = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { getTodayDateString, isValidDateString } = require('../utils/calculations');

const router = express.Router();

// GET /api/water?date=YYYY-MM-DD
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const logDate = isValidDateString(req.query.date) ? req.query.date : getTodayDateString();
    const [[profile]] = await pool.query(
      'SELECT daily_water_goal_ml FROM user_profiles WHERE user_id = ?',
      [req.user.id]
    );
    const defaultGoal = profile ? Number(profile.daily_water_goal_ml) : 2500;

    const [[row]] = await pool.query(
      'SELECT * FROM water_logs WHERE user_id = ? AND log_date = ?',
      [req.user.id, logDate]
    );

    const amountMl = row ? Number(row.amount_ml) : 0;
    const goalMl = row ? Number(row.goal_ml) : defaultGoal;
    const glassesCount = row ? Number(row.glasses_count) : 0;

    return res.json({
      date: logDate,
      amountMl,
      goalMl,
      glassesCount,
      percentage: Math.min(100, Math.round((amountMl / Math.max(1, goalMl)) * 100)),
    });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/water
router.put(
  '/',
  requireAuth,
  [
    body('date').optional().custom((v) => isValidDateString(v)),
    body('deltaMl').optional().isInt({ min: -2000, max: 2000 }),
    body('amountMl').optional().isInt({ min: 0, max: 10000 }),
    body('goalMl').optional().isInt({ min: 500, max: 8000 }),
    handleValidation,
  ],
  async (req, res, next) => {
    try {
      const logDate = req.body.date || getTodayDateString();
      const [[profile]] = await pool.query(
        'SELECT daily_water_goal_ml FROM user_profiles WHERE user_id = ?',
        [req.user.id]
      );
      const [[existing]] = await pool.query(
        'SELECT * FROM water_logs WHERE user_id = ? AND log_date = ?',
        [req.user.id, logDate]
      );

      const currentAmount = existing ? Number(existing.amount_ml) : 0;
      const goalMl = req.body.goalMl !== undefined
        ? Number(req.body.goalMl)
        : (existing ? Number(existing.goal_ml) : (profile ? Number(profile.daily_water_goal_ml) : 2500));

      let nextAmount = currentAmount;
      if (req.body.amountMl !== undefined) {
        nextAmount = Number(req.body.amountMl);
      } else if (req.body.deltaMl !== undefined) {
        nextAmount = Math.max(0, Math.min(10000, currentAmount + Number(req.body.deltaMl)));
      }

      const glassesCount = Math.round(nextAmount / 250);

      await pool.query(
        `INSERT INTO water_logs (user_id, log_date, amount_ml, goal_ml, glasses_count)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           amount_ml = VALUES(amount_ml),
           goal_ml = VALUES(goal_ml),
           glasses_count = VALUES(glasses_count)`,
        [req.user.id, logDate, nextAmount, goalMl, glassesCount]
      );

      return res.json({
        date: logDate,
        amountMl: nextAmount,
        goalMl,
        glassesCount,
        percentage: Math.min(100, Math.round((nextAmount / Math.max(1, goalMl)) * 100)),
      });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
