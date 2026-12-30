import fail from "../fail.js";

export function checkMenu(user, ...menus) {
  if (user.role === "admin") return;
  if (!menus.some((menu) => user.menus.includes(menu)))
    throw fail(403, "Anda tidak punya akses ke menu ini.");
}

export function checkYard(user, yardId) {
  if (!user.yard_ids.includes(Number(yardId)))
    throw fail(403, "Anda tidak punya akses ke depot ini.");
}

// Pakai setelah requireLogin. Cukup punya salah satu menu.
export const allowMenu =
  (...menus) =>
  (req, res, next) => {
    checkMenu(req.user, ...menus);
    next();
  };

export function adminOnly(req, res, next) {
  if (req.user.role !== "admin")
    throw fail(403, "Hanya admin yang bisa membuka menu ini.");
  next();
}
