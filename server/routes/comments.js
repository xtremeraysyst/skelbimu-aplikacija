const express = require("express");
const db = require("../db");
const { authenticateToken } = require("../middleware/auth");

const router = express.Router();

// Pridėti komentarą prie skelbimo: POST /api/comments
router.post("/", authenticateToken, (req, res) => {
  try {
    const listingId = Number(req.body.listing_id);
    const content =
      typeof req.body.content === "string" ? req.body.content.trim() : "";

    if (!Number.isInteger(listingId) || listingId <= 0) {
      return res.status(400).json({ error: "Nenurodytas skelbimas." });
    }

    if (content.length < 2) {
      return res
        .status(400)
        .json({ error: "Komentaras turi būti bent 2 simbolių ilgio." });
    }

    const listing = db
      .prepare("SELECT id, is_blocked FROM listings WHERE id = ?")
      .get(listingId);

    if (!listing || listing.is_blocked) {
      return res
        .status(404)
        .json({ error: "Skelbimas nerastas arba užblokuotas." });
    }

    const result = db
      .prepare(
        "INSERT INTO comments (listing_id, user_id, content) VALUES (?, ?, ?)",
      )
      .run(listingId, req.user.id, content);

    const created = db
      .prepare(
        `
      SELECT
        comments.id,
        comments.listing_id,
        comments.user_id,
        comments.content,
        comments.created_at,
        users.email AS author_email
      FROM comments
      JOIN users ON comments.user_id = users.id
      WHERE comments.id = ?
    `,
      )
      .get(result.lastInsertRowid);

    res.status(201).json(created);
  } catch (error) {
    console.error("Klaida kuriant komentarą:", error);
    res.status(500).json({ error: "Nepavyko išsaugoti komentaro." });
  }
});

// Šalinti komentarą (gali skelbimo autorius, komentaro autorius arba admin): DELETE /api/comments/:id
router.delete("/:id", authenticateToken, (req, res) => {
  try {
    const comment = db
      .prepare(
        `
      SELECT comments.*, listings.user_id AS listing_owner_id
      FROM comments
      JOIN listings ON comments.listing_id = listings.id
      WHERE comments.id = ?
    `,
      )
      .get(req.params.id);

    if (!comment) {
      return res.status(404).json({ error: "Komentaras nerastas." });
    }

    const isListingOwner =
      Number(comment.listing_owner_id) === Number(req.user.id);
    const isCommentAuthor = Number(comment.user_id) === Number(req.user.id);
    const isAdmin = req.user.role === "admin";

    if (!isListingOwner && !isCommentAuthor && !isAdmin) {
      return res
        .status(403)
        .json({ error: "Neturite teisės pašalinti šio komentaro." });
    }

    db.prepare("DELETE FROM comments WHERE id = ?").run(req.params.id);
    res.json({ message: "Komentaras pašalintas." });
  } catch (error) {
    console.error("Klaida trinant komentarą:", error);
    res.status(500).json({ error: "Nepavyko pašalinti komentaro." });
  }
});

module.exports = router;
