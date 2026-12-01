import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest, SERVER_URL } from "../api";

function ListingDetailPage({ user }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [commentText, setCommentText] = useState("");
  const [commentError, setCommentError] = useState("");
  const [sendingComment, setSendingComment] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError("");
    apiRequest(`/listings/${id}`)
      .then((data) => setListing(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id, user]);

  async function handleToggleFavorite() {
    if (!user) {
      navigate("/login");
      return;
    }

    try {
      const result = await apiRequest(`/favorites/${listing.id}/toggle`, {
        method: "POST",
      });
      setListing((prev) => ({ ...prev, is_favorite: result.is_favorite }));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteListing() {
    if (!window.confirm("Ar tikrai norite ištrinti šį skelbimą?")) return;

    try {
      await apiRequest(`/listings/${listing.id}`, { method: "DELETE" });
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAddComment(e) {
    e.preventDefault();
    setCommentError("");

    if (commentText.trim().length < 2) {
      setCommentError("Komentaras turi būti bent 2 simbolių ilgio.");
      return;
    }

    try {
      setSendingComment(true);
      const newComment = await apiRequest("/comments", {
        method: "POST",
        body: JSON.stringify({
          listing_id: listing.id,
          content: commentText.trim(),
        }),
      });

      setListing((prev) => ({
        ...prev,
        comments: [newComment, ...(prev.comments || [])],
      }));
      setCommentText("");
    } catch (err) {
      setCommentError(err.message);
    } finally {
      setSendingComment(false);
    }
  }

  async function handleDeleteComment(commentId) {
    if (!window.confirm("Pašalinti šį komentarą?")) return;

    try {
      await apiRequest(`/comments/${commentId}`, { method: "DELETE" });
      setListing((prev) => ({
        ...prev,
        comments: prev.comments.filter((c) => c.id !== commentId),
      }));
    } catch (err) {
      setCommentError(err.message);
    }
  }

  if (loading) {
    return <p className="info-text">Kraunamas skelbimas...</p>;
  }

  if (error || !listing) {
    return (
      <section className="card">
        <p className="alert error">{error || "Skelbimas nerastas."}</p>
        <div className="actions">
          <Link to="/" className="btn btn-secondary">
            Grįžti į sąrašą
          </Link>
        </div>
      </section>
    );
  }

  const isOwner = user && Number(user.id) === Number(listing.user_id);
  const isAdmin = user && user.role === "admin";

  return (
    <div className="detail-stack">
      <article className="card detail-card">
        {listing.image_url && (
          <img
            src={`${SERVER_URL}${listing.image_url}`}
            alt={listing.title}
            className="detail-image"
          />
        )}

        <div className="detail-header">
          <div>
            <span className="badge">{listing.category_name}</span>
            {listing.is_blocked === 1 && (
              <span className="badge badge-danger">Užblokuotas</span>
            )}
            <h1 className="detail-title">{listing.title}</h1>
          </div>

          <div className="detail-price-box">
            <span className="price price-lg">
              {Number(listing.price).toFixed(2)} €
            </span>
            <button
              type="button"
              onClick={handleToggleFavorite}
              className={`btn btn-outline ${listing.is_favorite ? "star-active-btn" : ""}`}
            >
              {listing.is_favorite ? "★ Patikęs" : "☆ Į patikusius"}
            </button>
          </div>
        </div>

        <p className="description">{listing.description}</p>

        <div className="listing-divider" />

        <div className="listing-meta">
          <span>Autorius: {listing.author_email}</span>
          <span>Paskelbta: {listing.created_at}</span>
        </div>

        <div className="actions">
          <Link to="/" className="btn btn-secondary">
            ← Visi skelbimai
          </Link>

          {isOwner && (
            <>
              <Link to={`/edit/${listing.id}`} className="btn btn-primary">
                Redaguoti
              </Link>
              <button
                type="button"
                onClick={handleDeleteListing}
                className="btn btn-danger"
              >
                Ištrinti
              </button>
            </>
          )}
        </div>
      </article>

      {/* Komentarų sritis */}
      <section className="card">
        <h2>Komentarai ({listing.comments?.length || 0})</h2>

        {user ? (
          <form onSubmit={handleAddComment} className="form">
            {commentError && <p className="alert error">{commentError}</p>}

            <label className="field">
              <span>Užduokite klausimą apie prekę ar paslaugą</span>
              <textarea
                rows="3"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Rašykite komentarą..."
                required
              />
            </label>

            <div>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={sendingComment}
              >
                {sendingComment ? "Siunčiama..." : "Pridėti komentarą"}
              </button>
            </div>
          </form>
        ) : (
          <p className="subtitle">
            Norėdami komentuoti, <Link to="/login">prisijunkite</Link>.
          </p>
        )}

        <div className="comments-list">
          {!listing.comments || listing.comments.length === 0 ? (
            <p className="info-text">Komentarų dar nėra.</p>
          ) : (
            listing.comments.map((comment) => {
              const canDelete =
                isOwner ||
                isAdmin ||
                (user && Number(user.id) === Number(comment.user_id));

              return (
                <div key={comment.id} className="comment-item">
                  <div className="comment-top">
                    <strong>{comment.author_email}</strong>
                    <span className="comment-date">{comment.created_at}</span>
                  </div>
                  <p className="comment-content">{comment.content}</p>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDeleteComment(comment.id)}
                      className="btn-link-danger"
                    >
                      Šalinti komentarą
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}

export default ListingDetailPage;
