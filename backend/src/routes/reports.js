const express = require('express');
const { pool } = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { getTodayDateString, isValidDateString, round2 } = require('../utils/calculations');
const { toCsv } = require('../utils/csv');
const { MEAL_TYPES } = require('../config/constants');

const router = express.Router();

function resolveRange(period, refDate) {
  const end = new Date(`${refDate}T00:00:00`);
  const start = new Date(end);
  if (period === 'daily') {
    // single day
  } else if (period === 'monthly') {
    start.setDate(start.getDate() - 29);
  } else {
    start.setDate(start.getDate() - 6);
  }
  const fmt = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return { startDate: fmt(start), endDate: fmt(end) };
}

// GET /api/reports/summary?period=daily|weekly|monthly&date=YYYY-MM-DD
router.get('/summary', requireAuth, async (req, res, next) => {
  try {
    const period = ['daily', 'weekly', 'monthly'].includes(req.query.period) ? req.query.period : 'weekly';
    const refDate = isValidDateString(req.query.date) ? req.query.date : getTodayDateString();
    const { startDate, endDate } = resolveRange(period, refDate);

    const [[profile]] = await pool.query(
      'SELECT daily_calorie_goal FROM user_profiles WHERE user_id = ?',
      [req.user.id]
    );
    const defaultGoal = profile ? Number(profile.daily_calorie_goal) : 2000;

    // Daily calorie series
    const [calRows] = await pool.query(
      `SELECT track_date, calorie_goal, calories_consumed, calories_remaining,
              protein_g, carbs_g, fat_g, meals_completed, meals_skipped, consecutive_skip_warning
       FROM calorie_tracking
       WHERE user_id = ? AND track_date BETWEEN ? AND ?
       ORDER BY track_date ASC`,
      [req.user.id, startDate, endDate]
    );

    const calMap = new Map(calRows.map((r) => [String(r.track_date).slice(0, 10), r]));
    const dailySeries = [];
    const cursor = new Date(`${startDate}T00:00:00`);
    const endObj = new Date(`${endDate}T00:00:00`);

    while (cursor <= endObj) {
      const iso = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
      const row = calMap.get(iso);
      dailySeries.push({
        date: iso,
        label: cursor.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        caloriesConsumed: row ? round2(row.calories_consumed) : 0,
        calorieGoal: row ? Number(row.calorie_goal) : defaultGoal,
        protein_g: row ? round2(row.protein_g) : 0,
        carbs_g: row ? round2(row.carbs_g) : 0,
        fat_g: row ? round2(row.fat_g) : 0,
        mealsCompleted: row ? Number(row.meals_completed) : 0,
        mealsSkipped: row ? Number(row.meals_skipped) : 0,
      });
      cursor.setDate(cursor.getDate() + 1);
    }

    // Meal-wise breakdown across the period
    const [mealTypeRows] = await pool.query(
      `SELECT meal_type,
              COALESCE(SUM(CASE WHEN status = 'completed' THEN total_calories ELSE 0 END), 0) AS calories,
              COUNT(CASE WHEN status = 'completed' THEN 1 END) AS entries
       FROM meal_records
       WHERE user_id = ? AND meal_date BETWEEN ? AND ?
       GROUP BY meal_type`,
      [req.user.id, startDate, endDate]
    );

    const mealTypeBreakdown = MEAL_TYPES.map((type) => {
      const r = mealTypeRows.find((x) => x.meal_type === type);
      return {
        mealType: type,
        calories: r ? round2(r.calories) : 0,
        entries: r ? Number(r.entries) : 0,
      };
    });

    // BMI history
    const [bmiHistory] = await pool.query(
      `SELECT id, bmi, bmi_category, bmr, tdee, weight_kg, height_cm, recorded_at
       FROM bmi_history
       WHERE user_id = ?
       ORDER BY recorded_at ASC
       LIMIT 30`,
      [req.user.id]
    );

    // Recent meal consumption history inside period
    const [mealHistory] = await pool.query(
      `SELECT id, meal_date, meal_type, slot_time, food_name_snapshot, quantity,
              total_calories, protein_g, carbs_g, fat_g, status
       FROM meal_records
       WHERE user_id = ? AND meal_date BETWEEN ? AND ?
       ORDER BY meal_date DESC, created_at DESC
       LIMIT 100`,
      [req.user.id, startDate, endDate]
    );

    const totalCalories = round2(dailySeries.reduce((s, d) => s + d.caloriesConsumed, 0));
    const activeDays = dailySeries.filter((d) => d.caloriesConsumed > 0).length;
    const avgCalories = activeDays > 0 ? round2(totalCalories / activeDays) : 0;
    const totalMealsCompleted = dailySeries.reduce((s, d) => s + d.mealsCompleted, 0);
    const totalMealsSkipped = dailySeries.reduce((s, d) => s + d.mealsSkipped, 0);
    const avgBmi = bmiHistory.length > 0
      ? round2(bmiHistory.reduce((s, b) => s + Number(b.bmi), 0) / bmiHistory.length)
      : null;

    // Save snapshot into health_reports only when requested explicitly
    if (req.query.save === 'true') {
      await pool.query(
        `INSERT INTO health_reports
          (user_id, report_type, period_start, period_end, avg_calories, total_calories, avg_bmi, meals_completed, meals_skipped, summary_text)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          req.user.id, period, startDate, endDate, avgCalories, totalCalories,
          avgBmi, totalMealsCompleted, totalMealsSkipped,
          `${period.toUpperCase()} report from ${startDate} to ${endDate}: avg ${avgCalories} kcal/active day.`,
        ]
      );
    }

    const [savedReports] = await pool.query(
      `SELECT id, report_type, period_start, period_end, avg_calories, total_calories, avg_bmi, meals_completed, meals_skipped, created_at
       FROM health_reports
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 10`,
      [req.user.id]
    );

    return res.json({
      period,
      startDate,
      endDate,
      stats: {
        totalCalories,
        avgCalories,
        activeDays,
        totalDays: dailySeries.length,
        totalMealsCompleted,
        totalMealsSkipped,
        avgBmi,
      },
      dailySeries,
      mealTypeBreakdown,
      bmiHistory,
      mealHistory,
      savedReports,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/reports/export?period=weekly&format=csv|json&date=YYYY-MM-DD
router.get('/export', requireAuth, async (req, res, next) => {
  try {
    const period = ['daily', 'weekly', 'monthly'].includes(req.query.period) ? req.query.period : 'weekly';
    const format = req.query.format === 'json' ? 'json' : 'csv';
    const refDate = isValidDateString(req.query.date) ? req.query.date : getTodayDateString();
    const { startDate, endDate } = resolveRange(period, refDate);

    const [mealRows] = await pool.query(
      `SELECT meal_date, meal_type, slot_time, food_name_snapshot, quantity,
              unit_calories, total_calories, protein_g, carbs_g, fat_g, status
       FROM meal_records
       WHERE user_id = ? AND meal_date BETWEEN ? AND ?
       ORDER BY meal_date ASC, meal_type ASC`,
      [req.user.id, startDate, endDate]
    );

    const [calRows] = await pool.query(
      `SELECT track_date, calorie_goal, calories_consumed, calories_remaining,
              protein_g, carbs_g, fat_g, meals_completed, meals_skipped
       FROM calorie_tracking
       WHERE user_id = ? AND track_date BETWEEN ? AND ?
       ORDER BY track_date ASC`,
      [req.user.id, startDate, endDate]
    );

    const fileBase = `healthcare-report-${period}-${startDate}-to-${endDate}`;

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${fileBase}.json"`);
      return res.send(JSON.stringify({ period, startDate, endDate, dailySummary: calRows, meals: mealRows }, null, 2));
    }

    const headers = ['Date', 'Meal Type', 'Slot Time', 'Food', 'Quantity', 'Unit Calories', 'Total Calories', 'Protein (g)', 'Carbs (g)', 'Fat (g)', 'Status'];
    const csvRows = mealRows.map((m) => [
      m.meal_date,
      m.meal_type,
      m.slot_time || '-',
      m.food_name_snapshot,
      m.quantity,
      m.unit_calories,
      m.total_calories,
      m.protein_g,
      m.carbs_g,
      m.fat_g,
      m.status,
    ]);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${fileBase}.csv"`);
    return res.send(toCsv(headers, csvRows));
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
