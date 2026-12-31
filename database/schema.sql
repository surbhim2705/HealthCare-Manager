-- ============================================================================
-- Daily Food Routine & Healthcare Manager - MySQL Schema
-- Upgraded from final_food.cpp
-- Compatible with MySQL 8.0+ / MariaDB 10.6+
-- ============================================================================

CREATE DATABASE IF NOT EXISTS healthcare_manager
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE healthcare_manager;

-- 1. Users (Authentication)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_email (email)
) ENGINE=InnoDB;

-- 2. User Profiles & Settings
CREATE TABLE IF NOT EXISTS user_profiles (
  user_id INT PRIMARY KEY,
  age INT NOT NULL DEFAULT 22,
  gender ENUM('M', 'F') NOT NULL DEFAULT 'M',
  height_cm DECIMAL(5,2) NOT NULL DEFAULT 170.00,
  weight_kg DECIMAL(5,2) NOT NULL DEFAULT 65.00,
  activity_level ENUM('sedentary', 'light', 'moderate', 'active', 'very_active') NOT NULL DEFAULT 'moderate',
  goal_type ENUM('lose', 'maintain', 'gain') NOT NULL DEFAULT 'maintain',
  daily_calorie_goal INT NOT NULL DEFAULT 2000,
  daily_water_goal_ml INT NOT NULL DEFAULT 2500,
  skip_alert_threshold TINYINT UNSIGNED NOT NULL DEFAULT 3,
  reminders_enabled TINYINT(1) NOT NULL DEFAULT 1,
  email_notifications TINYINT(1) NOT NULL DEFAULT 1,
  skipped_meal_alerts TINYINT(1) NOT NULL DEFAULT 1,
  photo_url MEDIUMTEXT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_profile_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3. Food Items (Preserves all 59 original C++ items + macro nutrition)
CREATE TABLE IF NOT EXISTS food_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  calories INT NOT NULL,
  protein_g DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  carbs_g DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  fat_g DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  category VARCHAR(60) NOT NULL DEFAULT 'General',
  serving_size VARCHAR(60) NOT NULL DEFAULT '1 serving',
  is_original_cpp TINYINT(1) NOT NULL DEFAULT 0,
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_food_name_owner (name, created_by),
  INDEX idx_food_category (category),
  INDEX idx_food_name (name),
  CONSTRAINT fk_food_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 4. Meal Templates (Original 14-slot predefined schedule from final_food.cpp)
CREATE TABLE IF NOT EXISTS meal_templates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  time_label VARCHAR(20) NOT NULL UNIQUE,
  sort_order INT NOT NULL,
  meal_type ENUM('Breakfast', 'Lunch', 'Evening Snacks', 'Dinner') NOT NULL,
  food_item_id INT NOT NULL,
  default_quantity DECIMAL(5,2) NOT NULL DEFAULT 1.00,
  is_system TINYINT(1) NOT NULL DEFAULT 1,
  CONSTRAINT fk_template_food FOREIGN KEY (food_item_id) REFERENCES food_items(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 5. Meal Records (Logged meals per user & date)
CREATE TABLE IF NOT EXISTS meal_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  meal_date DATE NOT NULL,
  meal_type ENUM('Breakfast', 'Lunch', 'Evening Snacks', 'Dinner') NOT NULL,
  slot_time VARCHAR(20) NULL,
  food_item_id INT NULL,
  food_name_snapshot VARCHAR(120) NOT NULL,
  quantity DECIMAL(6,2) NOT NULL DEFAULT 1.00,
  unit_calories DECIMAL(8,2) NOT NULL DEFAULT 0.00,
  total_calories DECIMAL(8,2) NOT NULL DEFAULT 0.00,
  protein_g DECIMAL(7,2) NOT NULL DEFAULT 0.00,
  carbs_g DECIMAL(7,2) NOT NULL DEFAULT 0.00,
  fat_g DECIMAL(7,2) NOT NULL DEFAULT 0.00,
  status ENUM('completed', 'pending', 'skipped') NOT NULL DEFAULT 'completed',
  notes VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_meal_user_date (user_id, meal_date),
  INDEX idx_meal_type (meal_type),
  CONSTRAINT fk_meal_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_meal_food FOREIGN KEY (food_item_id) REFERENCES food_items(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 6. Daily Routines (Tracks each hourly slot + skipped-meal rule)
CREATE TABLE IF NOT EXISTS daily_routines (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  routine_date DATE NOT NULL,
  slot_time VARCHAR(20) NOT NULL,
  sort_order INT NOT NULL,
  meal_type ENUM('Breakfast', 'Lunch', 'Evening Snacks', 'Dinner') NOT NULL,
  planned_food_id INT NULL,
  status ENUM('pending', 'completed', 'skipped') NOT NULL DEFAULT 'pending',
  reminder_enabled TINYINT(1) NOT NULL DEFAULT 1,
  notes VARCHAR(255) NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_date_slot (user_id, routine_date, slot_time),
  INDEX idx_routine_user_date (user_id, routine_date),
  CONSTRAINT fk_routine_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_routine_food FOREIGN KEY (planned_food_id) REFERENCES food_items(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 7. BMI & BMR History
CREATE TABLE IF NOT EXISTS bmi_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  age INT NOT NULL,
  gender ENUM('M', 'F') NOT NULL,
  height_cm DECIMAL(5,2) NOT NULL,
  weight_kg DECIMAL(5,2) NOT NULL,
  activity_level ENUM('sedentary', 'light', 'moderate', 'active', 'very_active') NOT NULL DEFAULT 'moderate',
  bmi DECIMAL(5,2) NOT NULL,
  bmi_category VARCHAR(40) NOT NULL,
  bmr DECIMAL(8,2) NOT NULL,
  tdee DECIMAL(8,2) NOT NULL,
  recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_bmi_user_date (user_id, recorded_at),
  CONSTRAINT fk_bmi_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 8. Calorie Tracking (Daily materialized summary automatically synced on meal changes)
CREATE TABLE IF NOT EXISTS calorie_tracking (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  track_date DATE NOT NULL,
  calorie_goal INT NOT NULL DEFAULT 2000,
  calories_consumed DECIMAL(8,2) NOT NULL DEFAULT 0.00,
  calories_remaining DECIMAL(8,2) NOT NULL DEFAULT 2000.00,
  protein_g DECIMAL(7,2) NOT NULL DEFAULT 0.00,
  carbs_g DECIMAL(7,2) NOT NULL DEFAULT 0.00,
  fat_g DECIMAL(7,2) NOT NULL DEFAULT 0.00,
  meals_completed INT NOT NULL DEFAULT 0,
  meals_skipped INT NOT NULL DEFAULT 0,
  consecutive_skip_warning TINYINT(1) NOT NULL DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_calorie_user_date (user_id, track_date),
  INDEX idx_calorie_date (track_date),
  CONSTRAINT fk_calorie_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 9. Water Intake Tracking
CREATE TABLE IF NOT EXISTS water_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  log_date DATE NOT NULL,
  amount_ml INT NOT NULL DEFAULT 0,
  goal_ml INT NOT NULL DEFAULT 2500,
  glasses_count INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_water_user_date (user_id, log_date),
  CONSTRAINT fk_water_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 10. Health Reports (Generated report snapshots)
CREATE TABLE IF NOT EXISTS health_reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  report_type ENUM('daily', 'weekly', 'monthly') NOT NULL,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  avg_calories DECIMAL(8,2) NOT NULL DEFAULT 0.00,
  total_calories DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  avg_bmi DECIMAL(5,2) NULL,
  meals_completed INT NOT NULL DEFAULT 0,
  meals_skipped INT NOT NULL DEFAULT 0,
  summary_text TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_report_user_period (user_id, period_start, period_end),
  CONSTRAINT fk_report_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
