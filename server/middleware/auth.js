const jwt = require("jsonwebtoken");
const db = require("../db");

// 1. Privalomas prisijungimas (tikrina ir ar vartotojas neužblokuotas)
function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Reikalingas prisijungimas." });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, payload) => {
    if (err) {
      return res
        .status(403)
        .json({ error: "Netinkamas arba pasibaigęs prisijungimo žetonas." });
    }

    const user = db
      .prepare("SELECT id, email, role, is_blocked FROM users WHERE id = ?")
      .get(payload.id);

    if (!user) {
      return res.status(401).json({ error: "Vartotojas nerastas." });
    }

    if (user.is_blocked) {
      return res
        .status(403)
        .json({ error: "Jūsų paskyra yra užblokuota administratoriaus." });
    }

    req.user = { id: user.id, email: user.email, role: user.role };
    next();
  });
}

// 2. Neprivalomas prisijungimas (viešiems maršrutams, kad žinotume patikusius skelbimus)
function optionalAuth(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    req.user = null;
    return next();
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, payload) => {
    if (err) {
      req.user = null;
      return next();
    }

    const user = db
      .prepare("SELECT id, email, role, is_blocked FROM users WHERE id = ?")
      .get(payload.id);

    req.user =
      user && !user.is_blocked
        ? { id: user.id, email: user.email, role: user.role }
        : null;

    next();
  });
}

// 3. Tik administratoriaus teisės
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return res
      .status(403)
      .json({ error: "Ši funkcija leidžiama tik administratoriui." });
  }
  next();
}

module.exports = { authenticateToken, optionalAuth, requireAdmin };
