const path = require("path");
const fs = require("fs");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const cors = require("cors");
const db = require("./db");

const authRoutes = require("./routes/auth");
const adminRoutes = require("./routes/admin");
const categoriesRoutes = require("./routes/categories");
const listingsRoutes = require("./routes/listings");
const commentsRoutes = require("./routes/comments");
const favoritesRoutes = require("./routes/favorites");

const app = express();
const PORT = process.env.PORT || 3001;

const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(uploadsDir));

app.get("/api/health", (req, res) => {
  const counts = {
    users: db.prepare("SELECT COUNT(*) AS count FROM users").get().count,
    categories: db.prepare("SELECT COUNT(*) AS count FROM categories").get()
      .count,
    listings: db.prepare("SELECT COUNT(*) AS count FROM listings").get().count,
    comments: db.prepare("SELECT COUNT(*) AS count FROM comments").get().count,
    favorites: db.prepare("SELECT COUNT(*) AS count FROM favorites").get()
      .count,
  };

  res.json({
    status: "ok",
    message: "Serveris ir 5 lentelių SQLite duomenų bazė veikia!",
    counts,
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/categories", categoriesRoutes);
app.use("/api/listings", listingsRoutes);
app.use("/api/comments", commentsRoutes);
app.use("/api/favorites", favoritesRoutes);

// Bendras klaidų apdorojimas (pvz. per didelė arba netinkamo formato nuotrauka)
app.use((err, req, res, next) => {
  if (err) {
    return res
      .status(400)
      .json({ error: err.message || "Netinkama užklausa." });
  }
  next();
});

app.listen(PORT, () => {
  console.log(`Serveris paleistas adresu: http://localhost:${PORT}`);
});
