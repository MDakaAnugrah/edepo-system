DROP DATABASE IF EXISTS edepot_db;
CREATE DATABASE edepot_db CHARACTER SET utf8mb4;
USE edepot_db;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  role ENUM('admin', 'operator') NOT NULL DEFAULT 'operator',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE yards (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(10) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  city VARCHAR(100) NOT NULL
);

CREATE TABLE shipping_lines (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(10) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL
);

CREATE TABLE container_types (
  iso_code CHAR(4) PRIMARY KEY,
  label VARCHAR(50) NOT NULL,
  length_ft TINYINT NOT NULL
);

-- Satu baris = satu kunjungan container, dari dijadwalkan sampai keluar yard
CREATE TABLE container_visits (
  id INT AUTO_INCREMENT PRIMARY KEY,
  container_no CHAR(11) NOT NULL,
  iso_code CHAR(4) NOT NULL,
  yard_id INT NOT NULL,
  shipping_line_id INT NOT NULL,
  bl_number VARCHAR(50),
  status ENUM('expected', 'in_yard', 'released') NOT NULL DEFAULT 'expected',
  eta DATE,
  yard_slot VARCHAR(20),
  arrived_at DATETIME,
  arrival_truck VARCHAR(20),
  departed_at DATETIME,
  departure_truck VARCHAR(20),
  notes VARCHAR(255),
  created_by INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_yard_status (yard_id, status),
  INDEX idx_container_no (container_no),
  FOREIGN KEY (iso_code) REFERENCES container_types (iso_code),
  FOREIGN KEY (yard_id) REFERENCES yards (id),
  FOREIGN KEY (shipping_line_id) REFERENCES shipping_lines (id),
  FOREIGN KEY (created_by) REFERENCES users (id)
);

-- Password kedua akun: demo1234
INSERT INTO users (id, full_name, email, password_hash, role) VALUES
(1, 'Admin Demo', 'admin@edepo.test', '$2b$10$U85TNXfgNHvPm5X513mPzef9h2DeDrAcR7biffN.s.U2nR.1JqzMS', 'admin'),
(2, 'Operator Demo', 'operator@edepo.test', '$2b$10$U85TNXfgNHvPm5X513mPzef9h2DeDrAcR7biffN.s.U2nR.1JqzMS', 'operator');

INSERT INTO yards (id, code, name, city) VALUES
(1, 'NRT', 'Yard Utara', 'Kota Contoh'),
(2, 'STH', 'Yard Selatan', 'Kota Contoh');

INSERT INTO shipping_lines (id, code, name) VALUES
(1, 'BLW', 'Bluewave Lines'),
(2, 'KRG', 'Karang Shipping'),
(3, 'NST', 'Northstar Ocean');

INSERT INTO container_types (iso_code, label, length_ft) VALUES
('22G1', '20ft General Purpose', 20),
('42G1', '40ft General Purpose', 40),
('45G1', '40ft High Cube', 40),
('22R1', '20ft Reefer', 20);

INSERT INTO container_visits
  (container_no, iso_code, yard_id, shipping_line_id, bl_number, status, eta, yard_slot, arrived_at, arrival_truck, departed_at, departure_truck, created_by) VALUES
('BLWU1000011', '22G1', 1, 1, 'BL-0001', 'in_yard',  CURDATE() - INTERVAL 5 DAY, 'A-01-1', NOW() - INTERVAL 5 DAY, 'XX 1001 AA', NULL, NULL, 1),
('BLWU1000027', '42G1', 1, 1, 'BL-0001', 'in_yard',  CURDATE() - INTERVAL 5 DAY, 'A-02-1', NOW() - INTERVAL 4 DAY, 'XX 1002 AA', NULL, NULL, 1),
('KRGU2000013', '45G1', 1, 2, 'BL-0002', 'in_yard',  CURDATE() - INTERVAL 2 DAY, 'B-01-1', NOW() - INTERVAL 2 DAY, 'XX 1003 AA', NULL, NULL, 2),
('KRGU2000029', '22R1', 2, 2, 'BL-0003', 'in_yard',  CURDATE() - INTERVAL 1 DAY, 'C-01-1', NOW() - INTERVAL 1 DAY, 'XX 1004 AA', NULL, NULL, 2),
('NSTU3000015', '22G1', 1, 3, 'BL-0004', 'expected', CURDATE() + INTERVAL 1 DAY, NULL, NULL, NULL, NULL, NULL, 1),
('NSTU3000020', '42G1', 2, 3, 'BL-0004', 'expected', CURDATE() + INTERVAL 2 DAY, NULL, NULL, NULL, NULL, NULL, 1),
('BLWU1000032', '22G1', 1, 1, 'BL-0005', 'released', CURDATE() - INTERVAL 9 DAY, NULL, NOW() - INTERVAL 9 DAY, 'XX 1005 AA', NOW() - INTERVAL 1 DAY, 'XX 1006 AA', 2),
('KRGU2000034', '45G1', 2, 2, 'BL-0006', 'released', CURDATE() - INTERVAL 7 DAY, NULL, NOW() - INTERVAL 7 DAY, 'XX 1007 AA', NOW(), 'XX 1008 AA', 2);