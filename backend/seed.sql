-- Data demo. Semua nama, nomor, dan harga fiktif.
-- Dipakai oleh "npm run db:setup" dan tombol Reset data demo.
DELETE FROM edi_logs;
DELETE FROM payments;
DELETE FROM release_orders;
DELETE FROM delivery_orders;
DELETE FROM eors;
DELETE FROM container_visits;
DELETE FROM users;
DELETE FROM yard_blocks;
DELETE FROM yards;
DELETE FROM shipping_lines;
DELETE FROM container_types;
DELETE FROM repair_codes;
DELETE FROM services;
DELETE FROM consignees;

-- Password semua akun: demo1234
INSERT INTO users (id, full_name, username, employee_id, position, email, password_hash, role) VALUES
(1, 'Admin Demo', 'admin', 'DEMO001', 'Administrator', 'admin@edepo.test', '$2b$10$U85TNXfgNHvPm5X513mPzef9h2DeDrAcR7biffN.s.U2nR.1JqzMS', 'admin'),
(2, 'Operator Demo', 'operator', 'DEMO002', 'Admin Depo', 'operator@edepo.test', '$2b$10$U85TNXfgNHvPm5X513mPzef9h2DeDrAcR7biffN.s.U2nR.1JqzMS', 'operator'),
(3, 'Surveyor Demo', 'surveyor', 'DEMO003', 'Surveyor', 'surveyor@edepo.test', '$2b$10$U85TNXfgNHvPm5X513mPzef9h2DeDrAcR7biffN.s.U2nR.1JqzMS', 'surveyor');

INSERT INTO yards (id, code, name, city, address, pic, email) VALUES
(1, 'NRT', 'Yard Utara', 'Kota Contoh', 'Jl. Contoh Utara No. 1', 'Petugas Utara', 'utara@edepo.test'),
(2, 'STH', 'Yard Selatan', 'Kota Contoh', 'Jl. Contoh Selatan No. 2', 'Petugas Selatan', 'selatan@edepo.test');

INSERT INTO yard_blocks (yard_id, code, bays, tiers) VALUES (1, 'A', 7, 4), (1, 'B', 7, 4), (2, 'C', 7, 4);

INSERT INTO user_menus (user_id, menu) VALUES
(2, 'storing-order'), (2, 'delivery-order'), (2, 'release-order'), (2, 'yard'), (2, 'block'),
(2, 'payment-in'), (2, 'payment-out'), (2, 'riwayat'), (2, 'report-move-in'), (2, 'report-move-out'), (2, 'report-duration');
INSERT INTO user_yards (user_id, yard_id) VALUES (2, 1), (3, 1), (3, 2);

INSERT INTO shipping_lines (id, code, name, email, free_days, labour_rate) VALUES
(1, 'BLW', 'Bluewave Lines', 'ops@bluewave.test', 7, 60000),
(2, 'KRG', 'Karang Shipping', 'ops@karang.test', 5, 55000),
(3, 'NST', 'Northstar Ocean', 'ops@northstar.test', 10, 65000);

INSERT INTO container_types (iso_code, label, length_ft) VALUES
('22G1', '20ft General Purpose', 20),
('42G1', '40ft General Purpose', 40),
('45G1', '40ft High Cube', 40),
('22R1', '20ft Reefer', 20);

INSERT INTO repair_codes (id, category, code, description) VALUES
(1, 'component', 'PNL', 'Panel dinding'), (2, 'component', 'DOR', 'Pintu'), (3, 'component', 'GSK', 'Gasket pintu'), (4, 'component', 'FLR', 'Lantai'),
(5, 'damage', 'DT', 'Penyok'), (6, 'damage', 'CU', 'Sobek'), (7, 'damage', 'HO', 'Berlubang'), (8, 'damage', 'CO', 'Berkarat'),
(9, 'repair', 'RP', 'Ganti'), (10, 'repair', 'PT', 'Tambal'), (11, 'repair', 'GT', 'Luruskan'), (12, 'repair', 'WD', 'Las');

INSERT INTO services (id, code, name, category, price) VALUES
(1, 'LIFTOFF', 'Lift off', 'handling', 150000),
(2, 'LIFTON', 'Lift on', 'handling', 150000),
(3, 'OVERCH', 'Over chassis', 'handling', 100000),
(4, 'WASH', 'Cuci air', 'cleaning', 75000),
(5, 'CHEM', 'Cuci kimia', 'cleaning', 125000),
(6, 'STORAGE', 'Penumpukan per hari', 'storage', 20000),
(7, 'ADMIN', 'Biaya administrasi', 'admin', 25000);

INSERT INTO consignees (id, name, address, phone, email) VALUES
(1, 'PT Contoh Samudra', 'Jl. Percontohan No. 10', '0800-0000-001', 'samudra@contoh.test'),
(2, 'CV Demo Logistik', 'Jl. Percontohan No. 11', '0800-0000-002', 'demo@contoh.test'),
(3, 'PT Sampel Niaga', 'Jl. Percontohan No. 12', '0800-0000-003', 'sampel@contoh.test');

-- Riwayat 1 tahun: container yang sudah masuk lalu keluar
INSERT INTO container_visits
  (id, container_no, iso_code, yard_id, shipping_line_id, status, arrived_at, departed_at, departure_truck, created_by)
WITH RECURSIVE n AS (SELECT 1 AS i UNION ALL SELECT i + 1 FROM n WHERE i < 260)
SELECT 1000 + i,
  CONCAT(ELT(1 + i % 3, 'BLWU', 'KRGU', 'NSTU'), 5000000 + i),
  ELT(1 + i % 4, '22G1', '42G1', '45G1', '22R1'),
  1 + (i % 4 = 0), 1 + i % 3, 'released',
  NOW() - INTERVAL (25 + (i * 97) % 310 + IF(i % 3 = 0, (i * 7) % 25, 0)) DAY,
  NOW() - INTERVAL (25 + (i * 97) % 310 + IF(i % 3 = 0, (i * 7) % 25, 0) - 3 - i % 20) DAY,
  CONCAT('XX ', 7000 + i, ' ZZ'), 1
FROM n;

-- Stock saat ini: 8 container per blok, 4 bay x 2 tier
INSERT INTO container_visits
  (id, container_no, iso_code, yard_id, shipping_line_id, status, arrived_at, yard_slot, is_damaged, notes, created_by)
WITH RECURSIVE n AS (SELECT 0 AS i UNION ALL SELECT i + 1 FROM n WHERE i < 23)
SELECT 100 + i,
  CONCAT(ELT(1 + i % 3, 'BLWU', 'KRGU', 'NSTU'), 4000000 + i),
  ELT(1 + i % 4, '22G1', '42G1', '45G1', '22R1'),
  IF(i < 16, 1, 2), 1 + i % 3, 'in_yard',
  NOW() - INTERVAL IF(i % 8 < 4, 22 + i * 4, 1 + i % 9) DAY,
  CONCAT(ELT(1 + FLOOR(i / 8), 'A', 'B', 'C'), '-0', 1 + i % 4, '-', 1 + FLOOR(i % 8 / 4)),
  i IN (5, 14, 23), IF(i IN (5, 14, 23), 'Kerusakan ditemukan saat survey', NULL), 1
FROM n;
UPDATE container_visits SET block_reason = 'Menunggu dokumen dari shipping line', blocked_by = 'Admin Demo', blocked_at = NOW() WHERE id = 107;

-- Storing order yang masih berjalan, satu untuk tiap tahap
INSERT INTO container_visits
  (id, container_no, iso_code, yard_id, shipping_line_id, status, eta, checked_in_at, arrival_truck, surveyor, surveyed_at, grade, is_damaged, notes, created_by) VALUES
(1, 'BLWU1000011', '22G1', 1, 1, 'expected',   CURDATE() - INTERVAL 1 DAY, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1),
(2, 'KRGU1000012', '42G1', 1, 2, 'expected',   CURDATE(),                  NULL, NULL, NULL, NULL, NULL, 0, NULL, 1),
(3, 'NSTU1000013', '45G1', 2, 3, 'expected',   CURDATE() + INTERVAL 2 DAY, NULL, NULL, NULL, NULL, NULL, 0, NULL, 1),
(4, 'BLWU1000014', '22G1', 1, 1, 'checked_in', CURDATE(), NOW(), 'XX 1014 AA', NULL, NULL, NULL, 0, NULL, 1),
(5, 'KRGU1000015', '22R1', 1, 2, 'checked_in', CURDATE(), NOW(), 'XX 1015 AA', NULL, NULL, NULL, 0, NULL, 1),
(6, 'NSTU1000016', '42G1', 1, 3, 'on_survey',  CURDATE(), NOW(), 'XX 1016 AA', 'Surveyor Demo', NULL, NULL, 0, NULL, 1),
(7, 'BLWU1000017', '45G1', 1, 1, 'surveyed',   CURDATE(), NOW(), 'XX 1017 AA', 'Surveyor Demo', NOW(), 'A', 0, NULL, 1),
(8, 'KRGU1000018', '22G1', 1, 2, 'surveyed',   CURDATE(), NOW(), 'XX 1018 AA', 'Surveyor Demo', NOW(), 'C', 1, 'Engsel pintu bengkok', 1);

-- Lengkapi kolom yang polanya sama
UPDATE container_visits SET
  service_id = 1, consignee_id = 1 + id % 3, load_status = IF(id % 2 = 0, 'MT', 'LD'),
  bl_number = CONCAT('BL-', LPAD(id, 5, '0')), vessel = ELT(1 + id % 3, 'MV Contoh Satu', 'MV Contoh Dua', 'MV Contoh Tiga'),
  voyage = CONCAT(LPAD(id % 90, 3, '0'), 'N'), port_of_loading = 'Pelabuhan Contoh';
UPDATE container_visits SET
  eta = DATE(arrived_at), checked_in_at = arrived_at, arrival_truck = CONCAT('XX ', 2000 + id, ' AA'),
  surveyor = 'Surveyor Demo', surveyed_at = arrived_at, completed_by = 'Admin Demo',
  grade = IF(is_damaged = 1, 'C', ELT(1 + id % 2, 'A', 'B'))
WHERE arrived_at IS NOT NULL;
UPDATE container_visits SET
  build_month = 1 + id % 12, build_year = 2015 + id % 8, tare_kg = 2200, payload_kg = 28280, max_gross_kg = 30480, driver_name = 'Sopir Contoh'
WHERE surveyed_at IS NOT NULL;
UPDATE container_visits v JOIN yards y ON y.id = v.yard_id
SET v.ref_no = CONCAT('IN-', y.code, '-', DATE_FORMAT(COALESCE(v.arrived_at, NOW()), '%y%m'), '-', LPAD(v.id, 5, '0'));

INSERT INTO damage_items (visit_id, component_id, location, damage_id, repair_id, length_cm, width_cm, man_hours, material_cost)
SELECT id, 1 + id % 3, 'R2', 5 + id % 3, 9 + id % 4, 30, 20, 2, 85000 FROM container_visits WHERE is_damaged = 1;

INSERT INTO eors (ref_no, visit_id, status, labour_rate, approved_by, approved_at)
SELECT CONCAT('EOR-', y.code, '-', DATE_FORMAT(NOW(), '%y%m'), '-', LPAD(v.id, 5, '0')), v.id,
  IF(v.id = 114, 'approved', 'draft'), l.labour_rate, IF(v.id = 114, 'Admin Demo', NULL), IF(v.id = 114, NOW(), NULL)
FROM container_visits v JOIN yards y ON y.id = v.yard_id JOIN shipping_lines l ON l.id = v.shipping_line_id
WHERE v.status = 'in_yard' AND v.is_damaged = 1;

INSERT INTO delivery_orders (id, do_no, yard_id, shipping_line_id, consignee_id, do_date, expired_date, vessel, voyage, destination, created_by) VALUES
(1, 'DO-BLW-001', 1, 1, 1, CURDATE(), CURDATE() + INTERVAL 14 DAY, 'MV Contoh Satu', '010S', 'Pelabuhan Tujuan', 1),
(2, 'DO-KRG-002', 1, 2, 2, CURDATE(), CURDATE() + INTERVAL 10 DAY, 'MV Contoh Dua', '011S', 'Pelabuhan Tujuan', 1),
(3, 'DO-NST-003', 1, 3, 3, CURDATE() - INTERVAL 20 DAY, CURDATE() - INTERVAL 3 DAY, 'MV Contoh Tiga', '012S', 'Pelabuhan Tujuan', 1);
INSERT INTO delivery_order_items (do_id, iso_code, quantity) VALUES
(1, '22G1', 3), (1, '45G1', 2), (1, '42G1', 1), (2, '42G1', 2), (2, '22G1', 2), (3, '22G1', 1);

-- Container di tumpukan atas dipilih supaya bisa langsung keluar
INSERT INTO release_orders (id, ref_no, do_id, iso_code, status, truck_no, driver_name, checked_in_at, visit_id, seal_no, surveyor, surveyed_at, created_by) VALUES
(1, CONCAT('OUT-NRT-', DATE_FORMAT(NOW(), '%y%m'), '-00001'), 1, '22G1', 'waiting',    NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1),
(2, CONCAT('OUT-NRT-', DATE_FORMAT(NOW(), '%y%m'), '-00002'), 1, '22G1', 'checked_in', 'XX 3002 BB', 'Sopir Contoh', NOW(), NULL, NULL, NULL, NULL, 1),
(3, CONCAT('OUT-NRT-', DATE_FORMAT(NOW(), '%y%m'), '-00003'), 1, '45G1', 'surveyed',   'XX 3003 BB', 'Sopir Contoh', NOW(), 106, 'SL-0003', 'Surveyor Demo', NOW(), 1);

-- Tagihan masuk untuk semua container yang pernah jadi stock, tagihan keluar untuk yang sudah keluar
INSERT INTO payments (ref_no, direction, visit_id, subtotal, tax, total, status, method, paid_at, received_by, created_at)
SELECT CONCAT('INV-', y.code, '-', DATE_FORMAT(v.arrived_at, '%y%m'), '-I', LPAD(v.id, 5, '0')), 'IN', v.id, 175000, 19250, 194250,
  IF(v.status = 'released' OR v.id % 4 > 0, 'paid', 'unpaid'), IF(v.status = 'released' OR v.id % 4 > 0, IF(v.id % 2 = 0, 'cash', 'transfer'), NULL),
  IF(v.status = 'released' OR v.id % 4 > 0, v.arrived_at, NULL), IF(v.status = 'released' OR v.id % 4 > 0, 'Admin Demo', NULL), v.arrived_at
FROM container_visits v JOIN yards y ON y.id = v.yard_id WHERE v.arrived_at IS NOT NULL;
INSERT INTO payments (ref_no, direction, visit_id, subtotal, tax, total, status, method, paid_at, received_by, created_at)
SELECT CONCAT('INV-', y.code, '-', DATE_FORMAT(v.departed_at, '%y%m'), '-O', LPAD(v.id, 5, '0')), 'OUT', v.id, 175000, 19250, 194250,
  'paid', IF(v.id % 2 = 0, 'cash', 'transfer'), v.departed_at, 'Admin Demo', v.departed_at
FROM container_visits v JOIN yards y ON y.id = v.yard_id WHERE v.departed_at IS NOT NULL;
INSERT INTO payment_items (payment_id, description, quantity, price)
SELECT id, IF(direction = 'IN', 'Lift off', 'Lift on'), 1, 150000 FROM payments;
INSERT INTO payment_items (payment_id, description, quantity, price)
SELECT id, 'Biaya administrasi', 1, 25000 FROM payments;
