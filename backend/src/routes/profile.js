const express = require('express');
const { body } = require('express-validator');
const { pool } = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const {
  calculateBMI,
  getBMICategory,
  calculateBMR,
  calculateTDEE,
  calculateRecommendedGoal,
  calculateWaterGoalMl,
  getTodayDateString,
} = require('../utils/calculations');
const { syncCalorieTracking } = require('../services/syncService');
const { fetchUserBundle } = require('./auth');

const router = express.Router();

// GET /api/profile
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const user = await fetchUserBundle(req.user.id);
    if (!user) return res.status(404).json({ error: 'Profile not found.' });
    return res.json({ user });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/profile
router.put(
  '/',
  requireAuth,
  [
    body('fullName').optional().trim().isLength({ min: 2, max: 120 }).withMessage('Full name must be 2–120 characters.'),
    body('age').optional().isInt({ min: 10, max: 100 }).withMessage('Age must be between 10 and 100.'),
    body('gender').optional().isIn(['M', 'F', 'm', 'f']).withMessage('Gender must be M or F.'),
    body('heightCm').optional().isFloat({ min: 50, max: 250 }).withMessage('Height must be between 50 and 250 cm.'),
    body('weightKg').optional().isFloat({ min: 20, max: 250 }).withMessage('Weight must be between 20 and 250 kg.'),
    body('activityLevel').optional().isIn(['sedentary', 'light', 'moderate', 'active', 'very_active']),
    body('goalType').optional().isIn(['lose', 'maintain', 'gain']),
    body('dailyCalorieGoal').optional().isInt({ min: 1000, max: 6000 }).withMessage('Daily calorie goal must be 1000–6000 kcal.'),
    body('dailyWaterGoalMl').optional().isInt({ min: 500, max: 8000 }).withMessage('Daily water goal must be 500–8000 ml.'),
    body('skipAlertThreshold').optional().isInt({ min: 1, max: 10 }).withMessage('Skipped-meal threshold must be between 1 and 10.'),
    body('remindersEnabled').optional().isBoolean(),
    body('emailNotifications').optional().isBoolean(),
    body('skippedMealAlerts').optional().isBoolean(),
    body('recalculateGoal').optional().isBoolean(),
    body('recordBmiHistory').optional().isBoolean(),
    handleValidation,
  ],
  async (req, res, next) => {
    try {
      const current = await fetchUserBundle(req.user.id);
      if (!current) return res.status(404).json({ error: 'User not found.' });

      const p = current.profile;
      const fullName = req.body.fullName !== undefined ? req.body.fullName : current.fullName;
      const age = req.body.age !== undefined ? Number(req.body.age) : p.age;
      const gender = req.body.gender !== undefined ? String(req.body.gender).toUpperCase() : p.gender;
      const heightCm = req.body.heightCm !== undefined ? Number(req.body.heightCm) : p.heightCm;
      const weightKg = req.body.weightKg !== undefined ? Number(req.body.weightKg) : p.weightKg;
      const activityLevel = req.body.activityLevel || p.activityLevel;
      const goalType = req.body.goalType || p.goalType;

      const bmi = calculateBMI(weightKg, heightCm);
      const bmiCategory = getBMICategory(bmi);
      const bmr = calculateBMR(age, weightKg, heightCm, gender);
      const tdee = calculateTDEE(bmr, activityLevel);

      let dailyCalorieGoal = req.body.dailyCalorieGoal !== undefined
        ? Number(req.body.dailyCalorieGoal)
        : p.dailyCalorieGoal;

      if (req.body.recalculateGoal) {
        dailyCalorieGoal = calculateRecommendedGoal(tdee, bmiCategory, goalType);
      }

      const dailyWaterGoalMl = req.body.dailyWaterGoalMl !== undefined
        ? Number(req.body.dailyWaterGoalMl)
        : (req.body.recalculateGoal ? calculateWaterGoalMl(weightKg, activityLevel) : p.dailyWaterGoalMl);

      const skipAlertThreshold = req.body.skipAlertThreshold !== undefined
        ? Number(req.body.skipAlertThreshold)
        : p.skipAlertThreshold;

      const remindersEnabled = req.body.remindersEnabled !== undefined ? (req.body.remindersEnabled ? 1 : 0) : (p.remindersEnabled ? 1 : 0);
      const emailNotifications = req.body.emailNotifications !== undefined ? (req.body.emailNotifications ? 1 : 0) : (p.emailNotifications ? 1 : 0);
      const skippedMealAlerts = req.body.skippedMealAlerts !== undefined ? (req.body.skippedMealAlerts ? 1 : 0) : (p.skippedMealAlerts ? 1 : 0);

      if (fullName !== current.fullName) {
        await pool.query('UPDATE users SET full_name = ? WHERE id = ?', [fullName, req.user.id]);
      }

      await pool.query(
        `UPDATE user_profiles
         SET age = ?, gender = ?, height_cm = ?, weight_kg = ?, activity_level = ?, goal_type = ?,
             daily_calorie_goal = ?, daily_water_goal_ml = ?, skip_alert_threshold = ?,
             reminders_enabled = ?, email_notifications = ?, skipped_meal_alerts = ?
         WHERE user_id = ?`,
        [
          age, gender, heightCm, weightKg, activityLevel, goalType,
          dailyCalorieGoal, dailyWaterGoalMl, skipAlertThreshold,
          remindersEnabled, emailNotifications, skippedMealAlerts,
          req.user.id,
        ]
      );

      const metricsChanged = heightCm !== p.heightCm || weightKg !== p.weightKg || age !== p.age || gender !== p.gender;
      if (metricsChanged || req.body.recordBmiHistory) {
        await pool.query(
          `INSERT INTO bmi_history
            (user_id, age, gender, height_cm, weight_kg, activity_level, bmi, bmi_category, bmr, tdee)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [req.user.id, age, gender, heightCm, weightKg, activityLevel, bmi, bmiCategory, bmr, tdee]
        );
      }

      await syncCalorieTracking(req.user.id, getTodayDateString());
      const updated = await fetchUserBundle(req.user.id);

      return res.json({
        message: 'Profile updated successfully.',
        user: updated,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// PUT /api/profile/photo
router.put(
  '/photo',
  requireAuth,
  [
    body('photoUrl')
      .custom((value) => {
        if (value === null || value === '') return true;
        if (typeof value !== 'string') return false;
        // Allow only image data URLs (PNG/JPEG/WEBP) up to ~1.5 MB base64
        const validDataUrl = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
        if (!validDataUrl) throw new Error('Only PNG, JPEG, or WEBP profile images are supported.');
        if (value.length > 2_000_000) throw new Error('Profile photo must be smaller than 1.5 MB.');
        return true;
      }),
    handleValidation,
  ],
  async (req, res, next) => {
    try {
      const photoUrl = req.body.photoUrl || null;
      await pool.query('UPDATE user_profiles SET photo_url = ? WHERE user_id = ?', [photoUrl, req.user.id]);
      const updated = await fetchUserBundle(req.user.id);
      return res.json({
        message: photoUrl ? 'Profile photo updated.' : 'Profile photo removed.',
        user: updated,
      });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
