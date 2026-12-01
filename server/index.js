const path = require("path");
const fs = require("fs");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const cors = require("cors");
const db = require("./db");
const authRoutes = require("./routes/auth");
const adminRoutes = require("./routes/admin");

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

app.listen(PORT, () => {
  console.log(`Serveris paleistas adresu: http://localhost:${PORT}`);
});
