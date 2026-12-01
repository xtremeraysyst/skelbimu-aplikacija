import { useEffect, useState } from "react";
import { Link, Route, Routes, useNavigate } from "react-router-dom";
import { apiRequest } from "./api";
import HomePage from "./pages/HomePage";
import AuthPage from "./pages/AuthPage";
import ListingDetailPage from "./pages/ListingDetailPage";
import ListingFormPage from "./pages/ListingFormPage";
import DashboardPage from "./pages/DashboardPage";
import AdminPage from "./pages/AdminPage";

function App() {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setAuthChecked(true);
      return;
    }

    apiRequest("/auth/me")
      .then((data) => setUser(data.user))
      .catch(() => {
        localStorage.removeItem("token");
        setUser(null);
      })
      .finally(() => setAuthChecked(true));
  }, []);

  function handleAuthSuccess(token, loggedInUser) {
    localStorage.setItem("token", token);
    setUser(loggedInUser);
  }

  async function handleLogout() {
    try {
      await apiRequest("/auth/logout", { method: "POST" });
    } catch {
      // Ištriname žetoną naršyklėje
    }
    localStorage.removeItem("token");
    setUser(null);
    navigate("/");
  }

  if (!authChecked) {
    return (
      <div className="container">
        <p className="info-text">Kraunama...</p>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="navbar">
        <div className="container navbar-inner">
          <Link to="/" className="logo">
            <span className="logo-dot" />
            Skelbimų aplikacija
          </Link>

          <nav className="nav">
            <Link to="/" className="nav-link">
              Skelbimai
            </Link>

            {user ? (
              <>
                <Link to="/dashboard" className="nav-link">
                  Mano sritis
                </Link>
                {user.role === "admin" && (
                  <Link to="/admin" className="nav-link nav-admin">
                    Administravimas
                  </Link>
                )}
                <Link to="/create" className="btn btn-primary btn-sm">
                  + Naujas
                </Link>
                <span className="user-email">{user.email}</span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn btn-outline btn-sm"
                >
                  Atsijungti
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="nav-link">
                  Prisijungti
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Registruotis
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="container main-content">
        <Routes>
          <Route path="/" element={<HomePage user={user} />} />
          <Route
            path="/login"
            element={
              <AuthPage mode="login" onAuthSuccess={handleAuthSuccess} />
            }
          />
          <Route
            path="/register"
            element={
              <AuthPage mode="register" onAuthSuccess={handleAuthSuccess} />
            }
          />
          <Route
            path="/listings/:id"
            element={<ListingDetailPage user={user} />}
          />
          <Route path="/create" element={<ListingFormPage user={user} />} />
          <Route path="/edit/:id" element={<ListingFormPage user={user} />} />
          <Route path="/dashboard" element={<DashboardPage user={user} />} />
          <Route path="/admin" element={<AdminPage user={user} />} />
        </Routes>
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <span>Skelbimų interneto aplikacija</span>
          <span>Node.js · SQLite · React SPA</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
