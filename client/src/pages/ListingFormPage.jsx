import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { apiRequest, SERVER_URL } from "../api";

function ListingFormPage({ user }) {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;

    async function loadFormData() {
      try {
        const cats = await apiRequest("/categories");
        setCategories(cats);

        if (isEdit) {
          const existing = await apiRequest(`/listings/${id}`);
          if (Number(existing.user_id) !== Number(user.id)) {
            setError("Galite redaguoti tik savo skelbimus.");
            return;
          }
          setTitle(existing.title);
          setCategoryId(String(existing.category_id));
          setDescription(existing.description);
          setPrice(String(existing.price));
          if (existing.image_url) {
            setPreviewUrl(`${SERVER_URL}${existing.image_url}`);
          }
        } else if (cats.length > 0) {
          setCategoryId(String(cats[0].id));
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadFormData();
  }, [id, isEdit, user]);

  // Neprisijungęs vartotojas nukreipiamas į prisijungimą
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  function handleImageChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const parsedPrice = Number(price);

    if (!title.trim() || !description.trim()) {
      setError("Pavadinimas ir aprašymas yra privalomi.");
      return;
    }

    if (!categoryId) {
      setError("Pasirinkite kategoriją.");
      return;
    }

    if (price === "" || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setError("Kaina turi būti korektiškas neneigiamas skaičius.");
      return;
    }

    try {
      setSubmitting(true);

      // Siunčiame per FormData, kad kartu persiųstume ir nuotraukos failą
      const formData = new FormData();
      formData.append("title", title.trim());
      formData.append("category_id", categoryId);
      formData.append("description", description.trim());
      formData.append("price", String(parsedPrice));
      if (imageFile) {
        formData.append("image", imageFile);
      }

      const endpoint = isEdit ? `/listings/${id}` : "/listings";
      const method = isEdit ? "PUT" : "POST";

      const saved = await apiRequest(endpoint, {
        method,
        body: formData,
      });

      navigate(`/listings/${saved.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <p className="info-text">Kraunama forma...</p>;
  }

  return (
    <section className="card form-card">
      <h2>{isEdit ? "Redaguoti skelbimą" : "Naujas skelbimas"}</h2>
      <p className="subtitle">
        Užpildykite skelbimo duomenis ir pridėkite prekės ar paslaugos
        nuotrauką.
      </p>

      {error && <p className="alert error">{error}</p>}

      <form onSubmit={handleSubmit} className="form">
        <label className="field">
          <span>Pavadinimas</span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Pvz., Nešiojamas kompiuteris"
            required
          />
        </label>

        <label className="field">
          <span>Kategorija</span>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            required
          >
            <option value="">-- Pasirinkite kategoriją --</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Aprašymas</span>
          <textarea
            rows="5"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Aprašykite būklę, parametrus, miestą..."
            required
          />
        </label>

        <label className="field">
          <span>Kaina (€)</span>
          <input
            type="number"
            min="0"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="0.00"
            required
          />
        </label>

        <label className="field">
          <span>Nuotrauka (JPG, PNG, WEBP, GIF)</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleImageChange}
          />
          {previewUrl && (
            <img
              src={previewUrl}
              alt="Nuotraukos peržiūra"
              className="image-preview"
            />
          )}
        </label>

        <div className="actions">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting
              ? "Saugoma..."
              : isEdit
                ? "Išsaugoti pakeitimus"
                : "Paskelbti skelbimą"}
          </button>
          <Link
            to={isEdit ? `/listings/${id}` : "/dashboard"}
            className="btn btn-secondary"
          >
            Atšaukti
          </Link>
        </div>
      </form>
    </section>
  );
}

export default ListingFormPage;
