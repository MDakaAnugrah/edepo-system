import { Router } from "express";
import pool from "../db.js";
import { checkYard } from "../middleware/access.js";

const router = Router();

// Isi dropdown di form
router.get("/options", async (req, res) => {
  const [yards] = await pool.query(
    "SELECT id, code, name FROM yards WHERE id IN (?) ORDER BY id",
    [req.user.yard_ids],
  );
  const [lines] = await pool.query(
    "SELECT id, name FROM shipping_lines ORDER BY name",
  );
  const [types] = await pool.query(
    "SELECT iso_code, label, length_ft FROM container_types ORDER BY label",
  );
  const [services] = await pool.query(
    "SELECT id, name FROM services WHERE category = 'handling' ORDER BY name",
  );
  const [consignees] = await pool.query(
    "SELECT id, name FROM consignees ORDER BY name",
  );
  res.json({ yards, lines, types, services, consignees });
});

// Denah satu yard beserta isinya
router.get("/:id", async (req, res) => {
  checkYard(req.user, req.params.id);
  const [blocks] = await pool.query(
    "SELECT id, code, bays, tiers FROM yard_blocks WHERE yard_id = ? ORDER BY code",
    [req.params.id],
  );
  const [containers] = await pool.query(
    `SELECT v.*, l.name AS line_name, t.label AS type_label
     FROM container_visits v
     JOIN shipping_lines l ON l.id = v.shipping_line_id
     JOIN container_types t ON t.iso_code = v.iso_code
     WHERE v.yard_id = ? AND v.status = 'in_yard'`,
    [req.params.id],
  );
  res.json({ blocks, containers });
});

export default router;
