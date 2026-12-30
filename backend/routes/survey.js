import { Router } from "express";
import pool from "../db.js";
import fail from "../fail.js";
import {
  checkDuplicate,
  clean,
  findVisit,
  listVisits,
  readContainerNo,
  readText,
  readTruck,
} from "../visitRules.js";

const router = Router();

const findSurvey = async (req) => {
  const { rows } = await listVisits({
    user: req.user,
    where: ["v.id = ?"],
    params: [req.params.id],
    order: "v.id",
  });
  if (!rows[0]) throw fail(404, "Container tidak ditemukan.");
  return rows[0];
};

// Kosong atau 0 disimpan sebagai NULL
function readNumber(value, label) {
  const number = Number(value || 0);
  if (!Number.isInteger(number) || number < 0 || number > 1000000)
    throw fail(400, `${label} harus angka bulat.`);
  return number || null;
}

function readForm(body) {
  const form = {
    container_no: readContainerNo(body),
    shipping_line_id: body.shipping_line_id,
    iso_code: body.iso_code,
    grade: clean(body.grade),
    load_status: clean(body.load_status),
    build_month: readNumber(body.build_month, "Build month"),
    build_year: readNumber(body.build_year, "Build year"),
    payload_kg: readNumber(body.payload_kg, "Payload"),
    tare_kg: readNumber(body.tare_kg, "Tare"),
    max_gross_kg: readNumber(body.max_gross_kg, "Max gross"),
    arrival_truck: readTruck({ truck: body.arrival_truck }),
    chassis_no: readText(clean(body.chassis_no), 20),
    driver_name: readText(body.driver_name, 100),
    cleaning_id: body.cleaning_id || null,
    is_damaged: body.condition === "DM",
    notes: readText(body.notes, 255),
  };
  if (!form.shipping_line_id || !form.iso_code)
    throw fail(400, "Shipping line dan size/type wajib diisi.");
  if (!["A", "B", "C"].includes(form.grade))
    throw fail(400, "Pilih grade container.");
  if (!["MT", "LD"].includes(form.load_status))
    throw fail(400, "Pilih MT atau LD.");
  if (!["AV", "DM"].includes(body.condition))
    throw fail(400, "Pilih kondisi container.");
  if (form.build_month > 12) throw fail(400, "Build month tidak valid.");
  if (
    form.build_year &&
    (form.build_year < 1970 || form.build_year > new Date().getFullYear())
  ) {
    throw fail(400, "Build year tidak valid.");
  }
  return form;
}

function readDamageItems(body) {
  if (body.condition !== "DM") return [];
  const items = Array.isArray(body.items) ? body.items : [];
  if (!items.length)
    throw fail(400, "Kondisi DM harus punya minimal satu damage item.");
  return items.map((item, index) => {
    const row = {
      component_id: item.component_id,
      location: clean(item.location).slice(0, 10),
      damage_id: item.damage_id,
      repair_id: item.repair_id,
      length_cm: readNumber(item.length_cm, "Panjang"),
      width_cm: readNumber(item.width_cm, "Lebar"),
      quantity: readNumber(item.quantity, "Qty") ?? 1,
    };
    if (
      !row.component_id ||
      !row.location ||
      !row.damage_id ||
      !row.repair_id
    ) {
      throw fail(400, `Damage item ${index + 1} belum lengkap.`);
    }
    return row;
  });
}

router.get("/options", async (req, res) => {
  const [lines] = await pool.query(
    "SELECT id, name FROM shipping_lines ORDER BY name",
  );
  const [types] = await pool.query(
    "SELECT iso_code, label FROM container_types ORDER BY iso_code",
  );
  const [cleanings] = await pool.query(
    "SELECT id, name FROM services WHERE category = 'cleaning' ORDER BY name",
  );
  const [codes] = await pool.query(
    "SELECT id, category, code, description FROM repair_codes ORDER BY code",
  );
  res.json({ lines, types, cleanings, codes });
});

// Survey yang sedang dan sudah dikerjakan
router.get("/", async (req, res) => {
  const { search, page } = req.query;
  const where = ["v.status IN ('on_survey', 'surveyed', 'in_yard')"];
  const params = [];
  if (search) {
    where.push("v.container_no LIKE ?");
    params.push(`%${search}%`);
  }
  const order = "v.status = 'on_survey' DESC, v.surveyed_at DESC, v.id DESC";
  res.json(await listVisits({ user: req.user, where, params, order, page }));
});

// Storing order yang sudah check in dan menunggu survey
router.get("/waiting", async (req, res) => {
  const search = `%${req.query.search ?? ""}%`;
  res.json(
    await listVisits({
      user: req.user,
      where: [
        "v.status = 'checked_in'",
        "(v.container_no LIKE ? OR v.ref_no LIKE ?)",
      ],
      params: [search, search],
      order: "v.checked_in_at",
    }),
  );
});

router.get("/:id", async (req, res) => {
  const visit = await findSurvey(req);
  const [items] = await pool.query(
    `SELECT i.*, c.description AS component, d.description AS damage, r.description AS repair
     FROM damage_items i
     JOIN repair_codes c ON c.id = i.component_id
     JOIN repair_codes d ON d.id = i.damage_id
     JOIN repair_codes r ON r.id = i.repair_id
     WHERE i.visit_id = ? ORDER BY i.id`,
    [visit.id],
  );
  res.json({ visit, items });
});

router.post("/:id/start", async (req, res) => {
  const visit = await findVisit(req, ["checked_in"]);
  await pool.query(
    "UPDATE container_visits SET status = 'on_survey', surveyor = ? WHERE id = ?",
    [req.user.name, visit.id],
  );
  res.json({ message: `Survey ${visit.container_no} dimulai.` });
});

router.post("/:id/finish", async (req, res) => {
  const visit = await findVisit(req, ["on_survey"]);
  const form = readForm(req.body ?? {});
  const items = readDamageItems(req.body);
  await checkDuplicate(form.container_no, visit.id);

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.query(
      "UPDATE container_visits SET ?, status = 'surveyed', surveyed_at = NOW(), surveyor = ? WHERE id = ?",
      [form, req.user.name, visit.id],
    );
    for (const item of items) {
      await connection.query("INSERT INTO damage_items SET ?", {
        ...item,
        visit_id: visit.id,
      });
    }
    await connection.commit();
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
  res.json({ message: `Survey ${form.container_no} selesai.` });
});

export default router;
