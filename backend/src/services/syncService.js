const { pool } = require('../config/db');
const {
  analyzeConsecutiveSkips,
  round2,
} = require('../utils/calculations');

/**
 * Ensures the user has a daily_routines row for each of the 14 original C++
 * schedule slots for the requested date. Idempotent via INSERT IGNORE.
 */
async function ensureDailyRoutine(userId, routineDate) {
  const [existing] = await pool.query(
    'SELECT COUNT(*) AS cnt FROM daily_routines WHERE user_id = ? AND routine_date = ?',
    [userId, routineDate]
  );

  if (existing[0].cnt === 0) {
    await pool.query(
      `INSERT IGNORE INTO daily_routines
        (user_id, routine_date, slot_time, sort_order, meal_type, planned_food_id, status, reminder_enabled)
       SELECT ?, ?, time_label, sort_order, meal_type, food_item_id, 'pending', 1
       FROM meal_templates
       WHERE is_system = 1
       ORDER BY sort_order ASC`,
      [userId, routineDate]
    );
  }
}

/**
 * Recomputes and upserts the calorie_tracking row for a given user & date
 * from live meal_records and daily_routines rows.
 */
async function syncCalorieTracking(userId, trackDate) {
  const [[profile]] = await pool.query(
    'SELECT daily_calorie_goal, skip_alert_threshold FROM user_profiles WHERE user_id = ?',
    [userId]
  );
  const calorieGoal = profile ? Number(profile.daily_calorie_goal) : 2000;
  const skipThreshold = profile ? Number(profile.skip_alert_threshold) : 3;

  const [[mealAgg]] = await pool.query(
    `SELECT
       COALESCE(SUM(CASE WHEN status = 'completed' THEN total_calories ELSE 0 END), 0) AS calories_consumed,
       COALESCE(SUM(CASE WHEN status = 'completed' THEN protein_g ELSE 0 END), 0) AS protein_g,
       COALESCE(SUM(CASE WHEN status = 'completed' THEN carbs_g ELSE 0 END), 0) AS carbs_g,
       COALESCE(SUM(CASE WHEN status = 'completed' THEN fat_g ELSE 0 END), 0) AS fat_g,
       COALESCE(SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END), 0) AS meal_entries_completed,
       COALESCE(SUM(CASE WHEN status = 'skipped' THEN 1 ELSE 0 END), 0) AS meal_entries_skipped
     FROM meal_records
     WHERE user_id = ? AND meal_date = ?`,
    [userId, trackDate]
  );

  const [routines] = await pool.query(
    `SELECT slot_time, status
     FROM daily_routines
     WHERE user_id = ? AND routine_date = ?
     ORDER BY sort_order ASC`,
    [userId, trackDate]
  );

  const skipAnalysis = analyzeConsecutiveSkips(routines, skipThreshold);
  const caloriesConsumed = round2(mealAgg.calories_consumed);
  const caloriesRemaining = round2(calorieGoal - caloriesConsumed);
  const mealsCompleted = Math.max(Number(mealAgg.meal_entries_completed), skipAnalysis.totalCompleted);
  const mealsSkipped = Math.max(Number(mealAgg.meal_entries_skipped), skipAnalysis.totalSkipped);

  await pool.query(
    `INSERT INTO calorie_tracking
      (user_id, track_date, calorie_goal, calories_consumed, calories_remaining,
       protein_g, carbs_g, fat_g, meals_completed, meals_skipped, consecutive_skip_warning)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       calorie_goal = VALUES(calorie_goal),
       calories_consumed = VALUES(calories_consumed),
       calories_remaining = VALUES(calories_remaining),
       protein_g = VALUES(protein_g),
       carbs_g = VALUES(carbs_g),
       fat_g = VALUES(fat_g),
       meals_completed = VALUES(meals_completed),
       meals_skipped = VALUES(meals_skipped),
       consecutive_skip_warning = VALUES(consecutive_skip_warning)`,
    [
      userId,
      trackDate,
      calorieGoal,
      caloriesConsumed,
      caloriesRemaining,
      round2(mealAgg.protein_g),
      round2(mealAgg.carbs_g),
      round2(mealAgg.fat_g),
      mealsCompleted,
      mealsSkipped,
      skipAnalysis.warningTriggered ? 1 : 0,
    ]
  );

  return {
    calorieGoal,
    caloriesConsumed,
    caloriesRemaining,
    protein_g: round2(mealAgg.protein_g),
    carbs_g: round2(mealAgg.carbs_g),
    fat_g: round2(mealAgg.fat_g),
    mealsCompleted,
    mealsSkipped,
    skipAnalysis,
  };
}

/**
 * Loads recovery food suggestions preserving final_food.cpp's first 5 items.
 */
async function getRecoveryFoods() {
  const [rows] = await pool.query(
    `SELECT id, name, calories, protein_g, carbs_g, fat_g, category, serving_size
     FROM food_items
     WHERE is_original_cpp = 1 AND name IN ('Milk', 'Fruits', 'Tea', 'Lunch', 'Eggs')
     ORDER BY FIELD(name, 'Milk', 'Fruits', 'Tea', 'Lunch', 'Eggs')`
  );
  return rows;
}

module.exports = {
  ensureDailyRoutine,
  syncCalorieTracking,
  getRecoveryFoods,
};
