# KITM praktikos egzamino dienos atmintinė

## 1. Kurį savo „GitHub“ projektą rinktis

Per pirmąsias 2 minutes perskaityk egzamino sąlygą ir nusiklonuok tinkamesnį šabloną:

* **`skelbimu-sistema`** – rinkis, jei užduotis reikalauja tik registracijos, prisijungimo ir paprasto CRUD (kurti, matyti, redaguoti, trinti tik savo įrašus), be administratoriaus, nuotraukų, komentarų ar paieškos.
* **`skelbimu-aplikacija`** – rinkis, jei sąlygoje paminėtas bent vienas iš šių dalykų: administratorius, vaidmenys, blokavimas, kategorijos, paieška, nuotraukų įkėlimas, komentarai arba mėgstami/patikę įrašai. *(Nereikalingus mygtukus ar skiltis visada lengviau ištrinti, nei rašyti iš nulio be AI.)*

---

## 2. Paleidimo komandos praktikos kompiuteryje

Klonavęs projektą (`git clone ...`), padaryk šiuos veiksmus tiksliai tokia tvarka:

1. **Atsiek nuo senojo „GitHub“ repo** (kad neperrašytum savo šablono, o kurtum naują egzamino repozitoriją):
   ```powershell
   git remote remove origin
   ```
2. **Paruošk ir paleisk serverį (1-as terminalas):**
   ```powershell
   cd server
   npm install
   Copy-Item .env.example .env
   npm run dev
   ```
3. **Paleisk React sąsają (2-as terminalas):**
   ```powershell
   cd client
   npm install
   npm run dev
   ```

---

## 3. Kaip pritaikyti šabloną kitai temai (pvz., renginiams, receptams, knygoms)

Niekada nekeisk visko iš karto. Eik sluoksnis po sluoksnio ir po kiekvieno pasitikrink:

| Eilė | Ką keisti | Kurie failai |
| :--- | :--- | :--- |
| **1. Duomenų bazė** | Pakeisk arba pridėk stulpelius `listings` lentelėje (pvz., pridėk `city TEXT`, `event_date TEXT`) ir pakeisk pradines kategorijas funkcijoje `seedDatabase()`. **Būtinai ištrink seną `server/database.db` failą ir perkrauk serverį**, kad lentelė susikurtų iš naujo su naujais stulpeliais. | `server/db.js` |
| **2. Serverio API** | Atnaujink laukų tikrinimą (`validateListingFields`) bei `INSERT` ir `UPDATE` SQL užklausas. Failų `routes/auth.js` ir `middleware/auth.js` **liesti nereikia** – jie tinka bet kokiai temai. | `server/routes/listings.js` |
| **3. React puslapiai** | Pakeisk tekstus (pvz., „Skelbimai“ → „Renginiai“), pridėk naują `useState` ir `<input>` formoje, įtrauk jį į `formData.append(...)` (arba `JSON.stringify`) ir atvaizduok kortelėje bei detalioje peržiūroje. | `client/src/pages/ListingFormPage.jsx`, `HomePage.jsx`, `ListingDetailPage.jsx`, `DashboardPage.jsx` |
| **4. Dizainas** | Pakeisk 3 spalvų eilutes pačiame viršuje (`--primary`, `--primary-hover`, `--primary-soft`) ir svetainės pavadinimą `<title>` bei `.logo`. | `client/src/index.css`, `client/index.html`, `client/src/App.jsx` |

---

## 4. Dažniausios klaidos be AI ir greiti sprendimai

* **`Serverio klaida prisijungiant / registruojantis`:** 99 % atvejų pamiršai susikurti `server/.env` iš `.env.example` arba neperkrovei serverio (`Ctrl + C` → `npm run dev`) po `.env` sukūrimo.
* **`Cannot POST /api/...` arba `Cannot GET /api/...`:** pamiršai prijungti maršrutą su `app.use(...)` faile `server/index.js`, neišsaugojai failo (`Ctrl + S`) arba neperkrovei serverio.
* **`SqliteError: table listings has no column named ...`:** pakeitei `CREATE TABLE IF NOT EXISTS` faile `server/db.js`, bet senasis `server/database.db` liko kietajame diske. Sustabdyk serverį, ištrink `server/database.db` ir vėl paleisk `npm run dev`.
* **Nuotrauka keistai apkarpyta arba priartinta:** faile `client/src/index.css` pakeisk `object-fit: cover` į `object-fit: contain`.
* **`git push` meta `403` arba prisijungimo klaidą:** per Windows *Credential Manager* (*Kredencialų tvarkytuvė*) → *Windows Credentials* pašalink seną `git:https://github.com` įrašą ir prisijunk per naršyklę.

---

## 5. Patikra 5 minutės prieš priduodant

* Neprisijungęs lankytojas mato viešą sąrašą, o bandydamas atsidaryti `/create`, `/dashboard` ar `/admin` iškart nukreipiamas į `/login`.
* Antras užregistruotas vartotojas **nemato** pirmojo vartotojo redagavimo/trynimo mygtukų ir gauna `403` klaidą bandydamas keisti svetimą įrašą per API.
* Atsidarius `F12` → telefono vaizdą niekas neišlenda už ekrano ribų.
* `README.md` faile tiksliai surašyta paleidimo instrukcija (įskaitant `.env`) ir **abiejų vaidmenų prisijungimo duomenys** (`admin` ir `user`), o pačioje „GitHub“ repozitorijoje nėra `node_modules/`, `.env` bei `database.db`.