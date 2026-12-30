import pool from "./db.js";

// Dibaca dari database di setiap request, jadi perubahan akses langsung berlaku
export default async function loadUser(id) {
  const [rows] = await pool.query(
    `SELECT u.id, u.username, u.full_name AS name, u.role,
       (SELECT GROUP_CONCAT(m.menu) FROM user_menus m WHERE m.user_id = u.id) AS menus,
       IF(u.role = 'admin',
         (SELECT GROUP_CONCAT(y.id) FROM yards y),
         (SELECT GROUP_CONCAT(a.yard_id) FROM user_yards a WHERE a.user_id = u.id)
       ) AS yard_ids
     FROM users u WHERE u.id = ? AND u.is_active = 1`,
    [id],
  );
  const user = rows[0];
  if (!user) return null;

  return {
    ...user,
    // Surveyor hanya survey. Selain itu selalu dapat dashboard.
    menus:
      user.role === "surveyor"
        ? ["survey"]
        : ["dashboard", ...(user.menus?.split(",") ?? [])],
    // 0 supaya "IN (...)" tetap valid saat user belum punya depot
    yard_ids: [0, ...(user.yard_ids?.split(",").map(Number) ?? [])],
  };
}
