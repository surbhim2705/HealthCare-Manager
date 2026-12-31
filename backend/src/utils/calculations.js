const { ACTIVITY_MULTIPLIERS } = require('../config/constants');

/**
 * Exact BMR formula from original final_food.cpp (Mifflin-St Jeor equation):
 *   Male:   10 * weight + 6.25 * height - 5 * age + 5
 *   Female: 10 * weight + 6.25 * height - 5 * age - 161
 */
function calculateBMR(age, weightKg, heightCm, gender) {
  const g = String(gender || 'M').toUpperCase();
  const base = 10 * Number(weightKg) + 6.25 * Number(heightCm) - 5 * Number(age);
  return Math.round((g === 'M' ? base + 5 : base - 161) * 100) / 100;
}

/**
 * Standard BMI formula: weight(kg) / (height(m))^2
 */
function calculateBMI(weightKg, heightCm) {
  const heightM = Number(heightCm) / 100;
  if (!heightM || heightM <= 0) return 0;
  return Math.round((Number(weightKg) / (heightM * heightM)) * 100) / 100;
}

function getBMICategory(bmi) {
  const value = Number(bmi);
  if (value < 18.5) return 'Underweight';
  if (value < 25) return 'Normal Weight';
  if (value < 30) return 'Overweight';
  return 'Obese';
}

function getBMIExplanation(bmiCategory, bmi) {
  switch (bmiCategory) {
    case 'Underweight':
      return {
        summary: `A BMI of ${bmi} falls in the underweight range (< 18.5).`,
        guidance: 'Focus on nutrient-dense, calorie-rich balanced meals including protein, healthy fats, dairy, nuts, and whole grains.',
        color: 'amber',
      };
    case 'Normal Weight':
      return {
        summary: `A BMI of ${bmi} is within the healthy normal range (18.5 – 24.9).`,
        guidance: 'Maintain your balanced eating schedule, regular hydration, and consistent physical activity to sustain energy levels.',
        color: 'emerald',
      };
    case 'Overweight':
      return {
        summary: `A BMI of ${bmi} falls in the overweight range (25.0 – 29.9).`,
        guidance: 'Consider a moderate calorie deficit paired with high-fiber vegetables, lean protein, portion control, and regular walking.',
        color: 'orange',
      };
    default:
      return {
        summary: `A BMI of ${bmi} falls in the obese range (≥ 30.0).`,
        guidance: 'Prioritize whole foods, mindful portion sizes, reduced sugary beverages, and discuss personalized wellness goals with a qualified professional.',
        color: 'rose',
      };
  }
}

function calculateTDEE(bmr, activityLevel = 'moderate') {
  const entry = ACTIVITY_MULTIPLIERS[activityLevel] || ACTIVITY_MULTIPLIERS.moderate;
  return Math.round(Number(bmr) * entry.factor);
}

function calculateRecommendedGoal(tdee, bmiCategory, goalType = 'maintain') {
  const base = Number(tdee) || 2000;
  if (goalType === 'lose') return Math.max(1200, Math.round(base - 400));
  if (goalType === 'gain') return Math.round(base + 350);
  if (bmiCategory === 'Underweight' && goalType === 'maintain') return Math.round(base + 200);
  return Math.round(base);
}

function calculateWaterGoalMl(weightKg, activityLevel = 'moderate') {
  const base = Number(weightKg || 65) * 35;
  const bonus = activityLevel === 'active' || activityLevel === 'very_active' ? 500 : activityLevel === 'moderate' ? 250 : 0;
  return Math.round((base + bonus) / 250) * 250;
}

/**
 * Preserves the exact consecutive skipped-meal rule from final_food.cpp:
 * checkConsecutiveNulls() / handleThreeNulls()
 */
function analyzeConsecutiveSkips(slots, threshold = 3) {
  const safeThreshold = Math.max(1, Math.min(10, Number(threshold) || 3));
  let currentStreak = 0;
  let maxStreak = 0;
  let warningCount = 0;
  let totalSkipped = 0;
  let totalCompleted = 0;
  let totalPending = 0;

  for (const slot of slots) {
    if (slot.status === 'skipped') {
      totalSkipped += 1;
      currentStreak += 1;
      if (currentStreak > maxStreak) maxStreak = currentStreak;
      if (currentStreak >= safeThreshold && currentStreak % safeThreshold === 0) {
        warningCount += 1;
      }
    } else if (slot.status === 'completed') {
      totalCompleted += 1;
      currentStreak = 0;
    } else {
      totalPending += 1;
      currentStreak = 0;
    }
  }

  return {
    threshold: safeThreshold,
    currentStreak,
    maxStreak,
    warningTriggered: maxStreak >= safeThreshold,
    warningCount,
    totalSkipped,
    totalCompleted,
    totalPending,
  };
}

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isValidDateString(str) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(str || ''));
}

function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

module.exports = {
  calculateBMR,
  calculateBMI,
  getBMICategory,
  getBMIExplanation,
  calculateTDEE,
  calculateRecommendedGoal,
  calculateWaterGoalMl,
  analyzeConsecutiveSkips,
  getTodayDateString,
  isValidDateString,
  round2,
};
