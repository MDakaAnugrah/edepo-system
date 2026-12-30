import { Router } from "express";
import { billGateIn } from "../billing.js";
import pool, { inTransaction } from "../db.js";
import saveEdi from "../edi.js";
import fail from "../fail.js";
import { checkYard } from "../middleware/access.js";
import nextRefNo from "../refNo.js";
import {
  checkDuplicate,
  checkSlot,
  clean,
  findVisit,
  listVisits,
  readContainerNo,
  readText,
  readTruck,
} from "../visitRules.js";

const router = Router();

const OPEN = ["expected", "checked_in", "on_survey", "surveyed"]; // belum jadi stock
const MAX_IMPORT = 200;

function checkAdmin(req) {
  if (req.user.role !== "admin") throw fail(403, "Hanya admin yang bisa melakukan ini.");
}

function readForm(body) {
  const form = {
    container_no: readContainerNo(body),
    yard_id: body?.yard_id,
    shipping_line_id: body?.shipping_line_id,
    iso_code: body?.iso_code,
    service_id: body?.service_id,
  };
  if (Object.values(form).some((value) => !value)) {
    throw fail(400, "Depot, shipping line, nomor container, tipe, dan service wajib diisi.");
  }
  const eta = body.eta || null;
  if (eta && !/^\d{4}-\d{2}-\d{2}$/.test(eta)) throw fail(400, "Tanggal ETA harus berformat YYYY-MM-DD.");
  const loadStatus = clean(body.load_status) || null;
  if (loadStatus && !["MT", "LD"].includes(loadStatus)) throw fail(400, "MT/LD harus diisi MT atau LD.");

  return {
    ...form,
    eta,
    load_status: loadStatus,
    consignee_id: body.consignee_id || null,
    bl_number: readText(clean(body.bl_number), 50),
    vessel: readText(body.vessel, 100),
    voyage: readText(body.voyage, 50),
    port_of_loading: readText(body.port_of_loading, 100),
    remark: readText(body.remark, 255),
  };
}

async function insertOrder(connection, form, userId) {
  const refNo = await nextRefNo(connection, "container_visits", "IN", form.yard_id);
  await connection.query("INSERT INTO container_visits SET ?", { ...form, ref_no: refNo, created_by: userId });
  return refNo;
}

router.get("/", async (req, res) => {
  const { status, yard_id, shipping_line_id, search, page, all } = req.query;
  const where = [status ? "v.status = ?" : "v.status IN (?)"];
  const params = [status || OPEN];

  if (yard_id) {
    where.push("v.yard_id = ?");
    params.push(yard_id);
  }
  if (shipping_line_id) {
    where.push("v.shipping_line_id = ?");
    params.push(shipping_line_id);
  }
  if (search) {
    where.push("(v.container_no LIKE ? OR v.bl_number LIKE ? OR v.ref_no LIKE ?)");
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  // Yang menunggu persetujuan admin tampil paling atas
  const order = "v.status = 'surveyed' DESC, v.id DESC";
  res.json(await listVisits({ user: req.user, where, params, order, page, all }));
});

router.post("/", async (req, res) => {
  const form = readForm(req.body);
  checkYard(req.user, form.yard_id);
  await checkDuplicate(form.container_no);
  const refNo = await insertOrder(pool, form, req.user.id);
  res.status(201).json({ message: `Storing order ${refNo} dibuat.` });
});

// Impor Excel: satu baris salah = semua dibatalkan
router.post("/import", async (req, res) => {
  const rows = req.body?.rows;
  if (!Array.isArray(rows) || !rows.length) throw fail(400, "File Excel tidak berisi data.");
  if (rows.length > MAX_IMPORT) throw fail(400, `Maksimal ${MAX_IMPORT} baris sekali impor.`);

  const [yards] = await pool.query("SELECT id, code FROM yards");
  const [lines] = await pool.query("SELECT id, code FROM shipping_lines");
  const [services] = await pool.query("SELECT id, code FROM services");
  const [types] = await pool.query("SELECT iso_code FROM container_types");
  const [consignees] = await pool.query("SELECT id, name FROM consignees");
  const findId = (list, key, value, label) => {
    const item = list.find((entry) => clean(entry[key]) === clean(value));
    if (!item) throw fail(400, `${label} "${value ?? ""}" tidak ada di Master.`);
    return item.id ?? item[key];
  };

  const forms = [];
  const errors = [];
  for (const [index, row] of rows.entries()) {
    try {
      const form = readForm({
        ...row,
        yard_id: findId(yards, "code", row.depot, "Depot"),
        shipping_line_id: findId(lines, "code", row.shipping_line, "Shipping line"),
        iso_code: findId(types, "iso_code", row.iso_code, "ISO code"),
        service_id: findId(services, "code", row.service, "Service"),
        consignee_id: row.consignee ? findId(consignees, "name", row.consignee, "Consignee") : null,
      });
      checkYard(req.user, form.yard_id);
      if (forms.some((item) => item.container_no === form.container_no)) {
        throw fail(400, `${form.container_no} muncul dua kali di file ini.`);
      }
      await checkDuplicate(form.container_no);
      forms.push(form);
    } catch (err) {
      if (!err.status) throw err;
      errors.push(`Baris ${index + 2}: ${err.message}`);
    }
  }
  if (errors.length) throw fail(400, errors.join("\n"));

  await inTransaction(async (connection) => {
    for (const form of forms) await insertOrder(connection, form, req.user.id);
  });
  res.status(201).json({ message: `${forms.length} storing order berhasil diimpor.` });
});

router.put("/:id", async (req, res) => {
  const visit = await findVisit(req, OPEN);
  const form = readForm(req.body);
  checkYard(req.user, form.yard_id);
  await checkDuplicate(form.container_no, visit.id);
  await pool.query("UPDATE container_visits SET ? WHERE id = ?", [form, visit.id]);
  res.json({ message: `${visit.ref_no} diperbarui.` });
});

router.delete("/:id", async (req, res) => {
  checkAdmin(req);
  const visit = await findVisit(req, OPEN);
  await pool.query("DELETE FROM container_visits WHERE id = ?", [visit.id]);
  res.json({ message: `${visit.ref_no} dihapus.` });
});

router.post("/:id/check-in", async (req, res) => {
  const visit = await findVisit(req, ["expected"]);
  const truck = readTruck(req.body);
  await pool.query(
    "UPDATE container_visits SET status = 'checked_in', checked_in_at = NOW(), arrival_truck = ? WHERE id = ?",
    [truck, visit.id]
  );
  res.json({ message: `${visit.container_no} sudah check in.` });
});

// Kembali ke Waiting For Check In
router.post("/:id/cancel-check-in", async (req, res) => {
  const visit = await findVisit(req, ["checked_in", "on_survey", "surveyed"]);
  await pool.query(
    `UPDATE container_visits
     SET status = 'expected', checked_in_at = NULL, arrival_truck = NULL, surveyor = NULL,
       surveyed_at = NULL, grade = NULL, is_damaged = 0, notes = NULL
     WHERE id = ?`,
    [visit.id]
  );
  await pool.query("DELETE FROM damage_items WHERE visit_id = ?", [visit.id]);
  res.json({ message: `${visit.container_no} kembali ke Waiting For Check In.` });
});

// Completed IN: hanya admin, dan hanya setelah survey selesai.
// Container menjadi stock, tagihan dan EDI dibuat, dan EOR dibuat kalau rusak.
router.post("/:id/complete", async (req, res) => {
  checkAdmin(req);
  const visit = await findVisit(req, ["surveyed"]);
  await checkSlot(visit, req.body?.yard_slot);
  await inTransaction(async (connection) => {
    await connection.query(
      "UPDATE container_visits SET status = 'in_yard', arrived_at = NOW(), yard_slot = ?, completed_by = ? WHERE id = ?",
      [req.body.yard_slot, req.user.name, visit.id]
    );
    if (visit.is_damaged) {
      const refNo = await nextRefNo(connection, "eors", "EOR", visit.yard_id);
      await connection.query(
        "INSERT INTO eors (ref_no, visit_id, labour_rate) SELECT ?, ?, labour_rate FROM shipping_lines WHERE id = ?",
        [refNo, visit.id, visit.shipping_line_id]
      );
    }
    await billGateIn(connection, visit);
    await saveEdi(connection, "IN", visit);
  });
  res.json({ message: `${visit.container_no} Completed In, masuk stock di slot ${req.body.yard_slot}.` });
});

export default router;
