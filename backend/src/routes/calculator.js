const express = require('express');
const { body, param } = require('express-validator');
const { pool } = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const {
  calculateBMI,
  getBMICategory,
  getBMIExplanation,
  calculateBMR,
  calculateTDEE,
  calculateRecommendedGoal,
  calculateWaterGoalMl,
  getTodayDateString,
} = require('../utils/calculations');
const { syncCalorieTracking } = require('../services/syncService');

const router = express.Router();

// POST /api/calculator/calculate
router.post(
  '/calculate',
  requireAuth,
  [
    body('age').isInt({ min: 10, max: 100 }).withMessage('Age must be between 10 and 100 (original C++ range).'),
    body('weightKg').isFloat({ min: 20, max: 250 }).withMessage('Weight must be between 20 and 250 kg.'),
    body('heightCm').isFloat({ min: 50, max: 250 }).withMessage('Height must be between 50 and 250 cm.'),
    body('gender').isIn(['M', 'F', 'm', 'f']).withMessage('Gender must be M or F.'),
    body('activityLevel').optional().isIn(['sedentary', 'light', 'moderate', 'active', 'very_active']),
    body('goalType').optional().isIn(['lose', 'maintain', 'gain']),
    body('saveToProfile').optional().isBoolean(),
    handleValidation,
  ],
  async (req, res, next) => {
    try {
      const age = Number(req.body.age);
      const weightKg = Number(req.body.weightKg);
      const heightCm = Number(req.body.heightCm);
      const gender = String(req.body.gender).toUpperCase();
      const activityLevel = req.body.activityLevel || 'moderate';
      const goalType = req.body.goalType || 'maintain';
      const saveToProfile = Boolean(req.body.saveToProfile);

      const bmi = calculateBMI(weightKg, heightCm);
      const bmiCategory = getBMICategory(bmi);
      const explanation = getBMIExplanation(bmiCategory, bmi);
      const bmr = calculateBMR(age, weightKg, heightCm, gender);
      const tdee = calculateTDEE(bmr, activityLevel);
      const recommendedCalories = calculateRecommendedGoal(tdee, bmiCategory, goalType);
      const recommendedWaterMl = calculateWaterGoalMl(weightKg, activityLevel);

      const [insertResult] = await pool.query(
        `INSERT INTO bmi_history
          (user_id, age, gender, height_cm, weight_kg, activity_level, bmi, bmi_category, bmr, tdee)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [req.user.id, age, gender, heightCm, weightKg, activityLevel, bmi, bmiCategory, bmr, tdee]
      );

      if (saveToProfile) {
        await pool.query(
          `UPDATE user_profiles
           SET age = ?, gender = ?, height_cm = ?, weight_kg = ?, activity_level = ?,
               goal_type = ?, daily_calorie_goal = ?, daily_water_goal_ml = ?
           WHERE user_id = ?`,
          [age, gender, heightCm, weightKg, activityLevel, goalType, recommendedCalories, recommendedWaterMl, req.user.id]
        );
        await syncCalorieTracking(req.user.id, getTodayDateString());
      }

      const [[record]] = await pool.query('SELECT * FROM bmi_history WHERE id = ?', [insertResult.insertId]);

      return res.status(201).json({
        result: {
          id: record.id,
          age,
          gender,
          heightCm,
          weightKg,
          activityLevel,
          bmi,
          bmiCategory,
          bmr,
          tdee,
          recommendedCalories,
          recommendedWaterMl,
          explanation,
          formulaUsed: gender === 'M'
            ? '10 × weight(kg) + 6.25 × height(cm) − 5 × age + 5'
            : '10 × weight(kg) + 6.25 × height(cm) − 5 × age − 161',
          withinOriginalCppBounds: age >= 10 && age <= 100 && weightKg >= 20 && weightKg <= 150 && heightCm >= 50 && heightCm <= 250,
          recordedAt: record.recorded_at,
          savedToProfile: saveToProfile,
        },
      });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/calculator/history
router.get('/history', requireAuth, async (req, res, next) => {
  try {
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 30));
    const [rows] = await pool.query(
      `SELECT id, age, gender, height_cm, weight_kg, activity_level, bmi, bmi_category, bmr, tdee, recorded_at
       FROM bmi_history
       WHERE user_id = ?
       ORDER BY recorded_at DESC
       LIMIT ?`,
      [req.user.id, limit]
    );
    return res.json({ history: rows });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/calculator/history/:id
router.delete(
  '/history/:id',
  requireAuth,
  [param('id').isInt({ min: 1 }), handleValidation],
  async (req, res, next) => {
    try {
      const [result] = await pool.query(
        'DELETE FROM bmi_history WHERE id = ? AND user_id = ?',
        [Number(req.params.id), req.user.id]
      );
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'History record not found.' });
      }
      return res.json({ message: 'Calculation entry deleted.' });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
