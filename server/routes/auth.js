const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("../db");
const { authenticateToken } = require("../middleware/auth");

const router = express.Router();

// REGISTRACIJA: POST /api/auth/register
router.post("/register", async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password;

    if (!email || !password) {
      return res
        .status(400)
        .json({ error: "El. paštas ir slaptažodis yra privalomi." });
    }

    if (password.length < 6) {
      return res
        .status(400)
        .json({ error: "Slaptažodis turi būti bent 6 simbolių ilgio." });
    }

    const existing = db
      .prepare("SELECT id FROM users WHERE email = ?")
      .get(email);
    if (existing) {
      return res
        .status(409)
        .json({ error: "Vartotojas su tokiu el. paštu jau egzistuoja." });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const result = db
      .prepare(
        "INSERT INTO users (email, password_hash, role) VALUES (?, ?, 'user')",
      )
      .run(email, passwordHash);

    const user = { id: result.lastInsertRowid, email, role: "user" };
    const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: "7d" });

    res.status(201).json({
      message: "Registracija sėkminga!",
      token,
      user,
    });
  } catch (error) {
    console.error("Registracijos klaida:", error);
    res.status(500).json({ error: "Serverio klaida registruojantis." });
  }
});

// PRISIJUNGIMAS: POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password;

    if (!email || !password) {
      return res
        .status(400)
        .json({ error: "Įveskite el. paštą ir slaptažodį." });
    }

    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    if (!user) {
      return res
        .status(401)
        .json({ error: "Neteisingas el. paštas arba slaptažodis." });
    }

    if (user.is_blocked) {
      return res
        .status(403)
        .json({ error: "Jūsų paskyra yra užblokuota administratoriaus." });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return res
        .status(401)
        .json({ error: "Neteisingas el. paštas arba slaptažodis." });
    }

    const payload = { id: user.id, email: user.email, role: user.role };
    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    res.json({
      message: "Prisijungimas sėkmingas!",
      token,
      user: payload,
    });
  } catch (error) {
    console.error("Prisijungimo klaida:", error);
    res.status(500).json({ error: "Serverio klaida prisijungiant." });
  }
});

// ATSIJUNGIMAS: POST /api/auth/logout
router.post("/logout", (req, res) => {
  res.json({ message: "Sėkmingai atsijungta." });
});

// DABARTINIO VARTOTOJO DUOMENYS: GET /api/auth/me
router.get("/me", authenticateToken, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
