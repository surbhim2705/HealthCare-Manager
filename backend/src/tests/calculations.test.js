const assert = require('assert');
const {
  calculateBMR,
  calculateBMI,
  getBMICategory,
  calculateTDEE,
  analyzeConsecutiveSkips,
} = require('../utils/calculations');
const { ORIGINAL_FOOD_ITEMS, ORIGINAL_SCHEDULE, ORIGINAL_FIXED_TIMES } = require('../config/constants');
const { toCsv } = require('../utils/csv');

// 1. Exact parity with final_food.cpp BMR formula
assert.strictEqual(calculateBMR(22, 70, 175, 'M'), 1688.75, 'Male BMR mismatch');
assert.strictEqual(calculateBMR(22, 55, 160, 'F'), 1279, 'Female BMR mismatch');

// 2. BMI & categories
assert.strictEqual(calculateBMI(70, 175), 22.86);
assert.strictEqual(getBMICategory(17.5), 'Underweight');
assert.strictEqual(getBMICategory(22.86), 'Normal Weight');
assert.strictEqual(getBMICategory(27.0), 'Overweight');
assert.strictEqual(getBMICategory(31.2), 'Obese');

// 3. TDEE calculation
assert.strictEqual(calculateTDEE(1688.75, 'moderate'), 2618);

// 4. Original 59 food items & 14-slot schedule preservation
assert.strictEqual(ORIGINAL_FOOD_ITEMS.length, 59, 'Must preserve all 59 original C++ food items');
assert.strictEqual(ORIGINAL_SCHEDULE.length, 14, 'Must preserve all 14 original schedule slots');
assert.strictEqual(ORIGINAL_FIXED_TIMES.length, 13, 'Must preserve all 13 fixed tracking slots');

// Spot check exact original calories from final_food.cpp
const findFood = (name) => ORIGINAL_FOOD_ITEMS.find((f) => f.name === name);
assert.strictEqual(findFood('Tea').calories, 30);
assert.strictEqual(findFood('Lunch').calories, 600);
assert.strictEqual(findFood('Eggs').calories, 155);
assert.strictEqual(findFood('Vada Pav').calories, 250);
assert.strictEqual(findFood('Vrn-Bhat').calories, 350);
assert.strictEqual(findFood('Basundi').calories, 340);

// 5. Original 3 consecutive skipped-meal rule
const noWarn = analyzeConsecutiveSkips([
  { status: 'skipped' }, { status: 'skipped' }, { status: 'completed' }, { status: 'skipped' },
], 3);
assert.strictEqual(noWarn.warningTriggered, false);
assert.strictEqual(noWarn.maxStreak, 2);

const warn3 = analyzeConsecutiveSkips([
  { status: 'completed' }, { status: 'skipped' }, { status: 'skipped' }, { status: 'skipped' },
], 3);
assert.strictEqual(warn3.warningTriggered, true);
assert.strictEqual(warn3.warningCount, 1);

const customWarn2 = analyzeConsecutiveSkips([
  { status: 'skipped' }, { status: 'skipped' },
], 2);
assert.strictEqual(customWarn2.warningTriggered, true);

// 6. CSV formula-injection neutralization
const csv = toCsv(['Food', 'Notes'], [['Salad', '=HYPERLINK("bad")']]);
assert.ok(csv.includes("'=HYPERLINK"), 'CSV cell must escape formula prefix');

console.log('✅ All backend calculation & original C++ parity tests passed!');
