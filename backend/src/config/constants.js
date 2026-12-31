/**
 * Original data & constants preserved verbatim from final_food.cpp
 */

const ORIGINAL_FOOD_ITEMS = [
  { name: 'Milk', calories: 150, protein_g: 8.0, carbs_g: 12.0, fat_g: 8.0, category: 'Dairy & Beverages', serving_size: '1 glass (250ml)' },
  { name: 'Fruits', calories: 120, protein_g: 1.5, carbs_g: 29.0, fat_g: 0.5, category: 'Fruits & Salads', serving_size: '1 medium bowl' },
  { name: 'Tea', calories: 30, protein_g: 0.5, carbs_g: 5.0, fat_g: 0.5, category: 'Dairy & Beverages', serving_size: '1 cup' },
  { name: 'Lunch', calories: 600, protein_g: 22.0, carbs_g: 80.0, fat_g: 18.0, category: 'Main Meals', serving_size: '1 full thali/plate' },
  { name: 'Eggs', calories: 155, protein_g: 13.0, carbs_g: 1.1, fat_g: 11.0, category: 'Protein & Mains', serving_size: '2 boiled eggs' },
  { name: 'Bread', calories: 80, protein_g: 3.0, carbs_g: 15.0, fat_g: 1.0, category: 'Breakfast & Grains', serving_size: '1 slice' },
  { name: 'Rice', calories: 200, protein_g: 4.0, carbs_g: 44.0, fat_g: 0.5, category: 'Main Meals', serving_size: '1 cup cooked' },
  { name: 'Chicken', calories: 250, protein_g: 28.0, carbs_g: 0.0, fat_g: 14.0, category: 'Protein & Mains', serving_size: '150g cooked' },
  { name: 'Fish', calories: 180, protein_g: 26.0, carbs_g: 0.0, fat_g: 8.0, category: 'Protein & Mains', serving_size: '140g fillet' },
  { name: 'Vegetables', calories: 90, protein_g: 3.5, carbs_g: 16.0, fat_g: 1.5, category: 'Fruits & Salads', serving_size: '1 cup mixed' },
  { name: 'Soup', calories: 150, protein_g: 5.0, carbs_g: 22.0, fat_g: 4.0, category: 'Main Meals', serving_size: '1 bowl' },
  { name: 'Pasta', calories: 350, protein_g: 12.0, carbs_g: 62.0, fat_g: 6.0, category: 'Fast Food & Western', serving_size: '1.5 cups cooked' },
  { name: 'Salad', calories: 110, protein_g: 3.0, carbs_g: 14.0, fat_g: 4.5, category: 'Fruits & Salads', serving_size: '1 large bowl' },
  { name: 'Yogurt', calories: 100, protein_g: 6.0, carbs_g: 12.0, fat_g: 3.0, category: 'Dairy & Beverages', serving_size: '1 cup' },
  { name: 'Nuts', calories: 170, protein_g: 5.0, carbs_g: 6.0, fat_g: 15.0, category: 'Healthy Snacks', serving_size: '30g handful' },
  { name: 'Juice', calories: 130, protein_g: 1.0, carbs_g: 31.0, fat_g: 0.3, category: 'Dairy & Beverages', serving_size: '1 glass (250ml)' },
  { name: 'Oatmeal', calories: 200, protein_g: 7.0, carbs_g: 34.0, fat_g: 4.0, category: 'Breakfast & Grains', serving_size: '1 bowl cooked' },
  { name: 'Cheese', calories: 120, protein_g: 7.5, carbs_g: 1.0, fat_g: 9.5, category: 'Dairy & Beverages', serving_size: '30g slice' },
  { name: 'Muffin', calories: 290, protein_g: 4.5, carbs_g: 42.0, fat_g: 12.0, category: 'Sweets & Desserts', serving_size: '1 medium' },
  { name: 'Cereal', calories: 220, protein_g: 5.0, carbs_g: 44.0, fat_g: 2.5, category: 'Breakfast & Grains', serving_size: '1 bowl' },
  { name: 'Smoothie', calories: 180, protein_g: 6.0, carbs_g: 32.0, fat_g: 3.0, category: 'Dairy & Beverages', serving_size: '1 tall glass' },
  { name: 'Pizza', calories: 300, protein_g: 12.0, carbs_g: 36.0, fat_g: 12.0, category: 'Fast Food & Western', serving_size: '1 large slice' },
  { name: 'Burger', calories: 450, protein_g: 22.0, carbs_g: 42.0, fat_g: 21.0, category: 'Fast Food & Western', serving_size: '1 regular burger' },
  { name: 'Ice Cream', calories: 250, protein_g: 4.0, carbs_g: 30.0, fat_g: 13.0, category: 'Sweets & Desserts', serving_size: '2 scoops' },
  { name: 'Chocolate', calories: 210, protein_g: 3.0, carbs_g: 24.0, fat_g: 12.0, category: 'Sweets & Desserts', serving_size: '40g bar' },
  { name: 'Coffee', calories: 50, protein_g: 1.5, carbs_g: 7.0, fat_g: 1.5, category: 'Dairy & Beverages', serving_size: '1 cup' },
  { name: 'Sandwich', calories: 320, protein_g: 12.0, carbs_g: 40.0, fat_g: 12.0, category: 'Fast Food & Western', serving_size: '1 sandwich' },
  { name: 'Steak', calories: 400, protein_g: 38.0, carbs_g: 0.0, fat_g: 26.0, category: 'Protein & Mains', serving_size: '180g grilled' },
  { name: 'Potatoes', calories: 150, protein_g: 3.5, carbs_g: 33.0, fat_g: 0.5, category: 'Main Meals', serving_size: '1 cup boiled/baked' },
  { name: 'Tacos', calories: 350, protein_g: 16.0, carbs_g: 38.0, fat_g: 15.0, category: 'Fast Food & Western', serving_size: '2 tacos' },
  { name: 'Chapati', calories: 180, protein_g: 6.0, carbs_g: 34.0, fat_g: 2.5, category: 'Indian Meals', serving_size: '2 medium rotis' },
  { name: 'Dosa', calories: 200, protein_g: 5.0, carbs_g: 36.0, fat_g: 4.0, category: 'Indian Meals', serving_size: '1 plain dosa' },
  { name: 'Vada Pav', calories: 250, protein_g: 6.0, carbs_g: 38.0, fat_g: 9.0, category: 'Indian Snacks', serving_size: '1 piece' },
  { name: 'Idli Sambar', calories: 220, protein_g: 8.0, carbs_g: 40.0, fat_g: 3.0, category: 'Indian Meals', serving_size: '2 idlis + sambar' },
  { name: 'Upma', calories: 190, protein_g: 5.0, carbs_g: 32.0, fat_g: 5.0, category: 'Indian Breakfast', serving_size: '1 bowl' },
  { name: 'Uttappa', calories: 230, protein_g: 6.5, carbs_g: 39.0, fat_g: 5.0, category: 'Indian Meals', serving_size: '1 medium' },
  { name: 'Kurkure', calories: 210, protein_g: 2.5, carbs_g: 25.0, fat_g: 11.0, category: 'Indian Snacks', serving_size: '1 small pack' },
  { name: 'Samosa', calories: 180, protein_g: 4.0, carbs_g: 22.0, fat_g: 8.5, category: 'Indian Snacks', serving_size: '1 piece' },
  { name: 'Shira', calories: 200, protein_g: 3.5, carbs_g: 32.0, fat_g: 6.5, category: 'Indian Breakfast', serving_size: '1 small bowl' },
  { name: 'Pohe', calories: 190, protein_g: 4.5, carbs_g: 34.0, fat_g: 4.5, category: 'Indian Breakfast', serving_size: '1 plate' },
  { name: 'Pani Puri', calories: 220, protein_g: 4.5, carbs_g: 39.0, fat_g: 5.0, category: 'Indian Snacks', serving_size: '1 plate (6 pcs)' },
  { name: 'Dabeli', calories: 230, protein_g: 5.0, carbs_g: 36.0, fat_g: 7.5, category: 'Indian Snacks', serving_size: '1 piece' },
  { name: 'Bhel', calories: 200, protein_g: 5.0, carbs_g: 35.0, fat_g: 4.5, category: 'Indian Snacks', serving_size: '1 plate' },
  { name: 'Chat', calories: 190, protein_g: 4.5, carbs_g: 31.0, fat_g: 5.5, category: 'Indian Snacks', serving_size: '1 plate' },
  { name: 'Ragada', calories: 210, protein_g: 8.0, carbs_g: 33.0, fat_g: 5.0, category: 'Indian Snacks', serving_size: '1 bowl' },
  { name: 'Maggie', calories: 220, protein_g: 5.0, carbs_g: 31.0, fat_g: 8.5, category: 'Fast Food & Western', serving_size: '1 bowl' },
  { name: 'Biscuits', calories: 180, protein_g: 2.5, carbs_g: 28.0, fat_g: 6.5, category: 'Healthy Snacks', serving_size: '4 biscuits' },
  { name: 'Lassi', calories: 180, protein_g: 6.0, carbs_g: 28.0, fat_g: 5.0, category: 'Dairy & Beverages', serving_size: '1 tall glass' },
  { name: 'Pepsi', calories: 150, protein_g: 0.0, carbs_g: 39.0, fat_g: 0.0, category: 'Dairy & Beverages', serving_size: '1 can (355ml)' },
  { name: 'Coldrinks', calories: 160, protein_g: 0.0, carbs_g: 41.0, fat_g: 0.0, category: 'Dairy & Beverages', serving_size: '1 glass (330ml)' },
  { name: 'Frooti', calories: 170, protein_g: 0.5, carbs_g: 42.0, fat_g: 0.0, category: 'Dairy & Beverages', serving_size: '1 pack (250ml)' },
  { name: 'Toast', calories: 120, protein_g: 3.5, carbs_g: 20.0, fat_g: 2.5, category: 'Breakfast & Grains', serving_size: '2 slices' },
  { name: 'Khari', calories: 140, protein_g: 2.5, carbs_g: 16.0, fat_g: 7.5, category: 'Indian Snacks', serving_size: '2 pieces' },
  { name: 'Dry Fruits', calories: 250, protein_g: 6.5, carbs_g: 22.0, fat_g: 16.0, category: 'Healthy Snacks', serving_size: '40g mix' },
  { name: 'Gulab Jamun', calories: 300, protein_g: 4.5, carbs_g: 46.0, fat_g: 11.0, category: 'Sweets & Desserts', serving_size: '2 pieces' },
  { name: 'Barfi', calories: 280, protein_g: 5.0, carbs_g: 38.0, fat_g: 12.0, category: 'Sweets & Desserts', serving_size: '2 pieces' },
  { name: 'Vrn-Bhat', calories: 350, protein_g: 11.0, carbs_g: 58.0, fat_g: 8.0, category: 'Indian Meals', serving_size: '1 bowl varan-bhat' },
  { name: 'Shrikhand', calories: 320, protein_g: 8.0, carbs_g: 42.0, fat_g: 13.0, category: 'Sweets & Desserts', serving_size: '1 bowl' },
  { name: 'Basundi', calories: 340, protein_g: 9.0, carbs_g: 40.0, fat_g: 16.0, category: 'Sweets & Desserts', serving_size: '1 bowl' },
];

// Exact 14-slot predefined schedule from final_food.cpp
const ORIGINAL_SCHEDULE = [
  { time_label: '8 AM', sort_order: 1, meal_type: 'Breakfast', food_name: 'Tea' },
  { time_label: '8:30 AM', sort_order: 2, meal_type: 'Breakfast', food_name: 'Upma' },
  { time_label: '9 AM', sort_order: 3, meal_type: 'Breakfast', food_name: 'Eggs' },
  { time_label: '10 AM', sort_order: 4, meal_type: 'Breakfast', food_name: 'Shira' },
  { time_label: '11 AM', sort_order: 5, meal_type: 'Lunch', food_name: 'Kurkure' },
  { time_label: '12 PM', sort_order: 6, meal_type: 'Lunch', food_name: 'Lunch' },
  { time_label: '1 PM', sort_order: 7, meal_type: 'Lunch', food_name: 'Chapati' },
  { time_label: '2 PM', sort_order: 8, meal_type: 'Lunch', food_name: 'Bhel' },
  { time_label: '3 PM', sort_order: 9, meal_type: 'Evening Snacks', food_name: 'Juice' },
  { time_label: '4 PM', sort_order: 10, meal_type: 'Evening Snacks', food_name: 'Milk' },
  { time_label: '5 PM', sort_order: 11, meal_type: 'Evening Snacks', food_name: 'Chicken' },
  { time_label: '6 PM', sort_order: 12, meal_type: 'Evening Snacks', food_name: 'Salad' },
  { time_label: '7 PM', sort_order: 13, meal_type: 'Dinner', food_name: 'Steak' },
  { time_label: '8 PM', sort_order: 14, meal_type: 'Dinner', food_name: 'Vada Pav' },
];

// Original 13 fixed tracking times from final_food.cpp
const ORIGINAL_FIXED_TIMES = [
  '8 AM', '9 AM', '10 AM', '11 AM', '12 PM',
  '1 PM', '2 PM', '3 PM', '4 PM', '5 PM', '6 PM', '7 PM', '8 PM',
];

const MEAL_TYPES = ['Breakfast', 'Lunch', 'Evening Snacks', 'Dinner'];

const ACTIVITY_MULTIPLIERS = {
  sedentary: { factor: 1.2, label: 'Sedentary (little or no exercise)' },
  light: { factor: 1.375, label: 'Lightly Active (1–3 days/week)' },
  moderate: { factor: 1.55, label: 'Moderately Active (3–5 days/week)' },
  active: { factor: 1.725, label: 'Very Active (6–7 days/week)' },
  very_active: { factor: 1.9, label: 'Extra Active (intense training/physical job)' },
};

// First 5 recovery foods from final_food.cpp handleThreeNulls()
const ORIGINAL_RECOVERY_FOOD_NAMES = ['Milk', 'Fruits', 'Tea', 'Lunch', 'Eggs'];

const FOOD_CATEGORIES = [
  'All',
  'Breakfast & Grains',
  'Indian Breakfast',
  'Indian Meals',
  'Indian Snacks',
  'Main Meals',
  'Protein & Mains',
  'Fruits & Salads',
  'Dairy & Beverages',
  'Healthy Snacks',
  'Fast Food & Western',
  'Sweets & Desserts',
  'General',
];

module.exports = {
  ORIGINAL_FOOD_ITEMS,
  ORIGINAL_SCHEDULE,
  ORIGINAL_FIXED_TIMES,
  MEAL_TYPES,
  ACTIVITY_MULTIPLIERS,
  ORIGINAL_RECOVERY_FOOD_NAMES,
  FOOD_CATEGORIES,
};
