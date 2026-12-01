const express = require("express");
const db = require("../db");
const { authenticateToken, requireAdmin } = require("../middleware/auth");

const router = express.Router();

// Visi žemiau esantys maršrutai prieinami tik prisijungusiam administratoriui
router.use(authenticateToken, requireAdmin);

// === 1. KATEGORIJŲ VALDYMAS ===

// Gauti visas kategorijas su skelbimų skaičiumi: GET /api/admin/categories
router.get("/categories", (req, res) => {
  try {
    const categories = db
      .prepare(
        `
      SELECT categories.*, COUNT(listings.id) AS listings_count
      FROM categories
      LEFT JOIN listings ON listings.category_id = categories.id
      GROUP BY categories.id
      ORDER BY categories.name ASC
    `,
      )
      .all();

    res.json(categories);
  } catch (error) {
    console.error("Klaida gaunant kategorijas:", error);
    res.status(500).json({ error: "Nepavyko gauti kategorijų." });
  }
});

// Sukurti naują kategoriją: POST /api/admin/categories
router.post("/categories", (req, res) => {
  try {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";

    if (name.length < 2) {
      return res
        .status(400)
        .json({ error: "Kategorijos pavadinimas turi būti bent 2 simbolių." });
    }

    const existing = db
      .prepare("SELECT id FROM categories WHERE LOWER(name) = LOWER(?)")
      .get(name);

    if (existing) {
      return res
        .status(409)
        .json({ error: "Tokia kategorija jau egzistuoja." });
    }

    const result = db
      .prepare("INSERT INTO categories (name) VALUES (?)")
      .run(name);
    const created = db
      .prepare("SELECT * FROM categories WHERE id = ?")
      .get(result.lastInsertRowid);

    res.status(201).json(created);
  } catch (error) {
    console.error("Klaida kuriant kategoriją:", error);
    res.status(500).json({ error: "Nepavyko sukurti kategorijos." });
  }
});

// Ištrinti kategoriją (jei joje nėra skelbimų): DELETE /api/admin/categories/:id
router.delete("/categories/:id", (req, res) => {
  try {
    const existing = db
      .prepare("SELECT id FROM categories WHERE id = ?")
      .get(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: "Kategorija nerasta." });
    }

    db.prepare("DELETE FROM categories WHERE id = ?").run(req.params.id);
    res.json({ message: "Kategorija ištrinta." });
  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_FOREIGNKEY") {
      return res
        .status(400)
        .json({
          error: "Negalima ištrinti kategorijos, kurioje yra skelbimų.",
        });
    }
    console.error("Klaida trinant kategoriją:", error);
    res.status(500).json({ error: "Nepavyko ištrinti kategorijos." });
  }
});

// === 2. VARTOTOJŲ BLOKAVIMAS ===

// Gauti visus vartotojus: GET /api/admin/users
router.get("/users", (req, res) => {
  try {
    const users = db
      .prepare(
        `
      SELECT id, email, role, is_blocked, created_at
      FROM users
      ORDER BY created_at DESC, id DESC
    `,
      )
      .all();

    res.json(users);
  } catch (error) {
    console.error("Klaida gaunant vartotojus:", error);
    res.status(500).json({ error: "Nepavyko gauti vartotojų sąrašo." });
  }
});

// Užblokuoti arba atblokuoti vartotoją: PATCH /api/admin/users/:id/block
router.patch("/users/:id/block", (req, res) => {
  try {
    const targetId = Number(req.params.id);

    if (targetId === Number(req.user.id)) {
      return res
        .status(400)
        .json({ error: "Negalite užblokuoti savo paties paskyros." });
    }

    const user = db
      .prepare("SELECT id, email, role, is_blocked FROM users WHERE id = ?")
      .get(targetId);

    if (!user) {
      return res.status(404).json({ error: "Vartotojas nerastas." });
    }

    const newStatus = user.is_blocked ? 0 : 1;
    db.prepare("UPDATE users SET is_blocked = ? WHERE id = ?").run(
      newStatus,
      targetId,
    );

    res.json({
      message: newStatus
        ? "Vartotojas užblokuotas."
        : "Vartotojas atblokuotas.",
      user: { ...user, is_blocked: newStatus },
    });
  } catch (error) {
    console.error("Klaida keičiant vartotojo būseną:", error);
    res.status(500).json({ error: "Nepavyko pakeisti vartotojo būsenos." });
  }
});

// === 3. NETINKAMŲ SKELBIMŲ BLOKAVIMAS ===

// Gauti visus skelbimus (įskaitant užblokuotus): GET /api/admin/listings
router.get("/listings", (req, res) => {
  try {
    const listings = db
      .prepare(
        `
      SELECT
        listings.*,
        users.email AS author_email,
        categories.name AS category_name
      FROM listings
      JOIN users ON listings.user_id = users.id
      JOIN categories ON listings.category_id = categories.id
      ORDER BY listings.created_at DESC, listings.id DESC
    `,
      )
      .all();

    res.json(listings);
  } catch (error) {
    console.error("Klaida gaunant skelbimus administravimui:", error);
    res.status(500).json({ error: "Nepavyko gauti skelbimų." });
  }
});

// Užblokuoti arba atblokuoti skelbimą: PATCH /api/admin/listings/:id/block
router.patch("/listings/:id/block", (req, res) => {
  try {
    const listing = db
      .prepare("SELECT id, title, is_blocked FROM listings WHERE id = ?")
      .get(req.params.id);

    if (!listing) {
      return res.status(404).json({ error: "Skelbimas nerastas." });
    }

    const newStatus = listing.is_blocked ? 0 : 1;
    db.prepare("UPDATE listings SET is_blocked = ? WHERE id = ?").run(
      newStatus,
      req.params.id,
    );

    res.json({
      message: newStatus ? "Skelbimas užblokuotas." : "Skelbimas atblokuotas.",
      listing: { ...listing, is_blocked: newStatus },
    });
  } catch (error) {
    console.error("Klaida keičiant skelbimo būseną:", error);
    res.status(500).json({ error: "Nepavyko pakeisti skelbimo būsenos." });
  }
});

module.exports = router;
