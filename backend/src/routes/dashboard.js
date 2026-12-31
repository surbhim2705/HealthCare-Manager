const express = require('express');
const { pool } = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const {
  calculateBMI,
  getBMICategory,
  calculateBMR,
  calculateTDEE,
  getTodayDateString,
  isValidDateString,
  round2,
} = require('../utils/calculations');
const { ensureDailyRoutine, syncCalorieTracking, getRecoveryFoods } = require('../services/syncService');
const { MEAL_TYPES } = require('../config/constants');

const router = express.Router();

// GET /api/dashboard?date=YYYY-MM-DD
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const date = isValidDateString(req.query.date) ? req.query.date : getTodayDateString();
    await ensureDailyRoutine(req.user.id, date);

    const [[user]] = await pool.query(
      `SELECT u.id, u.full_name, u.email,
              p.age, p.gender, p.height_cm, p.weight_kg, p.activity_level, p.goal_type,
              p.daily_calorie_goal, p.daily_water_goal_ml, p.skip_alert_threshold
       FROM users u
       LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE u.id = ?`,
      [req.user.id]
    );

    const age = Number(user.age || 22);
    const weightKg = Number(user.weight_kg || 65);
    const heightCm = Number(user.height_cm || 170);
    const gender = user.gender || 'M';
    const activityLevel = user.activity_level || 'moderate';
    const bmi = calculateBMI(weightKg, heightCm);
    const bmiCategory = getBMICategory(bmi);
    const bmr = calculateBMR(age, weightKg, heightCm, gender);
    const tdee = calculateTDEE(bmr, activityLevel);

    const summary = await syncCalorieTracking(req.user.id, date);

    // Meal-wise breakdown for today
    const [mealBreakdownRows] = await pool.query(
      `SELECT meal_type,
              COALESCE(SUM(CASE WHEN status = 'completed' THEN total_calories ELSE 0 END), 0) AS calories,
              COUNT(CASE WHEN status = 'completed' THEN 1 END) AS items_count
       FROM meal_records
       WHERE user_id = ? AND meal_date = ?
       GROUP BY meal_type`,
      [req.user.id, date]
    );

    const mealBreakdown = MEAL_TYPES.map((type) => {
      const match = mealBreakdownRows.find((r) => r.meal_type === type);
      return {
        mealType: type,
        calories: match ? round2(match.calories) : 0,
        itemsCount: match ? Number(match.items_count) : 0,
      };
    });

    // Water log for today
    const [[waterRow]] = await pool.query(
      'SELECT amount_ml, goal_ml, glasses_count FROM water_logs WHERE user_id = ? AND log_date = ?',
      [req.user.id, date]
    );
    const waterGoalMl = waterRow ? Number(waterRow.goal_ml) : Number(user.daily_water_goal_ml || 2500);
    const waterAmountMl = waterRow ? Number(waterRow.amount_ml) : 0;

    // 7-day calorie trend
    const [weeklyRows] = await pool.query(
      `SELECT track_date, calories_consumed, calorie_goal
       FROM calorie_tracking
       WHERE user_id = ? AND track_date <= ? AND track_date >= DATE_SUB(?, INTERVAL 6 DAY)
       ORDER BY track_date ASC`,
      [req.user.id, date, date]
    );

    const weeklyMap = new Map(weeklyRows.map((r) => [String(r.track_date).slice(0, 10), r]));
    const weeklyTrend = [];
    const baseDate = new Date(`${date}T00:00:00`);
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(baseDate);
      d.setDate(d.getDate() - i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { weekday: 'short' });
      const rec = weeklyMap.get(iso);
      weeklyTrend.push({
        date: iso,
        label,
        consumed: rec ? round2(rec.calories_consumed) : 0,
        goal: rec ? Number(rec.calorie_goal) : summary.calorieGoal,
      });
    }

    // Recent meal logs
    const [recentMeals] = await pool.query(
      `SELECT id, meal_type, food_name_snapshot, quantity, total_calories, status, slot_time, created_at
       FROM meal_records
       WHERE user_id = ? AND meal_date = ?
       ORDER BY created_at DESC
       LIMIT 6`,
      [req.user.id, date]
    );

    const [routineRows] = await pool.query(
      `SELECT COUNT(*) AS total_slots,
              SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_slots,
              SUM(CASE WHEN status = 'skipped' THEN 1 ELSE 0 END) AS skipped_slots
       FROM daily_routines
       WHERE user_id = ? AND routine_date = ?`,
      [req.user.id, date]
    );

    const totalSlots = Number(routineRows[0].total_slots || 14);
    const completedSlots = Number(routineRows[0].completed_slots || 0);
    const skippedSlots = Number(routineRows[0].skipped_slots || 0);
    const recoveryFoods = summary.skipAnalysis.warningTriggered ? await getRecoveryFoods() : [];

    // Health summary status
    const caloriePct = summary.calorieGoal > 0
      ? Math.round((summary.caloriesConsumed / summary.calorieGoal) * 100)
      : 0;

    let healthSummaryText = 'Start logging your meals today to track your personalized calorie and routine progress.';
    if (summary.skipAnalysis.warningTriggered) {
      healthSummaryText = `Warning: You have skipped ${summary.skipAnalysis.maxStreak} consecutive scheduled meals. Have a balanced recovery snack soon to keep energy steady.`;
    } else if (summary.caloriesConsumed > summary.calorieGoal * 1.15) {
      healthSummaryText = 'You are slightly above your daily calorie target today. Consider a light, vegetable-forward dinner and extra hydration.';
    } else if (summary.caloriesConsumed > 0 && caloriePct >= 70) {
      healthSummaryText = 'Great consistency today! Your calorie intake is tracking closely with your personalized daily target.';
    } else if (summary.caloriesConsumed > 0) {
      healthSummaryText = 'Good start to the day. Keep following your planned meal schedule to meet your nutrition goal.';
    }

    return res.json({
      date,
      user: {
        fullName: user.full_name,
        bmi,
        bmiCategory,
        bmr,
        tdee,
        weightKg,
        heightCm,
        age,
        gender,
        activityLevel,
        goalType: user.goal_type || 'maintain',
      },
      calories: {
        goal: summary.calorieGoal,
        consumed: summary.caloriesConsumed,
        remaining: summary.caloriesRemaining,
        percentage: Math.min(150, caloriePct),
        macros: {
          protein_g: summary.protein_g,
          carbs_g: summary.carbs_g,
          fat_g: summary.fat_g,
        },
      },
      routine: {
        totalSlots,
        completedSlots,
        skippedSlots,
        progressPct: Math.round((completedSlots / Math.max(1, totalSlots)) * 100),
        skipAnalysis: summary.skipAnalysis,
        recoveryFoods,
      },
      water: {
        amountMl: waterAmountMl,
        goalMl: waterGoalMl,
        glassesCount: waterRow ? Number(waterRow.glasses_count) : 0,
        percentage: Math.min(100, Math.round((waterAmountMl / Math.max(1, waterGoalMl)) * 100)),
      },
      mealBreakdown,
      weeklyTrend,
      recentMeals,
      healthSummary: healthSummaryText,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
