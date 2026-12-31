const express = require('express');
const { pool } = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const {
  calculateBMI,
  getBMICategory,
  calculateBMR,
  calculateTDEE,
  calculateRecommendedGoal,
  calculateWaterGoalMl,
} = require('../utils/calculations');
const { ACTIVITY_MULTIPLIERS } = require('../config/constants');

const router = express.Router();

// GET /api/recommendations
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const [[profile]] = await pool.query(
      `SELECT u.full_name, p.*
       FROM users u
       LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE u.id = ?`,
      [req.user.id]
    );

    const age = Number(profile.age || 22);
    const weightKg = Number(profile.weight_kg || 65);
    const heightCm = Number(profile.height_cm || 170);
    const gender = profile.gender || 'M';
    const activityLevel = profile.activity_level || 'moderate';
    const goalType = profile.goal_type || 'maintain';

    const bmi = calculateBMI(weightKg, heightCm);
    const bmiCategory = getBMICategory(bmi);
    const bmr = calculateBMR(age, weightKg, heightCm, gender);
    const tdee = calculateTDEE(bmr, activityLevel);
    const suggestedCalories = calculateRecommendedGoal(tdee, bmiCategory, goalType);
    const suggestedWaterMl = calculateWaterGoalMl(weightKg, activityLevel);

    // Fetch foods from DB to power real database-backed recommendations
    const [allFoods] = await pool.query(
      `SELECT id, name, calories, protein_g, carbs_g, fat_g, category, serving_size, is_original_cpp
       FROM food_items
       WHERE created_by IS NULL OR created_by = ?
       ORDER BY calories ASC`,
      [req.user.id]
    );

    const pickByNames = (names) =>
      names
        .map((n) => allFoods.find((f) => f.name.toLowerCase() === n.toLowerCase()))
        .filter(Boolean);

    let focusTitle = 'Balanced Maintenance Plan';
    let focusDescription = 'Focus on steady energy, adequate protein, colorful vegetables, and consistent meal timing.';
    let macroSplit = { proteinPct: 25, carbsPct: 50, fatPct: 25 };
    let recommendedFoods = [];
    let tips = [];

    if (bmiCategory === 'Underweight' || goalType === 'gain') {
      focusTitle = 'Healthy Weight & Energy Support';
      focusDescription = 'Pair regular meal intervals with calorie-dense, nutrient-rich foods to steadily meet your energy needs.';
      macroSplit = { proteinPct: 25, carbsPct: 50, fatPct: 25 };
      recommendedFoods = pickByNames(['Milk', 'Dry Fruits', 'Nuts', 'Eggs', 'Smoothie', 'Oatmeal', 'Vrn-Bhat', 'Chicken', 'Dosa']);
      tips = [
        'Aim for 4–5 balanced meals and snacks spaced every 3 hours.',
        'Add nutrient-dense toppings such as Dry Fruits, Nuts, or Cheese to regular meals.',
        'Include a protein source like Eggs, Milk, Yogurt, or Chicken with main meals.',
        'Avoid skipping Breakfast or Dinner — stay consistent with your daily routine.',
      ];
    } else if (bmiCategory === 'Overweight' || bmiCategory === 'Obese' || goalType === 'lose') {
      focusTitle = 'Smart Portion & Lean Nutrition Plan';
      focusDescription = 'Emphasize high-protein, high-fiber, lower-calorie whole foods while moderating sugary drinks and fried snacks.';
      macroSplit = { proteinPct: 30, carbsPct: 40, fatPct: 30 };
      recommendedFoods = pickByNames(['Salad', 'Vegetables', 'Soup', 'Fruits', 'Yogurt', 'Eggs', 'Fish', 'Oatmeal', 'Idli Sambar', 'Pohe']);
      tips = [
        'Start Lunch and Dinner with a bowl of Salad or Soup to improve fullness.',
        'Swap sugary beverages (Pepsi, Coldrinks, Frooti) for water, Tea, or unsweetened Coffee.',
        'Choose steamed or lightly cooked options like Idli Sambar, Pohe, or Fish over deep-fried snacks.',
        'Take a brisk 20–30 minute walk after meals and maintain steady water intake.',
      ];
    } else {
      recommendedFoods = pickByNames(['Oatmeal', 'Eggs', 'Pohe', 'Idli Sambar', 'Chapati', 'Salad', 'Fruits', 'Yogurt', 'Fish', 'Nuts']);
      tips = [
        'Distribute your daily target evenly: ~25% Breakfast, ~35% Lunch, ~15% Evening Snacks, ~25% Dinner.',
        'Pair complex carbohydrates (Chapati, Oatmeal, Pohe) with protein (Eggs, Yogurt, Fish, Chicken).',
        'Limit consecutive skipped meals — use the 3-meal alert to stay energized throughout the day.',
        'Hydrate steadily across the day to support metabolism and focus.',
      ];
    }

    const mealSuggestions = [
      {
        mealType: 'Breakfast',
        targetCalories: Math.round(suggestedCalories * 0.25),
        ideas: pickByNames(['Pohe', 'Oatmeal', 'Eggs', 'Idli Sambar', 'Milk', 'Fruits']),
      },
      {
        mealType: 'Lunch',
        targetCalories: Math.round(suggestedCalories * 0.35),
        ideas: pickByNames(['Chapati', 'Rice', 'Vrn-Bhat', 'Vegetables', 'Salad', 'Yogurt']),
      },
      {
        mealType: 'Evening Snacks',
        targetCalories: Math.round(suggestedCalories * 0.15),
        ideas: pickByNames(['Fruits', 'Nuts', 'Soup', 'Tea', 'Smoothie']),
      },
      {
        mealType: 'Dinner',
        targetCalories: Math.round(suggestedCalories * 0.25),
        ideas: pickByNames(['Fish', 'Chicken', 'Chapati', 'Vegetables', 'Salad', 'Soup']),
      },
    ];

    return res.json({
      disclaimer: 'These recommendations are general wellness and nutrition guidance based on standard formulas and are NOT a medical diagnosis, prescription, or substitute for professional healthcare advice.',
      metrics: {
        bmi,
        bmiCategory,
        bmr,
        tdee,
        activityLabel: (ACTIVITY_MULTIPLIERS[activityLevel] || ACTIVITY_MULTIPLIERS.moderate).label,
        goalType,
        suggestedCalories,
        suggestedWaterMl,
      },
      focusTitle,
      focusDescription,
      macroSplit,
      recommendedFoods,
      mealSuggestions,
      tips,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
