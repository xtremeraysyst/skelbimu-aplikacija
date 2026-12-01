const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3001;

// Užtikriname, kad uploads aplankas egzistuotų
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Middleware
app.use(cors());
app.use(express.json());

// Statinių įkeltų nuotraukų pateikimas naršyklei (pvz. http://localhost:3001/uploads/foto.jpg)
app.use('/uploads', express.static(uploadsDir));

// Patikrinimo maršrutas (parodo, kad visos 5 lentelės veikia)
app.get('/api/health', (req, res) => {
  const counts = {
    users: db.prepare('SELECT COUNT(*) AS count FROM users').get().count,
    categories: db.prepare('SELECT COUNT(*) AS count FROM categories').get().count,
    listings: db.prepare('SELECT COUNT(*) AS count FROM listings').get().count,
    comments: db.prepare('SELECT COUNT(*) AS count FROM comments').get().count,
    favorites: db.prepare('SELECT COUNT(*) AS count FROM favorites').get().count,
  };

  res.json({
    status: 'ok',
    message: 'Serveris ir 5 lentelių SQLite duomenų bazė veikia!',
    counts,
  });
});

// TODO (2 žingsnis): app.use('/api/auth', authRoutes);
// TODO (3 žingsnis): app.use('/api/admin', adminRoutes);
// TODO (4 žingsnis): app.use('/api/categories', categoriesRoutes); ir app.use('/api/listings', listingsRoutes);
// TODO (5 žingsnis): app.use('/api/comments', commentsRoutes); ir app.use('/api/favorites', favoritesRoutes);

app.listen(PORT, () => {
  console.log(`Serveris paleistas adresu: http://localhost:${PORT}`);
});
