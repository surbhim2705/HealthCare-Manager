-- ============================================================================
-- Daily Food Routine & Healthcare Manager - Seed Data
-- Preserves EXACTLY all 59 food items & calorie values from final_food.cpp
-- and the original 14-slot predefined meal schedule.
-- Note: Macro values (protein/carbs/fat) are nutrition estimates added for the
-- upgraded web dashboard while original calorie values remain exact.
-- ============================================================================

USE healthcare_manager;

INSERT IGNORE INTO food_items
  (name, calories, protein_g, carbs_g, fat_g, category, serving_size, is_original_cpp, created_by)
VALUES
  ('Milk', 150, 8.0, 12.0, 8.0, 'Dairy & Beverages', '1 glass (250ml)', 1, NULL),
  ('Fruits', 120, 1.5, 29.0, 0.5, 'Fruits & Salads', '1 medium bowl', 1, NULL),
  ('Tea', 30, 0.5, 5.0, 0.5, 'Dairy & Beverages', '1 cup', 1, NULL),
  ('Lunch', 600, 22.0, 80.0, 18.0, 'Main Meals', '1 full thali/plate', 1, NULL),
  ('Eggs', 155, 13.0, 1.1, 11.0, 'Protein & Mains', '2 boiled eggs', 1, NULL),
  ('Bread', 80, 3.0, 15.0, 1.0, 'Breakfast & Grains', '1 slice', 1, NULL),
  ('Rice', 200, 4.0, 44.0, 0.5, 'Main Meals', '1 cup cooked', 1, NULL),
  ('Chicken', 250, 28.0, 0.0, 14.0, 'Protein & Mains', '150g cooked', 1, NULL),
  ('Fish', 180, 26.0, 0.0, 8.0, 'Protein & Mains', '140g fillet', 1, NULL),
  ('Vegetables', 90, 3.5, 16.0, 1.5, 'Fruits & Salads', '1 cup mixed', 1, NULL),
  ('Soup', 150, 5.0, 22.0, 4.0, 'Main Meals', '1 bowl', 1, NULL),
  ('Pasta', 350, 12.0, 62.0, 6.0, 'Fast Food & Western', '1.5 cups cooked', 1, NULL),
  ('Salad', 110, 3.0, 14.0, 4.5, 'Fruits & Salads', '1 large bowl', 1, NULL),
  ('Yogurt', 100, 6.0, 12.0, 3.0, 'Dairy & Beverages', '1 cup', 1, NULL),
  ('Nuts', 170, 5.0, 6.0, 15.0, 'Healthy Snacks', '30g handful', 1, NULL),
  ('Juice', 130, 1.0, 31.0, 0.3, 'Dairy & Beverages', '1 glass (250ml)', 1, NULL),
  ('Oatmeal', 200, 7.0, 34.0, 4.0, 'Breakfast & Grains', '1 bowl cooked', 1, NULL),
  ('Cheese', 120, 7.5, 1.0, 9.5, 'Dairy & Beverages', '30g slice', 1, NULL),
  ('Muffin', 290, 4.5, 42.0, 12.0, 'Sweets & Desserts', '1 medium', 1, NULL),
  ('Cereal', 220, 5.0, 44.0, 2.5, 'Breakfast & Grains', '1 bowl', 1, NULL),
  ('Smoothie', 180, 6.0, 32.0, 3.0, 'Dairy & Beverages', '1 tall glass', 1, NULL),
  ('Pizza', 300, 12.0, 36.0, 12.0, 'Fast Food & Western', '1 large slice', 1, NULL),
  ('Burger', 450, 22.0, 42.0, 21.0, 'Fast Food & Western', '1 regular burger', 1, NULL),
  ('Ice Cream', 250, 4.0, 30.0, 13.0, 'Sweets & Desserts', '2 scoops', 1, NULL),
  ('Chocolate', 210, 3.0, 24.0, 12.0, 'Sweets & Desserts', '40g bar', 1, NULL),
  ('Coffee', 50, 1.5, 7.0, 1.5, 'Dairy & Beverages', '1 cup', 1, NULL),
  ('Sandwich', 320, 12.0, 40.0, 12.0, 'Fast Food & Western', '1 sandwich', 1, NULL),
  ('Steak', 400, 38.0, 0.0, 26.0, 'Protein & Mains', '180g grilled', 1, NULL),
  ('Potatoes', 150, 3.5, 33.0, 0.5, 'Main Meals', '1 cup boiled/baked', 1, NULL),
  ('Tacos', 350, 16.0, 38.0, 15.0, 'Fast Food & Western', '2 tacos', 1, NULL),
  ('Chapati', 180, 6.0, 34.0, 2.5, 'Indian Meals', '2 medium rotis', 1, NULL),
  ('Dosa', 200, 5.0, 36.0, 4.0, 'Indian Meals', '1 plain dosa', 1, NULL),
  ('Vada Pav', 250, 6.0, 38.0, 9.0, 'Indian Snacks', '1 piece', 1, NULL),
  ('Idli Sambar', 220, 8.0, 40.0, 3.0, 'Indian Meals', '2 idlis + sambar', 1, NULL),
  ('Upma', 190, 5.0, 32.0, 5.0, 'Indian Breakfast', '1 bowl', 1, NULL),
  ('Uttappa', 230, 6.5, 39.0, 5.0, 'Indian Meals', '1 medium', 1, NULL),
  ('Kurkure', 210, 2.5, 25.0, 11.0, 'Indian Snacks', '1 small pack', 1, NULL),
  ('Samosa', 180, 4.0, 22.0, 8.5, 'Indian Snacks', '1 piece', 1, NULL),
  ('Shira', 200, 3.5, 32.0, 6.5, 'Indian Breakfast', '1 small bowl', 1, NULL),
  ('Pohe', 190, 4.5, 34.0, 4.5, 'Indian Breakfast', '1 plate', 1, NULL),
  ('Pani Puri', 220, 4.5, 39.0, 5.0, 'Indian Snacks', '1 plate (6 pcs)', 1, NULL),
  ('Dabeli', 230, 5.0, 36.0, 7.5, 'Indian Snacks', '1 piece', 1, NULL),
  ('Bhel', 200, 5.0, 35.0, 4.5, 'Indian Snacks', '1 plate', 1, NULL),
  ('Chat', 190, 4.5, 31.0, 5.5, 'Indian Snacks', '1 plate', 1, NULL),
  ('Ragada', 210, 8.0, 33.0, 5.0, 'Indian Snacks', '1 bowl', 1, NULL),
  ('Maggie', 220, 5.0, 31.0, 8.5, 'Fast Food & Western', '1 bowl', 1, NULL),
  ('Biscuits', 180, 2.5, 28.0, 6.5, 'Healthy Snacks', '4 biscuits', 1, NULL),
  ('Lassi', 180, 6.0, 28.0, 5.0, 'Dairy & Beverages', '1 tall glass', 1, NULL),
  ('Pepsi', 150, 0.0, 39.0, 0.0, 'Dairy & Beverages', '1 can (355ml)', 1, NULL),
  ('Coldrinks', 160, 0.0, 41.0, 0.0, 'Dairy & Beverages', '1 glass (330ml)', 1, NULL),
  ('Frooti', 170, 0.5, 42.0, 0.0, 'Dairy & Beverages', '1 pack (250ml)', 1, NULL),
  ('Toast', 120, 3.5, 20.0, 2.5, 'Breakfast & Grains', '2 slices', 1, NULL),
  ('Khari', 140, 2.5, 16.0, 7.5, 'Indian Snacks', '2 pieces', 1, NULL),
  ('Dry Fruits', 250, 6.5, 22.0, 16.0, 'Healthy Snacks', '40g mix', 1, NULL),
  ('Gulab Jamun', 300, 4.5, 46.0, 11.0, 'Sweets & Desserts', '2 pieces', 1, NULL),
  ('Barfi', 280, 5.0, 38.0, 12.0, 'Sweets & Desserts', '2 pieces', 1, NULL),
  ('Vrn-Bhat', 350, 11.0, 58.0, 8.0, 'Indian Meals', '1 bowl varan-bhat', 1, NULL),
  ('Shrikhand', 320, 8.0, 42.0, 13.0, 'Sweets & Desserts', '1 bowl', 1, NULL),
  ('Basundi', 340, 9.0, 40.0, 16.0, 'Sweets & Desserts', '1 bowl', 1, NULL);

-- Original 14-slot schedule from final_food.cpp
INSERT IGNORE INTO meal_templates (time_label, sort_order, meal_type, food_item_id, default_quantity, is_system)
SELECT t.time_label, t.sort_order, t.meal_type, f.id, 1.00, 1
FROM (
  SELECT '8 AM' AS time_label, 1 AS sort_order, 'Breakfast' AS meal_type, 'Tea' AS food_name
  UNION ALL SELECT '8:30 AM', 2, 'Breakfast', 'Upma'
  UNION ALL SELECT '9 AM', 3, 'Breakfast', 'Eggs'
  UNION ALL SELECT '10 AM', 4, 'Breakfast', 'Shira'
  UNION ALL SELECT '11 AM', 5, 'Lunch', 'Kurkure'
  UNION ALL SELECT '12 PM', 6, 'Lunch', 'Lunch'
  UNION ALL SELECT '1 PM', 7, 'Lunch', 'Chapati'
  UNION ALL SELECT '2 PM', 8, 'Lunch', 'Bhel'
  UNION ALL SELECT '3 PM', 9, 'Evening Snacks', 'Juice'
  UNION ALL SELECT '4 PM', 10, 'Evening Snacks', 'Milk'
  UNION ALL SELECT '5 PM', 11, 'Evening Snacks', 'Chicken'
  UNION ALL SELECT '6 PM', 12, 'Evening Snacks', 'Salad'
  UNION ALL SELECT '7 PM', 13, 'Dinner', 'Steak'
  UNION ALL SELECT '8 PM', 14, 'Dinner', 'Vada Pav'
) t
JOIN food_items f ON f.name = t.food_name AND f.created_by IS NULL;
