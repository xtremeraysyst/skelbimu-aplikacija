import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { apiRequest, SERVER_URL } from "../api";

function DashboardPage({ user }) {
  const [activeTab, setActiveTab] = useState("mine");
  const [myListings, setMyListings] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;

    setLoading(true);
    setError("");

    Promise.all([apiRequest("/listings/mine"), apiRequest("/favorites")])
      .then(([mineData, favData]) => {
        setMyListings(mineData);
        setFavorites(favData);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  async function handleDeleteListing(listingId) {
    if (!window.confirm("Ar tikrai norite ištrinti šį skelbimą?")) return;

    try {
      await apiRequest(`/listings/${listingId}`, { method: "DELETE" });
      setMyListings((prev) => prev.filter((item) => item.id !== listingId));
      setFavorites((prev) => prev.filter((item) => item.id !== listingId));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRemoveFavorite(listingId) {
    try {
      await apiRequest(`/favorites/${listingId}/toggle`, { method: "POST" });
      setFavorites((prev) => prev.filter((item) => item.id !== listingId));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <div className="section-bar">
        <div>
          <h1>Mano sritis</h1>
          <p className="subtitle">
            Valdyk savo skelbimus ir peržiūrėk pažymėtus patikusius.
          </p>
        </div>
        <Link to="/create" className="btn btn-primary">
          + Naujas skelbimas
        </Link>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === "mine" ? "active" : ""}`}
          onClick={() => setActiveTab("mine")}
        >
          Mano skelbimai ({myListings.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === "favorites" ? "active" : ""}`}
          onClick={() => setActiveTab("favorites")}
        >
          ★ Patikę skelbimai ({favorites.length})
        </button>
      </div>

      {error && <p className="alert error">{error}</p>}

      {loading ? (
        <p className="info-text">Kraunami duomenys...</p>
      ) : activeTab === "mine" ? (
        myListings.length === 0 ? (
          <div className="card empty-state">
            <h3>Dar neturite sukurtų skelbimų</h3>
            <p>
              Sukurkite pirmą skelbimą ir jis atsiras čia bei viešajame sąraše.
            </p>
            <Link to="/create" className="btn btn-primary">
              + Sukurti skelbimą
            </Link>
          </div>
        ) : (
          <div className="card table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Pavadinimas</th>
                  <th>Kategorija</th>
                  <th>Kaina</th>
                  <th>Būsena</th>
                  <th>Veiksmai</th>
                </tr>
              </thead>
              <tbody>
                {myListings.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <Link to={`/listings/${item.id}`}>
                        <strong>{item.title}</strong>
                      </Link>
                    </td>
                    <td>{item.category_name}</td>
                    <td>{Number(item.price).toFixed(2)} €</td>
                    <td>
                      {item.is_blocked ? (
                        <span className="badge badge-danger">Užblokuotas</span>
                      ) : (
                        <span className="badge badge-success">Aktyvus</span>
                      )}
                    </td>
                    <td>
                      <div className="actions">
                        <Link
                          to={`/edit/${item.id}`}
                          className="btn btn-secondary btn-sm"
                        >
                          Redaguoti
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDeleteListing(item.id)}
                          className="btn btn-danger btn-sm"
                        >
                          Ištrinti
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : favorites.length === 0 ? (
        <div className="card empty-state">
          <h3>Patikusių skelbimų sąrašas tuščias</h3>
          <p>Spausk žvaigždutę (☆) prie skelbimo, kad išsaugotum jį čia.</p>
          <Link to="/" className="btn btn-secondary">
            Naršyti skelbimus
          </Link>
        </div>
      ) : (
        <div className="listings-grid">
          {favorites.map((item) => (
            <article key={item.id} className="card listing-card">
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
                  onClick={() => handleRemoveFavorite(item.id)}
                  className="star-btn active"
                  title="Pašalinti iš patikusių"
                >
                  ★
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
                  {item.description.length > 100
                    ? item.description.slice(0, 100) + "..."
                    : item.description}
                </p>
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

export default DashboardPage;
