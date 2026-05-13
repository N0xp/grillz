-- =============================================
-- Grillz Burger Restaurant — Database Schema
-- =============================================

CREATE DATABASE IF NOT EXISTS grillz;
USE grillz;

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  phone VARCHAR(20) DEFAULT NULL,
  address TEXT DEFAULT NULL,
  is_admin BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Categories table
CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE
);

-- Menu items table
CREATE TABLE IF NOT EXISTS menu_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  name VARCHAR(150) NOT NULL,
  description TEXT NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  image_url VARCHAR(255) DEFAULT NULL,
  is_available BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE,
  INDEX idx_menu_available (is_available),
  INDEX idx_menu_category (category_id),
  INDEX idx_menu_created (created_at)
);

-- Orders table
CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT DEFAULT NULL,
  total_price DECIMAL(10,2) NOT NULL,
  address TEXT NOT NULL,
  phone VARCHAR(20) NOT NULL,
  status ENUM('pending','preparing','ready','delivered','cancelled') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Order items table
CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  menu_item_id INT DEFAULT NULL,
  item_name VARCHAR(150) NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  price DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE SET NULL
);

-- Cart items table
CREATE TABLE IF NOT EXISTS cart_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  menu_item_id INT NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  UNIQUE KEY unique_user_item (user_id, menu_item_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE CASCADE
);

-- =============================================
-- Seed Data
-- =============================================

-- Categories
INSERT IGNORE INTO categories (name) VALUES
  ('Burgers'),
  ('Chicken'),
  ('Sides'),
  ('Drinks'),
  ('Desserts'),
  ('Combo Meals');

-- Admin & sample customers (Admin password: "admin", Customers: "password123")
INSERT IGNORE INTO users (name, email, password, phone, is_admin) VALUES
  ('Admin', 'admin@grillz.ae', '$2b$10$/Sv/mJ/Pj0pxydeEKqBcm.18uwJ1Cj.BO6uu80JP89NbVgpGLi46G', '0000000000', TRUE),
  ('Ahmed Ali', 'ahmed@example.ae', '$2b$10$LkZsvOxAE/T8QkussKHXZ.cmCcUmFxk.yzIQ2FF1aL8lxJAlhHAOq', '0501234567', FALSE),
  ('Sara Mohammed', 'sara@example.ae', '$2b$10$LkZsvOxAE/T8QkussKHXZ.cmCcUmFxk.yzIQ2FF1aL8lxJAlhHAOq', '0507654321', FALSE);

-- Sample menu items
INSERT INTO menu_items (category_id, name, description, price, image_url)
SELECT c.id, 'Classic Smash Burger', 'Two smashed beef patties, American cheese, pickles, onions, and our secret Grillz sauce on a toasted brioche bun.', 32.00, 'https://placehold.co/400x300/c1121f/ffffff?text=Classic+Smash'
FROM categories c WHERE c.name = 'Burgers'
  AND NOT EXISTS (SELECT 1 FROM menu_items m WHERE m.name = 'Classic Smash Burger');

INSERT INTO menu_items (category_id, name, description, price, image_url)
SELECT c.id, 'BBQ Bacon Burger', 'Juicy beef patty topped with crispy bacon, cheddar cheese, smoky BBQ sauce, caramelized onions, and fresh lettuce.', 38.00, 'https://placehold.co/400x300/9d0208/ffffff?text=BBQ+Bacon'
FROM categories c WHERE c.name = 'Burgers'
  AND NOT EXISTS (SELECT 1 FROM menu_items m WHERE m.name = 'BBQ Bacon Burger');

INSERT INTO menu_items (category_id, name, description, price, image_url)
SELECT c.id, 'Mushroom Swiss Burger', 'Premium beef patty loaded with sautéed mushrooms, Swiss cheese, garlic aioli, and fresh arugula on a sesame bun.', 36.00, 'https://placehold.co/400x300/c1121f/ffffff?text=Mushroom+Swiss'
FROM categories c WHERE c.name = 'Burgers'
  AND NOT EXISTS (SELECT 1 FROM menu_items m WHERE m.name = 'Mushroom Swiss Burger');

INSERT INTO menu_items (category_id, name, description, price, image_url)
SELECT c.id, 'Spicy Jalapeño Burger', 'Fire-grilled beef patty with pepper jack cheese, fresh jalapeños, chipotle mayo, and crunchy fried onions.', 34.00, 'https://placehold.co/400x300/f77f00/ffffff?text=Spicy+Jalapeno'
FROM categories c WHERE c.name = 'Burgers'
  AND NOT EXISTS (SELECT 1 FROM menu_items m WHERE m.name = 'Spicy Jalapeño Burger');

INSERT INTO menu_items (category_id, name, description, price, image_url)
SELECT c.id, 'Crispy Chicken Burger', 'Hand-battered crispy chicken fillet, coleslaw, pickles, and honey mustard on a toasted potato bun.', 30.00, 'https://placehold.co/400x300/fcbf49/1a1a1a?text=Crispy+Chicken'
FROM categories c WHERE c.name = 'Chicken'
  AND NOT EXISTS (SELECT 1 FROM menu_items m WHERE m.name = 'Crispy Chicken Burger');

INSERT INTO menu_items (category_id, name, description, price, image_url)
SELECT c.id, 'Nashville Hot Chicken', 'Signature hot-spiced crispy chicken, white bread, pickle chips, and cooling ranch slaw. Burn so good.', 33.00, 'https://placehold.co/400x300/f77f00/ffffff?text=Nashville+Hot'
FROM categories c WHERE c.name = 'Chicken'
  AND NOT EXISTS (SELECT 1 FROM menu_items m WHERE m.name = 'Nashville Hot Chicken');

INSERT INTO menu_items (category_id, name, description, price, image_url)
SELECT c.id, 'Loaded Fries', 'Golden crispy fries smothered in melted cheese sauce, bacon bits, jalapeños, and sour cream.', 18.00, 'https://placehold.co/400x300/fcbf49/1a1a1a?text=Loaded+Fries'
FROM categories c WHERE c.name = 'Sides'
  AND NOT EXISTS (SELECT 1 FROM menu_items m WHERE m.name = 'Loaded Fries');

INSERT INTO menu_items (category_id, name, description, price, image_url)
SELECT c.id, 'Onion Rings', 'Hand-breaded thick-cut onion rings, fried golden crispy, served with dipping sauce.', 14.00, 'https://placehold.co/400x300/fcbf49/1a1a1a?text=Onion+Rings'
FROM categories c WHERE c.name = 'Sides'
  AND NOT EXISTS (SELECT 1 FROM menu_items m WHERE m.name = 'Onion Rings');

INSERT INTO menu_items (category_id, name, description, price, image_url)
SELECT c.id, 'Classic Milkshake', 'Thick and creamy hand-spun milkshake. Choose from Vanilla, Chocolate, or Strawberry.', 20.00, 'https://placehold.co/400x300/06d6a0/ffffff?text=Milkshake'
FROM categories c WHERE c.name = 'Drinks'
  AND NOT EXISTS (SELECT 1 FROM menu_items m WHERE m.name = 'Classic Milkshake');

INSERT INTO menu_items (category_id, name, description, price, image_url)
SELECT c.id, 'Grillz Combo Meal', 'Classic Smash Burger + Loaded Fries + Classic Milkshake. The full Grillz experience at a great value.', 55.00, 'https://placehold.co/400x300/9d0208/ffffff?text=Combo+Meal'
FROM categories c WHERE c.name = 'Combo Meals'
  AND NOT EXISTS (SELECT 1 FROM menu_items m WHERE m.name = 'Grillz Combo Meal');
