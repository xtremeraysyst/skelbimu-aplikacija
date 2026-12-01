import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../api";

function AuthPage({ mode, onAuthSuccess }) {
  const isRegister = mode === "register";
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Įveskite el. paštą ir slaptažodį.");
      return;
    }

    if (isRegister && password.length < 6) {
      setError("Slaptažodis turi būti bent 6 simbolių ilgio.");
      return;
    }

    try {
      setLoading(true);
      const endpoint = isRegister ? "/auth/register" : "/auth/login";
      const data = await apiRequest(endpoint, {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      onAuthSuccess(data.token, data.user);
      navigate(data.user.role === "admin" ? "/admin" : "/");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="card form-card">
      <h2>{isRegister ? "Vartotojo registracija" : "Prisijungimas"}</h2>
      <p className="subtitle">
        {isRegister
          ? "Susikurk paskyrą skelbimams talpinti, komentuoti ir žymėti patikusius."
          : "Prisijunk prie vartotojo arba administratoriaus srities."}
      </p>

      {error && <p className="alert error">{error}</p>}

      <form onSubmit={handleSubmit} className="form">
        <label className="field">
          <span>El. paštas</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="vardas@kitm.lt"
            required
          />
        </label>

        <label className="field">
          <span>Slaptažodis</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={
              isRegister ? "Bent 6 simboliai" : "Įveskite slaptažodį"
            }
            required
          />
        </label>

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading
            ? "Palaukite..."
            : isRegister
              ? "Registruotis"
              : "Prisijungti"}
        </button>
      </form>

      <p className="form-footer">
        {isRegister ? (
          <>
            Jau turite paskyrą? <Link to="/login">Prisijunkite</Link>
          </>
        ) : (
          <>
            Neturite paskyros? <Link to="/register">Užsiregistruokite</Link>
          </>
        )}
      </p>
    </section>
  );
}

export default AuthPage;
