import { useEffect, useState } from 'react';
import { apiRequest } from './api';

function App() {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/health')
      .then((data) => setHealth(data))
      .catch(() =>
        setError('Nepavyko pasiekti serverio. Patikrink, ar server/ aplanke paleista npm run dev.')
      );
  }, []);

  return (
    <div className="app-shell">
      <header className="navbar">
        <div className="container navbar-inner">
          <div className="logo">
            <span className="logo-dot" />
            Skelbimų aplikacija
          </div>
          <span className="pill">1 žingsnis: Paruoštas karkasas</span>
        </div>
      </header>

      <main className="container main-content">
        <section className="card">
          <h1>Pradinė struktūra ir duomenų bazė paruošta</h1>

          {error && <p className="alert error">{error}</p>}

          {!health && !error && <p className="info-text">Tikrinamas ryšys su serveriu...</p>}

          {health && (
            <>
              <p className="alert success">{health.message}</p>
              <div className="stats-grid">
                <div className="stat-box">
                  <span className="stat-label">Vartotojai</span>
                  <strong className="stat-value">{health.counts.users}</strong>
                </div>
                <div className="stat-box">
                  <span className="stat-label">Kategorijos</span>
                  <strong className="stat-value">{health.counts.categories}</strong>
                </div>
                <div className="stat-box">
                  <span className="stat-label">Skelbimai</span>
                  <strong className="stat-value">{health.counts.listings}</strong>
                </div>
                <div className="stat-box">
                  <span className="stat-label">Komentarai</span>
                  <strong className="stat-value">{health.counts.comments}</strong>
                </div>
                <div className="stat-box">
                  <span className="stat-label">Patikę</span>
                  <strong className="stat-value">{health.counts.favorites}</strong>
                </div>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
