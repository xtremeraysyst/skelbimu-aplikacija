const express = require("express");
const db = require("../db");

const router = express.Router();

// Viešas visų kategorijų sąrašas: GET /api/categories
router.get("/", (req, res) => {
  try {
    const categories = db
      .prepare("SELECT id, name FROM categories ORDER BY name ASC")
      .all();
    res.json(categories);
  } catch (error) {
    console.error("Klaida gaunant kategorijas:", error);
    res.status(500).json({ error: "Nepavyko gauti kategorijų." });
  }
});

module.exports = router;
