-- Struktur lengkap. Dijalankan lewat: npm run db:setup (di folder backend)
DROP DATABASE IF EXISTS edepot_db;
CREATE DATABASE edepot_db CHARACTER SET utf8mb4;
USE edepot_db;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  username VARCHAR(50) NOT NULL UNIQUE,
  employee_id VARCHAR(30),
  position VARCHAR(100),
  email VARCHAR(150) UNIQUE,
  phone VARCHAR(30),
  password_hash VARCHAR(100) NOT NULL,
  role ENUM('admin', 'operator', 'surveyor') NOT NULL DEFAULT 'operator',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE yards (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(10) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  city VARCHAR(100) NOT NULL,
  address VARCHAR(255),
  pic VARCHAR(100),
  email VARCHAR(150)
);

-- Slot ditulis BLOK-BAY-TIER, contoh A-02-1 = blok A, bay 2, tumpukan paling bawah
CREATE TABLE yard_blocks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  yard_id INT NOT NULL,
  code VARCHAR(5) NOT NULL,
  bays INT NOT NULL,
  tiers INT NOT NULL,
  UNIQUE KEY uq_yard_block (yard_id, code),
  FOREIGN KEY (yard_id) REFERENCES yards (id)
);

CREATE TABLE user_menus (
  user_id INT NOT NULL,
  menu VARCHAR(30) NOT NULL,
  PRIMARY KEY (user_id, menu),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE user_yards (
  user_id INT NOT NULL,
  yard_id INT NOT NULL,
  PRIMARY KEY (user_id, yard_id),
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  FOREIGN KEY (yard_id) REFERENCES yards (id) ON DELETE CASCADE
);

CREATE TABLE shipping_lines (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(10) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150),
  free_days INT NOT NULL DEFAULT 0,
  labour_rate DECIMAL(12, 2) NOT NULL DEFAULT 0
);

CREATE TABLE container_types (
  iso_code CHAR(4) PRIMARY KEY,
  label VARCHAR(50) NOT NULL,
  length_ft TINYINT NOT NULL
);

CREATE TABLE repair_codes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category ENUM('component', 'damage', 'repair') NOT NULL,
  code VARCHAR(5) NOT NULL,
  description VARCHAR(100) NOT NULL,
  UNIQUE KEY uq_repair_code (category, code)
);

CREATE TABLE services (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(10) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  category ENUM('handling', 'cleaning', 'storage', 'admin') NOT NULL,
  price DECIMAL(12, 2) NOT NULL DEFAULT 0
);

CREATE TABLE consignees (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL UNIQUE,
  address VARCHAR(255),
  phone VARCHAR(30),
  email VARCHAR(150)
);

-- Satu baris = satu kunjungan container
-- Alur: expected > checked_in > on_survey > surveyed > in_yard (stock) > released
CREATE TABLE container_visits (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ref_no VARCHAR(30) UNIQUE,
  container_no CHAR(11) NOT NULL,
  iso_code CHAR(4) NOT NULL,
  yard_id INT NOT NULL,
  shipping_line_id INT NOT NULL,
  service_id INT,
  consignee_id INT,
  status ENUM('expected', 'checked_in', 'on_survey', 'surveyed', 'in_yard', 'released') NOT NULL DEFAULT 'expected',
  bl_number VARCHAR(50),
  vessel VARCHAR(100),
  voyage VARCHAR(50),
  load_status ENUM('MT', 'LD'),
  port_of_loading VARCHAR(100),
  remark VARCHAR(255),
  eta DATE,
  checked_in_at DATETIME,
  arrival_truck VARCHAR(20),
  chassis_no VARCHAR(20),
  driver_name VARCHAR(100),
  surveyor VARCHAR(100),
  surveyed_at DATETIME,
  grade CHAR(1),
  is_damaged TINYINT(1) NOT NULL DEFAULT 0,
  notes VARCHAR(255),
  build_month INT,
  build_year INT,
  payload_kg INT,
  tare_kg INT,
  max_gross_kg INT,
  cleaning_id INT,
  arrived_at DATETIME,
  completed_by VARCHAR(100),
  yard_slot VARCHAR(20),
  block_reason VARCHAR(255),
  blocked_by VARCHAR(100),
  blocked_at DATETIME,
  departed_at DATETIME,
  departure_truck VARCHAR(20),
  created_by INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_yard_slot (yard_id, yard_slot),
  INDEX idx_yard_status (yard_id, status),
  INDEX idx_container_no (container_no),
  FOREIGN KEY (iso_code) REFERENCES container_types (iso_code),
  FOREIGN KEY (yard_id) REFERENCES yards (id),
  FOREIGN KEY (shipping_line_id) REFERENCES shipping_lines (id),
  FOREIGN KEY (service_id) REFERENCES services (id),
  FOREIGN KEY (consignee_id) REFERENCES consignees (id),
  FOREIGN KEY (cleaning_id) REFERENCES services (id),
  FOREIGN KEY (created_by) REFERENCES users (id)
);

CREATE TABLE damage_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  visit_id INT NOT NULL,
  component_id INT NOT NULL,
  location VARCHAR(10) NOT NULL,
  damage_id INT NOT NULL,
  repair_id INT NOT NULL,
  length_cm INT,
  width_cm INT,
  quantity INT NOT NULL DEFAULT 1,
  man_hours DECIMAL(6, 2) NOT NULL DEFAULT 1,
  material_cost DECIMAL(12, 2) NOT NULL DEFAULT 0,
  FOREIGN KEY (visit_id) REFERENCES container_visits (id) ON DELETE CASCADE,
  FOREIGN KEY (component_id) REFERENCES repair_codes (id),
  FOREIGN KEY (damage_id) REFERENCES repair_codes (id),
  FOREIGN KEY (repair_id) REFERENCES repair_codes (id)
);

-- Estimate of Repair, dibuat otomatis saat container rusak menjadi stock
CREATE TABLE eors (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ref_no VARCHAR(30) NOT NULL UNIQUE,
  visit_id INT NOT NULL UNIQUE,
  status ENUM('draft', 'approved', 'completed') NOT NULL DEFAULT 'draft',
  labour_rate DECIMAL(12, 2) NOT NULL,
  approved_by VARCHAR(100),
  approved_at DATETIME,
  completed_at DATETIME,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (visit_id) REFERENCES container_visits (id)
);

CREATE TABLE delivery_orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  do_no VARCHAR(50) NOT NULL UNIQUE,
  yard_id INT NOT NULL,
  shipping_line_id INT NOT NULL,
  consignee_id INT NOT NULL,
  do_date DATE NOT NULL,
  expired_date DATE NOT NULL,
  vessel VARCHAR(100),
  voyage VARCHAR(50),
  destination VARCHAR(100),
  remark VARCHAR(255),
  created_by INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (yard_id) REFERENCES yards (id),
  FOREIGN KEY (shipping_line_id) REFERENCES shipping_lines (id),
  FOREIGN KEY (consignee_id) REFERENCES consignees (id),
  FOREIGN KEY (created_by) REFERENCES users (id)
);

CREATE TABLE delivery_order_items (
  do_id INT NOT NULL,
  iso_code CHAR(4) NOT NULL,
  quantity INT NOT NULL,
  PRIMARY KEY (do_id, iso_code),
  FOREIGN KEY (do_id) REFERENCES delivery_orders (id) ON DELETE CASCADE,
  FOREIGN KEY (iso_code) REFERENCES container_types (iso_code)
);

-- Satu baris = satu truk mengambil satu container
-- Alur: waiting > checked_in > on_survey > surveyed > completed
CREATE TABLE release_orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ref_no VARCHAR(30) NOT NULL UNIQUE,
  do_id INT NOT NULL,
  iso_code CHAR(4) NOT NULL,
  status ENUM('waiting', 'checked_in', 'on_survey', 'surveyed', 'completed') NOT NULL DEFAULT 'waiting',
  truck_no VARCHAR(20),
  driver_name VARCHAR(100),
  checked_in_at DATETIME,
  visit_id INT UNIQUE,
  seal_no VARCHAR(30),
  notes VARCHAR(255),
  surveyor VARCHAR(100),
  surveyed_at DATETIME,
  completed_by VARCHAR(100),
  completed_at DATETIME,
  created_by INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (do_id) REFERENCES delivery_orders (id),
  FOREIGN KEY (iso_code) REFERENCES container_types (iso_code),
  FOREIGN KEY (visit_id) REFERENCES container_visits (id),
  FOREIGN KEY (created_by) REFERENCES users (id)
);

-- Tagihan dibuat otomatis saat Completed In dan Completed Out
CREATE TABLE payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ref_no VARCHAR(30) NOT NULL UNIQUE,
  direction ENUM('IN', 'OUT') NOT NULL,
  visit_id INT NOT NULL,
  subtotal DECIMAL(14, 2) NOT NULL,
  tax DECIMAL(14, 2) NOT NULL,
  total DECIMAL(14, 2) NOT NULL,
  status ENUM('unpaid', 'paid') NOT NULL DEFAULT 'unpaid',
  method ENUM('cash', 'transfer'),
  paid_at DATETIME,
  received_by VARCHAR(100),
  created_at DATETIME NOT NULL,
  UNIQUE KEY uq_payment_visit (visit_id, direction),
  FOREIGN KEY (visit_id) REFERENCES container_visits (id)
);

CREATE TABLE payment_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  payment_id INT NOT NULL,
  description VARCHAR(150) NOT NULL,
  quantity INT NOT NULL,
  price DECIMAL(12, 2) NOT NULL,
  FOREIGN KEY (payment_id) REFERENCES payments (id) ON DELETE CASCADE
);

CREATE TABLE edi_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  direction ENUM('IN', 'OUT') NOT NULL,
  visit_id INT NOT NULL,
  file_name VARCHAR(100) NOT NULL,
  content TEXT NOT NULL,
  created_at DATETIME NOT NULL,
  FOREIGN KEY (visit_id) REFERENCES container_visits (id)
);
