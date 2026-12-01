const express = require("express");
const db = require("../db");
const { authenticateToken } = require("../middleware/auth");

const router = express.Router();

// Gauti prisijungusio vartotojo patikusius skelbimus: GET /api/favorites
router.get("/", authenticateToken, (req, res) => {
  try {
    const favorites = db
      .prepare(
        `
      SELECT
        listings.*,
        users.email AS author_email,
        categories.name AS category_name,
        1 AS is_favorite
      FROM favorites
      JOIN listings ON favorites.listing_id = listings.id
      JOIN users ON listings.user_id = users.id
      JOIN categories ON listings.category_id = categories.id
      WHERE favorites.user_id = ? AND listings.is_blocked = 0 AND users.is_blocked = 0
      ORDER BY favorites.created_at DESC
    `,
      )
      .all(req.user.id)
      .map((item) => ({
        ...item,
        is_favorite: true,
      }));

    res.json(favorites);
  } catch (error) {
    console.error("Klaida gaunant patikusius skelbimus:", error);
    res.status(500).json({ error: "Nepavyko gauti patikusių skelbimų." });
  }
});

// Perjungti žvaigždutę (pridėti arba pašalinti): POST /api/favorites/:listingId/toggle
router.post("/:listingId/toggle", authenticateToken, (req, res) => {
  try {
    const listingId = Number(req.params.listingId);

    const listing = db
      .prepare("SELECT id, is_blocked FROM listings WHERE id = ?")
      .get(listingId);

    if (!listing || listing.is_blocked) {
      return res.status(404).json({ error: "Skelbimas nerastas." });
    }

    const existing = db
      .prepare("SELECT 1 FROM favorites WHERE user_id = ? AND listing_id = ?")
      .get(req.user.id, listingId);

    if (existing) {
      db.prepare(
        "DELETE FROM favorites WHERE user_id = ? AND listing_id = ?",
      ).run(req.user.id, listingId);
      return res.json({
        is_favorite: false,
        message: "Pašalinta iš patikusių.",
      });
    }

    db.prepare("INSERT INTO favorites (user_id, listing_id) VALUES (?, ?)").run(
      req.user.id,
      listingId,
    );

    res.json({ is_favorite: true, message: "Pridėta prie patikusių." });
  } catch (error) {
    console.error("Klaida keičiant patikusį skelbimą:", error);
    res.status(500).json({ error: "Nepavyko atnaujinti patikusių sąrašo." });
  }
});

module.exports = router;
