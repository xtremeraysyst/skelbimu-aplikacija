const path = require('path');
const Database = require('better-sqlite3');
const bcrypt = require('bcrypt');

// Sukuriame arba atidarome SQLite duomenų bazę server/ aplanke
const db = new Database(path.join(__dirname, 'database.db'));

// SVARBU: įjungiame išorinių raktų (FOREIGN KEY) vientisumo tikrinimą
db.pragma('foreign_keys = ON');

// 1. Vartotojai (su vaidmeniu 'user' | 'admin' ir blokavimo žyma)
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    is_blocked INTEGER NOT NULL DEFAULT 0 CHECK (is_blocked IN (0, 1)),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// 2. Skelbimų kategorijos (kuria administratorius)
db.exec(`
  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// 3. Skelbimai (susieti su kategorija ir autoriumi, su nuotrauka ir blokavimu)
db.exec(`
  CREATE TABLE IF NOT EXISTS listings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    price REAL NOT NULL CHECK (price >= 0),
    image_url TEXT,
    category_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    is_blocked INTEGER NOT NULL DEFAULT 0 CHECK (is_blocked IN (0, 1)),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

// 4. Komentarai po skelbimais
db.exec(`
  CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    listing_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

// 5. Patikę skelbimai (žvaigždutė) – M:N ryšys tarp users ir listings
db.exec(`
  CREATE TABLE IF NOT EXISTS favorites (
    user_id INTEGER NOT NULL,
    listing_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, listing_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE
  );
`);

// Pradinių duomenų sukūrimas (kad paleidus projektą iš karto būtų admin ir kategorijos)
function seedDatabase() {
  const adminEmail = 'admin@kitm.lt';
  const existingAdmin = db.prepare('SELECT id FROM users WHERE email = ?').get(adminEmail);

  if (!existingAdmin) {
    const adminHash = bcrypt.hashSync('admin123', 10);
    db.prepare(
      'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)'
    ).run(adminEmail, adminHash, 'admin');
    console.log('Sukurtas pradinis administratorius: admin@kitm.lt / admin123');
  }

  const userEmail = 'vartotojas@kitm.lt';
  const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(userEmail);

  if (!existingUser) {
    const userHash = bcrypt.hashSync('user123', 10);
    db.prepare(
      'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)'
    ).run(userEmail, userHash, 'user');
    console.log('Sukurtas testinis vartotojas: vartotojas@kitm.lt / user123');
  }

  const defaultCategories = [
    'Elektronika',
    'Transportas',
    'Buitinė technika',
    'Paslaugos',
    'Kita',
  ];

  const insertCategory = db.prepare(
    'INSERT OR IGNORE INTO categories (name) VALUES (?)'
  );

  for (const name of defaultCategories) {
    insertCategory.run(name);
  }
}

seedDatabase();

console.log('SQLite duomenų bazė paruošta (5 lentelės aktyvios).');

module.exports = db;
