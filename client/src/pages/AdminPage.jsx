import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { apiRequest } from "../api";

function AdminPage({ user }) {
  const [activeTab, setActiveTab] = useState("categories");
  const [categories, setCategories] = useState([]);
  const [listings, setListings] = useState([]);
  const [users, setUsers] = useState([]);

  const [newCategoryName, setNewCategoryName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!user || user.role !== "admin") return;

    setLoading(true);
    setError("");

    Promise.all([
      apiRequest("/admin/categories"),
      apiRequest("/admin/listings"),
      apiRequest("/admin/users"),
    ])
      .then(([catsData, listingsData, usersData]) => {
        setCategories(catsData);
        setListings(listingsData);
        setUsers(usersData);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [user]);

  // Neprisijungęs nukreipiamas į prisijungimą, o paprastas vartotojas – į pradžią
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== "admin") {
    return <Navigate to="/" replace />;
  }

  function showMessage(msg) {
    setError("");
    setSuccess(msg);
  }

  async function handleCreateCategory(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (newCategoryName.trim().length < 2) {
      setError("Kategorijos pavadinimas turi būti bent 2 simbolių.");
      return;
    }

    try {
      const created = await apiRequest("/admin/categories", {
        method: "POST",
        body: JSON.stringify({ name: newCategoryName.trim() }),
      });

      setCategories((prev) =>
        [...prev, { ...created, listings_count: 0 }].sort((a, b) =>
          a.name.localeCompare(b.name),
        ),
      );
      setNewCategoryName("");
      showMessage(`Kategorija „${created.name}“ sukurta.`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteCategory(catId) {
    if (!window.confirm("Ar tikrai norite ištrinti šią kategoriją?")) return;
    setError("");
    setSuccess("");

    try {
      await apiRequest(`/admin/categories/${catId}`, { method: "DELETE" });
      setCategories((prev) => prev.filter((c) => c.id !== catId));
      showMessage("Kategorija ištrinta.");
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleListingBlock(listingId) {
    setError("");
    setSuccess("");

    try {
      const res = await apiRequest(`/admin/listings/${listingId}/block`, {
        method: "PATCH",
      });
      setListings((prev) =>
        prev.map((item) =>
          item.id === listingId
            ? { ...item, is_blocked: res.listing.is_blocked }
            : item,
        ),
      );
      showMessage(res.message);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleUserBlock(targetUserId) {
    setError("");
    setSuccess("");

    try {
      const res = await apiRequest(`/admin/users/${targetUserId}/block`, {
        method: "PATCH",
      });
      setUsers((prev) =>
        prev.map((u) =>
          u.id === targetUserId ? { ...u, is_blocked: res.user.is_blocked } : u,
        ),
      );
      showMessage(res.message);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <div className="section-bar">
        <div>
          <h1>Administratoriaus sritis</h1>
          <p className="subtitle">
            Kategorijų kūrimas, netinkamų skelbimų ir vartotojų blokavimas.
          </p>
        </div>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === "categories" ? "active" : ""}`}
          onClick={() => setActiveTab("categories")}
        >
          Kategorijos ({categories.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === "listings" ? "active" : ""}`}
          onClick={() => setActiveTab("listings")}
        >
          Skelbimai ({listings.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === "users" ? "active" : ""}`}
          onClick={() => setActiveTab("users")}
        >
          Vartotojai ({users.length})
        </button>
      </div>

      {error && <p className="alert error">{error}</p>}
      {success && <p className="alert success">{success}</p>}

      {loading ? (
        <p className="info-text">Kraunami administravimo duomenys...</p>
      ) : activeTab === "categories" ? (
        <div className="detail-stack">
          <form onSubmit={handleCreateCategory} className="card filter-bar">
            <input
              type="text"
              className="filter-input"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="Naujos kategorijos pavadinimas (pvz., Baldai)"
              required
            />
            <button type="submit" className="btn btn-primary">
              + Pridėti kategoriją
            </button>
          </form>

          <div className="card table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Pavadinimas</th>
                  <th>Skelbimų skaičius</th>
                  <th>Veiksmai</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat) => (
                  <tr key={cat.id}>
                    <td>{cat.id}</td>
                    <td>
                      <strong>{cat.name}</strong>
                    </td>
                    <td>{cat.listings_count}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat.id)}
                        className="btn btn-danger btn-sm"
                        disabled={Number(cat.listings_count) > 0}
                        title={
                          Number(cat.listings_count) > 0
                            ? "Negalima trinti, nes turi skelbimų"
                            : "Ištrinti kategoriją"
                        }
                      >
                        Ištrinti
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeTab === "listings" ? (
        <div className="card table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Skelbimas</th>
                <th>Kategorija</th>
                <th>Autorius</th>
                <th>Kaina</th>
                <th>Būsena</th>
                <th>Veiksmai</th>
              </tr>
            </thead>
            <tbody>
              {listings.map((item) => (
                <tr key={item.id}>
                  <td>
                    <Link to={`/listings/${item.id}`}>
                      <strong>{item.title}</strong>
                    </Link>
                  </td>
                  <td>{item.category_name}</td>
                  <td>{item.author_email}</td>
                  <td>{Number(item.price).toFixed(2)} €</td>
                  <td>
                    {item.is_blocked ? (
                      <span className="badge badge-danger">Užblokuotas</span>
                    ) : (
                      <span className="badge badge-success">Aktyvus</span>
                    )}
                  </td>
                  <td>
                    <button
                      type="button"
                      onClick={() => handleToggleListingBlock(item.id)}
                      className={`btn btn-sm ${
                        item.is_blocked ? "btn-secondary" : "btn-danger"
                      }`}
                    >
                      {item.is_blocked ? "Atblokuoti" : "Blokuoti"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>El. paštas</th>
                <th>Vaidmuo</th>
                <th>Būsena</th>
                <th>Veiksmai</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isSelf = Number(u.id) === Number(user.id);
                return (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.email}</strong>
                    </td>
                    <td>
                      <span className="badge">{u.role}</span>
                    </td>
                    <td>
                      {u.is_blocked ? (
                        <span className="badge badge-danger">Užblokuotas</span>
                      ) : (
                        <span className="badge badge-success">Aktyvus</span>
                      )}
                    </td>
                    <td>
                      {isSelf ? (
                        <span className="subtitle">Jūsų paskyra</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleToggleUserBlock(u.id)}
                          className={`btn btn-sm ${
                            u.is_blocked ? "btn-secondary" : "btn-danger"
                          }`}
                        >
                          {u.is_blocked ? "Atblokuoti" : "Blokuoti"}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default AdminPage;
