import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest, SERVER_URL } from "../api";

function HomePage({ user }) {
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [listings, setListings] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Užkrauname kategorijas filtrui
  useEffect(() => {
    apiRequest("/categories")
      .then((data) => setCategories(data))
      .catch(() => {});
  }, []);

  // Užkrauname skelbimus pagal kategoriją ir paieškos frazę (SPA be perkrovimo)
  useEffect(() => {
    setLoading(true);
    setError("");

    const params = new URLSearchParams();
    if (selectedCategory) params.set("category", selectedCategory);
    if (appliedSearch) params.set("q", appliedSearch);

    const queryString = params.toString() ? `?${params.toString()}` : "";

    apiRequest(`/listings${queryString}`)
      .then((data) => setListings(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [selectedCategory, appliedSearch, user]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    setAppliedSearch(searchQuery.trim());
  }

  function handleResetFilters() {
    setSelectedCategory("");
    setSearchQuery("");
    setAppliedSearch("");
  }

  async function handleToggleFavorite(listingId) {
    if (!user) {
      navigate("/login");
      return;
    }

    try {
      const result = await apiRequest(`/favorites/${listingId}/toggle`, {
        method: "POST",
      });

      setListings((prev) =>
        prev.map((item) =>
          item.id === listingId
            ? { ...item, is_favorite: result.is_favorite }
            : item,
        ),
      );
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <div className="hero">
        <div className="hero-text">
          <h1>Skelbimų portalas</h1>
          <p>
            Ieškok prekių ir paslaugų pagal kategoriją ar raktinį žodį, užduok
            klausimus komentaruose ir žymėk patikusius skelbimus.
          </p>
        </div>

        {user ? (
          <Link to="/create" className="btn btn-primary">
            + Naujas skelbimas
          </Link>
        ) : (
          <Link to="/register" className="btn btn-primary">
            Registruotis ir skelbti
          </Link>
        )}
      </div>

      {/* Paieškos ir kategorijos filtravimo juosta */}
      <form onSubmit={handleSearchSubmit} className="card filter-bar">
        <input
          type="text"
          className="filter-input"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Ieškoti pagal pavadinimą ar aprašymą..."
        />

        <select
          className="filter-select"
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
        >
          <option value="">Visos kategorijos</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        <button type="submit" className="btn btn-primary">
          Ieškoti
        </button>

        {(selectedCategory || appliedSearch) && (
          <button
            type="button"
            onClick={handleResetFilters}
            className="btn btn-outline"
          >
            Išvalyti
          </button>
        )}
      </form>

      <div className="section-bar">
        <h2>Skelbimai</h2>
        <span className="count-pill">Rasta: {listings.length}</span>
      </div>

      {error && <p className="alert error">{error}</p>}

      {loading ? (
        <p className="info-text">Kraunami skelbimai...</p>
      ) : listings.length === 0 ? (
        <div className="card empty-state">
          <h3>Skelbimų nerasta</h3>
          <p>
            Pabandyk pakeisti paieškos žodį, kategoriją arba įkelk naują
            skelbimą.
          </p>
        </div>
      ) : (
        <div className="listings-grid">
          {listings.map((item) => (
            <article
              key={item.id}
              className="card listing-card listing-card-hover"
            >
              <div className="listing-thumb-wrap">
                {item.image_url ? (
                  <img
                    src={`${SERVER_URL}${item.image_url}`}
                    alt={item.title}
                    className="listing-thumb"
                  />
                ) : (
                  <div className="listing-thumb placeholder">Be nuotraukos</div>
                )}

                <span className="category-chip">{item.category_name}</span>

                <button
                  type="button"
                  onClick={() => handleToggleFavorite(item.id)}
                  className={`star-btn ${item.is_favorite ? "active" : ""}`}
                  title={
                    user
                      ? item.is_favorite
                        ? "Pašalinti iš patikusių"
                        : "Pridėti prie patikusių"
                      : "Prisijunkite, kad išsaugotumėte"
                  }
                  aria-label="Žymėti kaip patikusį"
                >
                  {item.is_favorite ? "★" : "☆"}
                </button>
              </div>

              <div className="listing-body">
                <div className="listing-top">
                  <h3 className="listing-title">{item.title}</h3>
                  <span className="price">
                    {Number(item.price).toFixed(2)} €
                  </span>
                </div>

                <p className="description">
                  {item.description.length > 110
                    ? item.description.slice(0, 110) + "..."
                    : item.description}
                </p>

                <div className="listing-divider" />

                <div className="listing-meta">
                  <span>{item.author_email}</span>
                  <span>Komentarų: {item.comments_count}</span>
                </div>

                <Link
                  to={`/listings/${item.id}`}
                  className="btn btn-secondary btn-full"
                >
                  Peržiūrėti skelbimą
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default HomePage;
