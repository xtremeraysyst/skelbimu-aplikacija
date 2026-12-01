# Skelbimų interneto aplikacija (KITM praktikos šablonas – pažengusi versija)

Pilna skelbimų interneto aplikacija su **administracine sritimi** ir **viešąja SPA sritimi**, susietomis per **REST API**.

## Technologijos
- **Serveris (Backend):** Node.js, Express, SQLite (`better-sqlite3`), `bcrypt`, `jsonwebtoken`, `multer` (nuotraukoms)
- **Sąsaja (Frontend):** React (Vite), `react-router-dom`, prisitaikantis CSS (kompiuteriui ir telefonui)

## Projekto struktūra

```
skelbimu-aplikacija/
├── server/
│   ├── uploads/         # Įkeliamos skelbimų nuotraukos
│   ├── db.js            # 5 SQLite lentelės (users, categories, listings, comments, favorites) + pradiniai duomenys
│   ├── index.js         # Express REST API serveris
│   ├── .env.example     # Aplinkos kintamųjų pavyzdys
│   └── package.json
├── client/
│   ├── src/
│   │   ├── api.js       # Bendras API klientas (JSON ir nuotraukų FormData užklausoms)
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   └── package.json
├── .gitignore
└── README.md
```

## Paleidimo instrukcija

### 1. Serverio (Backend) paleidimas

```bash
cd server
npm install
```

Susikurk `.env` failą aplanke `server/` pagal `.env.example`:

- **PowerShell (Windows):**
  ```powershell
  Copy-Item .env.example .env
  ```
- **macOS / Linux / Git Bash:**
  ```bash
  cp .env.example .env
  ```

Paleisk serverį:

```bash
npm run dev
```

Serveris veiks adresu `http://localhost:3001`. Pirmą kartą paleidus automatiškai susikurs `server/database.db` su visomis 5 lentelėmis, pradinėmis kategorijomis ir testinėmis paskyromis.

### 2. Kliento (Frontend) paleidimas

Naujame terminalo lange:

```bash
cd client
npm install
npm run dev
```

Viešoji ir administracinė SPA aplikacija veiks adresu `http://localhost:5173`.

## Testiniai prisijungimo duomenys

Paleidus serverį automatiškai sukuriamos dvi paskyros skirtingiems vaidmenims patikrinti:

| Vaidmuo | El. paštas | Slaptažodis | Galimybės |
| :--- | :--- | :--- | :--- |
| **Administratorius** | `admin@kitm.lt` | `admin123` | Kategorijų kūrimas, netinkamų skelbimų ir vartotojų blokavimas |
| **Registruotas vartotojas** | `vartotojas@kitm.lt` | `user123` | Skelbimų kūrimas (su nuotrauka), savo skelbimų valdymas, komentarų šalinimas, patikusių žymėjimas |
