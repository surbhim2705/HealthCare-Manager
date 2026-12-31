const express = require('express');
const bcrypt = require('bcryptjs');
const { body } = require('express-validator');
const { pool } = require('../config/db');
const { signToken, requireAuth } = require('../middleware/auth');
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
const { ensureDailyRoutine, syncCalorieTracking } = require('../services/syncService');

const router = express.Router();

async function fetchUserBundle(userId) {
  const [[user]] = await pool.query(
    `SELECT u.id, u.full_name, u.email, u.created_at,
            p.age, p.gender, p.height_cm, p.weight_kg, p.activity_level, p.goal_type,
            p.daily_calorie_goal, p.daily_water_goal_ml, p.skip_alert_threshold,
            p.reminders_enabled, p.email_notifications, p.skipped_meal_alerts, p.photo_url
     FROM users u
     LEFT JOIN user_profiles p ON p.user_id = u.id
     WHERE u.id = ?`,
    [userId]
  );
  if (!user) return null;

  const age = Number(user.age || 22);
  const weightKg = Number(user.weight_kg || 65);
  const heightCm = Number(user.height_cm || 170);
  const gender = user.gender || 'M';
  const activityLevel = user.activity_level || 'moderate';
  const bmi = calculateBMI(weightKg, heightCm);
  const bmiCategory = getBMICategory(bmi);
  const bmr = calculateBMR(age, weightKg, heightCm, gender);
  const tdee = calculateTDEE(bmr, activityLevel);

  return {
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    createdAt: user.created_at,
    profile: {
      age,
      gender,
      heightCm,
      weightKg,
      activityLevel,
      goalType: user.goal_type || 'maintain',
      dailyCalorieGoal: Number(user.daily_calorie_goal || tdee),
      dailyWaterGoalMl: Number(user.daily_water_goal_ml || 2500),
      skipAlertThreshold: Number(user.skip_alert_threshold || 3),
      remindersEnabled: Boolean(user.reminders_enabled),
      emailNotifications: Boolean(user.email_notifications),
      skippedMealAlerts: Boolean(user.skipped_meal_alerts),
      photoUrl: user.photo_url || null,
      bmi,
      bmiCategory,
      bmr,
      tdee,
    },
  };
}

// POST /api/auth/register
router.post(
  '/register',
  [
    body('fullName').trim().isLength({ min: 2, max: 120 }).withMessage('Full name must be between 2 and 120 characters.'),
    body('email').trim().isEmail().normalizeEmail().withMessage('Please enter a valid email address.'),
    body('password').isLength({ min: 8, max: 100 }).withMessage('Password must be at least 8 characters long.'),
    body('age').optional().isInt({ min: 10, max: 100 }).withMessage('Age must be between 10 and 100.'),
    body('gender').optional().isIn(['M', 'F', 'm', 'f']).withMessage('Gender must be M or F.'),
    body('heightCm').optional().isFloat({ min: 50, max: 250 }).withMessage('Height must be between 50 and 250 cm.'),
    body('weightKg').optional().isFloat({ min: 20, max: 250 }).withMessage('Weight must be between 20 and 250 kg.'),
    body('activityLevel').optional().isIn(['sedentary', 'light', 'moderate', 'active', 'very_active']),
    body('goalType').optional().isIn(['lose', 'maintain', 'gain']),
    handleValidation,
  ],
  async (req, res, next) => {
    let conn;
    try {
      conn = await pool.getConnection();
      const {
        fullName,
        email,
        password,
        age = 22,
        gender = 'M',
        heightCm = 170,
        weightKg = 65,
        activityLevel = 'moderate',
        goalType = 'maintain',
      } = req.body;

      const [existing] = await conn.query('SELECT id FROM users WHERE email = ?', [email]);
      if (existing.length > 0) {
        return res.status(409).json({ error: 'An account with this email already exists.' });
      }

      const passwordHash = await bcrypt.hash(password, 12);
      const normGender = String(gender).toUpperCase();
      const bmi = calculateBMI(weightKg, heightCm);
      const bmiCategory = getBMICategory(bmi);
      const bmr = calculateBMR(age, weightKg, heightCm, normGender);
      const tdee = calculateTDEE(bmr, activityLevel);
      const dailyCalorieGoal = calculateRecommendedGoal(tdee, bmiCategory, goalType);
      const dailyWaterGoalMl = calculateWaterGoalMl(weightKg, activityLevel);

      await conn.beginTransaction();

      const [userResult] = await conn.query(
        'INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)',
        [fullName, email, passwordHash]
      );
      const userId = userResult.insertId;

      await conn.query(
        `INSERT INTO user_profiles
          (user_id, age, gender, height_cm, weight_kg, activity_level, goal_type,
           daily_calorie_goal, daily_water_goal_ml, skip_alert_threshold)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 3)`,
        [userId, age, normGender, heightCm, weightKg, activityLevel, goalType, dailyCalorieGoal, dailyWaterGoalMl]
      );

      await conn.query(
        `INSERT INTO bmi_history
          (user_id, age, gender, height_cm, weight_kg, activity_level, bmi, bmi_category, bmr, tdee)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [userId, age, normGender, heightCm, weightKg, activityLevel, bmi, bmiCategory, bmr, tdee]
      );

      await conn.commit();

      const today = getTodayDateString();
      await ensureDailyRoutine(userId, today);
      await syncCalorieTracking(userId, today);

      const user = await fetchUserBundle(userId);
      const token = signToken({ sub: user.id, email: user.email, fullName: user.fullName });

      return res.status(201).json({
        message: 'Account created successfully.',
        token,
        user,
      });
    } catch (err) {
      if (conn) {
        try { await conn.rollback(); } catch { /* ignore */ }
      }
      return next(err);
    } finally {
      if (conn) conn.release();
    }
  }
);

// POST /api/auth/login
router.post(
  '/login',
  [
    body('email').trim().isEmail().normalizeEmail().withMessage('Please enter a valid email address.'),
    body('password').notEmpty().withMessage('Password is required.'),
    handleValidation,
  ],
  async (req, res, next) => {
    try {
      const { email, password } = req.body;
      const [[row]] = await pool.query(
        'SELECT id, full_name, email, password_hash FROM users WHERE email = ?',
        [email]
      );
      if (!row) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }

      const valid = await bcrypt.compare(password, row.password_hash);
      if (!valid) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }

      const user = await fetchUserBundle(row.id);
      const token = signToken({ sub: row.id, email: row.email, fullName: row.full_name });

      return res.json({
        message: 'Signed in successfully.',
        token,
        user,
      });
    } catch (err) {
      return next(err);
    }
  }
);

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await fetchUserBundle(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User account not found.' });
    }
    return res.json({ user });
  } catch (err) {
    return next(err);
  }
});

// POST /api/auth/logout (stateless JWT client logout acknowledgement)
router.post('/logout', requireAuth, (_req, res) => {
  res.json({ message: 'Logged out successfully.' });
});

// POST /api/auth/change-password
router.post(
  '/change-password',
  requireAuth,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required.'),
    body('newPassword').isLength({ min: 8, max: 100 }).withMessage('New password must be at least 8 characters long.'),
    handleValidation,
  ],
  async (req, res, next) => {
    try {
      const { currentPassword, newPassword } = req.body;
      const [[user]] = await pool.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
      if (!user) {
        return res.status(404).json({ error: 'User not found.' });
      }

      const match = await bcrypt.compare(currentPassword, user.password_hash);
      if (!match) {
        return res.status(400).json({ error: 'Current password is incorrect.' });
      }

      const newHash = await bcrypt.hash(newPassword, 12);
      await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, req.user.id]);

      return res.json({ message: 'Password updated successfully.' });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
module.exports.fetchUserBundle = fetchUserBundle;
