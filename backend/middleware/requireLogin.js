import jwt from "jsonwebtoken";
import loadUser from "../loadUser.js";

function readSession(req) {
  try {
    return jwt.verify(req.cookies.session, process.env.JWT_SECRET);
  } catch {
    return null;
  }
}

export default async function requireLogin(req, res, next) {
  const session = readSession(req);
  req.user = session && (await loadUser(session.id));
  if (!req.user)
    return res.status(401).json({ message: "Silakan masuk dulu." });
  next();
}
