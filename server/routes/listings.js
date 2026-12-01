const fs = require("fs");
const path = require("path");
const express = require("express");
const db = require("../db");
const { authenticateToken, optionalAuth } = require("../middleware/auth");
const upload = require("../middleware/upload");

const router = express.Router();

function removeUploadedFile(imageUrl) {
  if (!imageUrl || !imageUrl.startsWith("/uploads/")) return;
  const filePath = path.join(__dirname, "..", imageUrl);
  fs.unlink(filePath, () => {});
}

function validateListingFields(body) {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  const price = Number(body.price);
  const categoryId = Number(body.category_id);

  if (!title || !description) {
    return { error: "Pavadinimas ir aprašymas yra privalomi." };
  }

  if (
    body.price === "" ||
    body.price === undefined ||
    body.price === null ||
    !Number.isFinite(price) ||
    price < 0
  ) {
    return { error: "Kaina turi būti korektiškas neneigiamas skaičius." };
  }

  if (!Number.isInteger(categoryId) || categoryId <= 0) {
    return { error: "Pasirinkite skelbimo kategoriją." };
  }

  const category = db
    .prepare("SELECT id FROM categories WHERE id = ?")
    .get(categoryId);
  if (!category) {
    return { error: "Pasirinkta kategorija neegzistuoja." };
  }

  return { title, description, price, categoryId };
}

// 1. VIEŠAS SĄRAŠAS SU PAIEŠKA IR FILTRAVIMU: GET /api/listings?category=1&q=dviratis
router.get("/", optionalAuth, (req, res) => {
  try {
    const userId = req.user ? req.user.id : -1;
    const categoryId = req.query.category ? Number(req.query.category) : null;
    const search = typeof req.query.q === "string" ? req.query.q.trim() : "";

    const conditions = ["listings.is_blocked = 0", "users.is_blocked = 0"];
    const params = [userId];

    if (categoryId && Number.isInteger(categoryId)) {
      conditions.push("listings.category_id = ?");
      params.push(categoryId);
    }

    if (search) {
      conditions.push(
        "(LOWER(listings.title) LIKE LOWER(?) OR LOWER(listings.description) LIKE LOWER(?))",
      );
      params.push(`%${search}%`, `%${search}%`);
    }

    const sql = `
      SELECT
        listings.*,
        users.email AS author_email,
        categories.name AS category_name,
        EXISTS(
          SELECT 1 FROM favorites f
          WHERE f.listing_id = listings.id AND f.user_id = ?
        ) AS is_favorite,
        (SELECT COUNT(*) FROM comments c WHERE c.listing_id = listings.id) AS comments_count
      FROM listings
      JOIN users ON listings.user_id = users.id
      JOIN categories ON listings.category_id = categories.id
      WHERE ${conditions.join(" AND ")}
      ORDER BY listings.created_at DESC, listings.id DESC
    `;

    const listings = db
      .prepare(sql)
      .all(...params)
      .map((item) => ({
        ...item,
        is_favorite: Boolean(item.is_favorite),
      }));

    res.json(listings);
  } catch (error) {
    console.error("Klaida gaunant skelbimus:", error);
    res.status(500).json({ error: "Nepavyko gauti skelbimų." });
  }
});

// 2. MANO SKELBIMAI (valdymo sričiai): GET /api/listings/mine
// SVARBU: turi būti PRIEŠ '/:id', kad "mine" nebūtų laikomas id
router.get("/mine", authenticateToken, (req, res) => {
  try {
    const listings = db
      .prepare(
        `
      SELECT
        listings.*,
        categories.name AS category_name,
        (SELECT COUNT(*) FROM comments c WHERE c.listing_id = listings.id) AS comments_count
      FROM listings
      JOIN categories ON listings.category_id = categories.id
      WHERE listings.user_id = ?
      ORDER BY listings.created_at DESC, listings.id DESC
    `,
      )
      .all(req.user.id);

    res.json(listings);
  } catch (error) {
    console.error("Klaida gaunant mano skelbimus:", error);
    res.status(500).json({ error: "Nepavyko gauti jūsų skelbimų." });
  }
});

// 3. VIENO SKELBIMO PERŽIŪRA (su komentarais): GET /api/listings/:id
router.get("/:id", optionalAuth, (req, res) => {
  try {
    const userId = req.user ? req.user.id : -1;

    const listing = db
      .prepare(
        `
      SELECT
        listings.*,
        users.email AS author_email,
        users.is_blocked AS author_blocked,
        categories.name AS category_name,
        EXISTS(
          SELECT 1 FROM favorites f
          WHERE f.listing_id = listings.id AND f.user_id = ?
        ) AS is_favorite
      FROM listings
      JOIN users ON listings.user_id = users.id
      JOIN categories ON listings.category_id = categories.id
      WHERE listings.id = ?
    `,
      )
      .get(userId, req.params.id);

    if (!listing) {
      return res.status(404).json({ error: "Skelbimas nerastas." });
    }

    const isOwnerOrAdmin =
      req.user &&
      (Number(req.user.id) === Number(listing.user_id) ||
        req.user.role === "admin");

    if ((listing.is_blocked || listing.author_blocked) && !isOwnerOrAdmin) {
      return res.status(404).json({ error: "Šis skelbimas nepasiekiamas." });
    }

    const comments = db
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
      WHERE comments.listing_id = ? AND users.is_blocked = 0
      ORDER BY comments.created_at DESC, comments.id DESC
    `,
      )
      .all(listing.id);

    res.json({
      ...listing,
      is_favorite: Boolean(listing.is_favorite),
      comments,
    });
  } catch (error) {
    console.error("Klaida gaunant skelbimą:", error);
    res.status(500).json({ error: "Nepavyko gauti skelbimo." });
  }
});

// 4. KURTI SKELBIMĄ (su nuotrauka): POST /api/listings
router.post("/", authenticateToken, upload.single("image"), (req, res) => {
  try {
    const validated = validateListingFields(req.body);
    if (validated.error) {
      if (req.file) removeUploadedFile(`/uploads/${req.file.filename}`);
      return res.status(400).json({ error: validated.error });
    }

    const { title, description, price, categoryId } = validated;
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

    const result = db
      .prepare(
        `
      INSERT INTO listings (title, description, price, image_url, category_id, user_id)
      VALUES (?, ?, ?, ?, ?, ?)
    `,
      )
      .run(title, description, price, imageUrl, categoryId, req.user.id);

    const created = db
      .prepare(
        `
      SELECT
        listings.*,
        users.email AS author_email,
        categories.name AS category_name
      FROM listings
      JOIN users ON listings.user_id = users.id
      JOIN categories ON listings.category_id = categories.id
      WHERE listings.id = ?
    `,
      )
      .get(result.lastInsertRowid);

    res.status(201).json(created);
  } catch (error) {
    if (req.file) removeUploadedFile(`/uploads/${req.file.filename}`);
    console.error("Klaida kuriant skelbimą:", error);
    res.status(500).json({ error: "Nepavyko sukurti skelbimo." });
  }
});

// 5. REDAGUOTI SAVO SKELBIMĄ: PUT /api/listings/:id
router.put("/:id", authenticateToken, upload.single("image"), (req, res) => {
  try {
    const existing = db
      .prepare("SELECT * FROM listings WHERE id = ?")
      .get(req.params.id);

    if (!existing) {
      if (req.file) removeUploadedFile(`/uploads/${req.file.filename}`);
      return res.status(404).json({ error: "Skelbimas nerastas." });
    }

    if (Number(existing.user_id) !== Number(req.user.id)) {
      if (req.file) removeUploadedFile(`/uploads/${req.file.filename}`);
      return res
        .status(403)
        .json({ error: "Galite redaguoti tik savo skelbimus." });
    }

    const validated = validateListingFields(req.body);
    if (validated.error) {
      if (req.file) removeUploadedFile(`/uploads/${req.file.filename}`);
      return res.status(400).json({ error: validated.error });
    }

    const { title, description, price, categoryId } = validated;
    let imageUrl = existing.image_url;

    if (req.file) {
      removeUploadedFile(existing.image_url);
      imageUrl = `/uploads/${req.file.filename}`;
    }

    db.prepare(
      `
      UPDATE listings
      SET title = ?, description = ?, price = ?, category_id = ?, image_url = ?
      WHERE id = ?
    `,
    ).run(title, description, price, categoryId, imageUrl, req.params.id);

    const updated = db
      .prepare(
        `
      SELECT
        listings.*,
        users.email AS author_email,
        categories.name AS category_name
      FROM listings
      JOIN users ON listings.user_id = users.id
      JOIN categories ON listings.category_id = categories.id
      WHERE listings.id = ?
    `,
      )
      .get(req.params.id);

    res.json(updated);
  } catch (error) {
    if (req.file) removeUploadedFile(`/uploads/${req.file.filename}`);
    console.error("Klaida atnaujinant skelbimą:", error);
    res.status(500).json({ error: "Nepavyko atnaujinti skelbimo." });
  }
});

// 6. IŠTRINTI SAVO SKELBIMĄ: DELETE /api/listings/:id
router.delete("/:id", authenticateToken, (req, res) => {
  try {
    const existing = db
      .prepare("SELECT * FROM listings WHERE id = ?")
      .get(req.params.id);

    if (!existing) {
      return res.status(404).json({ error: "Skelbimas nerastas." });
    }

    if (Number(existing.user_id) !== Number(req.user.id)) {
      return res
        .status(403)
        .json({ error: "Galite ištrinti tik savo skelbimus." });
    }

    db.prepare("DELETE FROM listings WHERE id = ?").run(req.params.id);
    removeUploadedFile(existing.image_url);

    res.json({ message: "Skelbimas sėkmingai ištrintas." });
  } catch (error) {
    console.error("Klaida trinant skelbimą:", error);
    res.status(500).json({ error: "Nepavyko ištrinti skelbimo." });
  }
});

module.exports = router;
