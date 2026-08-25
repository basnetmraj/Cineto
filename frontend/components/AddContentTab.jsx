"use client";
// ============================================================
// Admin "Add Content" tab — lets an admin manually create a
// movie or series with title, director, cast, year, plot, and
// a featured image (uploaded to Supabase Storage). For series,
// after creation the admin can add seasons and, within each
// season, add episodes one by one (or manage the whole series
// without touching episodes at all, if preferred).
// ============================================================
import { useState, useEffect } from "react";
import { Upload, Plus, Trash2, X } from "lucide-react";
import { uploadImage } from "../lib/supabaseClient";
import { getCountries } from "../lib/api";
import {
  adminCreateMovie,
  adminCreateSeries,
  adminListSeasons,
  adminCreateSeason,
  adminDeleteSeason,
  adminListEpisodes,
  adminCreateEpisode,
  adminDeleteEpisode,
} from "../lib/api";

const GENRES = ["Action", "Drama", "Comedy", "Thriller", "Romance", "Horror", "Sci-Fi", "Animation", "Documentary"];

export default function AddContentTab() {
  const [contentType, setContentType] = useState("movie");
  const [createdItem, setCreatedItem] = useState(null); // set after successful create, used to show season/episode UI for series

  return (
    <div className="space-y-6">
      <div className="bg-obsidian-light rounded-xl p-6">
        <div className="flex items-center gap-3 mb-6">
          <h2 className="font-semibold text-lg">Add New Content</h2>
          <div className="flex gap-1 bg-obsidian rounded-full p-1">
            {["movie", "series"].map((t) => (
              <button
                key={t}
                onClick={() => { setContentType(t); setCreatedItem(null); }}
                className={`px-4 py-1.5 rounded-full text-sm capitalize transition-colors ${
                  contentType === t ? "bg-gold text-obsidian font-semibold" : "text-slateui hover:text-slateui-light"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <ContentForm contentType={contentType} onCreated={setCreatedItem} />
      </div>

      {contentType === "series" && createdItem && (
        <SeasonEpisodeManager series={createdItem} />
      )}
    </div>
  );
}

// ------------------------------------------------------------------
// The core create form — shared shape for movie & series, since the
// fields (title, director, cast, year, plot, image) are the same;
// only the date field label and payload target differ.
// ------------------------------------------------------------------
function ContentForm({ contentType, onCreated }) {
  const [title, setTitle] = useState("");
  const [director, setDirector] = useState("");
  const [castInput, setCastInput] = useState("");
  const [year, setYear] = useState("");
  const [genres, setGenres] = useState([]);
  const [countryId, setCountryId] = useState("");
  const [countries, setCountries] = useState([]);
  const [overview, setOverview] = useState("");
  const [posterFile, setPosterFile] = useState(null);
  const [posterPreview, setPosterPreview] = useState(null);
  const [backdropFile, setBackdropFile] = useState(null);
  const [status, setStatus] = useState(""); // series only: Returning Series / Ended / etc.
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    getCountries().then(setCountries).catch(() => setCountries([]));
  }, []);

  const toggleGenre = (g) => {
    setGenres((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]));
  };

  const handlePosterChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPosterFile(file);
    setPosterPreview(URL.createObjectURL(file));
  };

  const resetForm = () => {
    setTitle(""); setDirector(""); setCastInput(""); setYear(""); setGenres([]);
    setCountryId(""); setOverview(""); setPosterFile(null); setPosterPreview(null);
    setBackdropFile(null); setStatus("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(""); setSuccess("");
    if (!title.trim()) { setError("Title is required."); return; }

    setSubmitting(true);
    try {
      let posterUrl = null;
      let backdropUrl = null;
      if (posterFile) posterUrl = await uploadImage(posterFile, "posters");
      if (backdropFile) backdropUrl = await uploadImage(backdropFile, "backdrops");

      const castMembers = castInput.split(",").map((c) => c.trim()).filter(Boolean);

      let created;
      if (contentType === "movie") {
        created = await adminCreateMovie({
          title: title.trim(),
          overview: overview || null,
          poster_url: posterUrl,
          backdrop_url: backdropUrl,
          release_date: year ? `${year}-01-01` : null,
          country_id: countryId ? Number(countryId) : null,
          genres,
          director: director || null,
          cast_members: castMembers,
        });
      } else {
        created = await adminCreateSeries({
          title: title.trim(),
          overview: overview || null,
          poster_url: posterUrl,
          backdrop_url: backdropUrl,
          first_air_date: year ? `${year}-01-01` : null,
          status: status || null,
          country_id: countryId ? Number(countryId) : null,
          genres,
          director: director || null,
          cast_members: castMembers,
        });
      }

      setSuccess(`"${created.title}" created successfully!`);
      onCreated(created);
      if (contentType === "movie") resetForm();
      // For series, keep the form data visible but hand off to season manager below.
    } catch (err) {
      setError(err.message || "Failed to create content.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <p className="text-crimson text-sm bg-crimson/10 rounded-lg px-3 py-2">{error}</p>}
      {success && <p className="text-gold text-sm bg-gold/10 rounded-lg px-3 py-2">{success}</p>}

      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <label className="text-xs text-slateui block mb-1">Title *</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={contentType === "movie" ? "e.g. Inception" : "e.g. Stranger Things"}
            className="w-full bg-obsidian rounded-lg px-3 py-2 text-sm border border-obsidian-lighter focus:border-gold outline-none"
          />
        </div>
        <div>
          <label className="text-xs text-slateui block mb-1">Director</label>
          <input
            value={director}
            onChange={(e) => setDirector(e.target.value)}
            placeholder="e.g. Christopher Nolan"
            className="w-full bg-obsidian rounded-lg px-3 py-2 text-sm border border-obsidian-lighter focus:border-gold outline-none"
          />
        </div>
      </div>

      <div>
        <label className="text-xs text-slateui block mb-1">Cast (comma-separated)</label>
        <input
          value={castInput}
          onChange={(e) => setCastInput(e.target.value)}
          placeholder="e.g. Leonardo DiCaprio, Joseph Gordon-Levitt, Elliot Page"
          className="w-full bg-obsidian rounded-lg px-3 py-2 text-sm border border-obsidian-lighter focus:border-gold outline-none"
        />
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <div>
          <label className="text-xs text-slateui block mb-1">
            {contentType === "movie" ? "Release Year" : "First Air Year"}
          </label>
          <input
            type="number"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            placeholder="2026"
            className="w-full bg-obsidian rounded-lg px-3 py-2 text-sm border border-obsidian-lighter focus:border-gold outline-none"
          />
        </div>
        <div>
          <label className="text-xs text-slateui block mb-1">Country</label>
          <select
            value={countryId}
            onChange={(e) => setCountryId(e.target.value)}
            className="w-full bg-obsidian rounded-lg px-3 py-2 text-sm border border-obsidian-lighter focus:border-gold outline-none"
          >
            <option value="">— None —</option>
            {countries.map((c) => (
              <option key={c.id} value={c.id}>{c.flag_emoji} {c.name}</option>
            ))}
          </select>
        </div>
        {contentType === "series" && (
          <div>
            <label className="text-xs text-slateui block mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full bg-obsidian rounded-lg px-3 py-2 text-sm border border-obsidian-lighter focus:border-gold outline-none"
            >
              <option value="">— None —</option>
              <option value="Returning Series">Returning Series</option>
              <option value="Ended">Ended</option>
              <option value="Canceled">Canceled</option>
            </select>
          </div>
        )}
      </div>

      <div>
        <label className="text-xs text-slateui block mb-1">Genres</label>
        <div className="flex flex-wrap gap-2">
          {GENRES.map((g) => (
            <button
              type="button"
              key={g}
              onClick={() => toggleGenre(g)}
              className={`px-3 py-1 rounded-full text-xs transition-colors ${
                genres.includes(g)
                  ? "bg-gold text-obsidian font-semibold"
                  : "bg-obsidian text-slateui border border-obsidian-lighter hover:border-gold"
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="text-xs text-slateui block mb-1">Short Plot</label>
        <textarea
          value={overview}
          onChange={(e) => setOverview(e.target.value)}
          rows={3}
          placeholder="A brief synopsis..."
          className="w-full bg-obsidian rounded-lg px-3 py-2 text-sm border border-obsidian-lighter focus:border-gold outline-none resize-none"
        />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <label className="text-xs text-slateui block mb-1">Featured Image (Poster) *</label>
          <label className="flex items-center gap-2 bg-obsidian rounded-lg px-3 py-2 text-sm border border-dashed border-obsidian-lighter hover:border-gold cursor-pointer">
            <Upload size={16} className="text-slateui" />
            <span className="text-slateui">{posterFile ? posterFile.name : "Choose an image..."}</span>
            <input type="file" accept="image/*" onChange={handlePosterChange} className="hidden" />
          </label>
          {posterPreview && (
            <img src={posterPreview} alt="Preview" className="mt-2 w-24 h-36 object-cover rounded-lg" />
          )}
        </div>
        <div>
          <label className="text-xs text-slateui block mb-1">Backdrop Image (optional)</label>
          <label className="flex items-center gap-2 bg-obsidian rounded-lg px-3 py-2 text-sm border border-dashed border-obsidian-lighter hover:border-gold cursor-pointer">
            <Upload size={16} className="text-slateui" />
            <span className="text-slateui">{backdropFile ? backdropFile.name : "Choose an image..."}</span>
            <input type="file" accept="image/*" onChange={(e) => setBackdropFile(e.target.files?.[0] || null)} className="hidden" />
          </label>
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="bg-gold hover:bg-gold-light text-obsidian font-semibold px-6 py-2.5 rounded-full disabled:opacity-50"
      >
        {submitting ? "Creating..." : `Create ${contentType === "movie" ? "Movie" : "Series"}`}
      </button>
    </form>
  );
}

// ------------------------------------------------------------------
// Season/episode manager — appears once a series has been created.
// Lets the admin add seasons, then add episodes one by one within
// each season, or skip episodes entirely and just manage the series
// as a whole (episodes are entirely optional).
// ------------------------------------------------------------------
function SeasonEpisodeManager({ series }) {
  const [seasons, setSeasons] = useState([]);
  const [newSeasonNumber, setNewSeasonNumber] = useState("");
  const [activeSeasonId, setActiveSeasonId] = useState(null);

  const loadSeasons = () => {
    adminListSeasons(series.id).then(setSeasons).catch(() => setSeasons([]));
  };

  useEffect(() => { loadSeasons(); }, [series.id]);

  const handleAddSeason = async (e) => {
    e.preventDefault();
    if (!newSeasonNumber) return;
    try {
      await adminCreateSeason(series.id, { season_number: Number(newSeasonNumber) });
      setNewSeasonNumber("");
      loadSeasons();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteSeason = async (seasonId) => {
    if (!confirm("Delete this season and all its episodes?")) return;
    await adminDeleteSeason(seasonId);
    loadSeasons();
    if (activeSeasonId === seasonId) setActiveSeasonId(null);
  };

  return (
    <div className="bg-obsidian-light rounded-xl p-6">
      <h3 className="font-semibold text-lg mb-1">Seasons & Episodes</h3>
      <p className="text-xs text-slateui mb-4">
        For <span className="text-gold">{series.title}</span> — add seasons, then optionally add episodes one by one within each season.
      </p>

      <form onSubmit={handleAddSeason} className="flex gap-2 mb-4">
        <input
          type="number"
          value={newSeasonNumber}
          onChange={(e) => setNewSeasonNumber(e.target.value)}
          placeholder="Season number (e.g. 1)"
          className="bg-obsidian rounded-lg px-3 py-2 text-sm border border-obsidian-lighter focus:border-gold outline-none w-48"
        />
        <button
          type="submit"
          className="flex items-center gap-1 bg-gold hover:bg-gold-light text-obsidian font-semibold px-4 py-2 rounded-lg text-sm"
        >
          <Plus size={16} /> Add Season
        </button>
      </form>

      {seasons.length === 0 ? (
        <p className="text-slateui text-sm">No seasons yet. Add one above.</p>
      ) : (
        <div className="space-y-2">
          {seasons.map((s) => (
            <div key={s.id} className="bg-obsidian rounded-lg">
              <div className="flex items-center justify-between px-4 py-3">
                <button
                  onClick={() => setActiveSeasonId(activeSeasonId === s.id ? null : s.id)}
                  className="text-sm font-medium hover:text-gold"
                >
                  Season {s.season_number} {activeSeasonId === s.id ? "▲" : "▼"}
                </button>
                <button onClick={() => handleDeleteSeason(s.id)} className="text-crimson hover:text-crimson-light">
                  <Trash2 size={16} />
                </button>
              </div>
              {activeSeasonId === s.id && <EpisodeManager season={s} />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function EpisodeManager({ season }) {
  const [episodes, setEpisodes] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [epNumber, setEpNumber] = useState("");
  const [epTitle, setEpTitle] = useState("");
  const [epOverview, setEpOverview] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadEpisodes = () => {
    adminListEpisodes(season.id).then(setEpisodes).catch(() => setEpisodes([]));
  };

  useEffect(() => { loadEpisodes(); }, [season.id]);

  const handleAddEpisode = async (e) => {
    e.preventDefault();
    if (!epNumber) return;
    setSubmitting(true);
    try {
      await adminCreateEpisode(season.id, {
        episode_number: Number(epNumber),
        title: epTitle || null,
        overview: epOverview || null,
      });
      setEpNumber(""); setEpTitle(""); setEpOverview(""); setShowForm(false);
      loadEpisodes();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEpisode = async (id) => {
    if (!confirm("Delete this episode?")) return;
    await adminDeleteEpisode(id);
    loadEpisodes();
  };

  return (
    <div className="px-4 pb-4 border-t border-obsidian-lighter pt-3">
      {episodes.length === 0 ? (
        <p className="text-xs text-slateui mb-3">No episodes added yet for this season.</p>
      ) : (
        <div className="space-y-2 mb-3">
          {episodes.map((ep) => (
            <div key={ep.id} className="flex items-center justify-between bg-obsidian-light rounded-lg px-3 py-2">
              <span className="text-sm">
                E{ep.episode_number}. {ep.title || <span className="text-slateui italic">Untitled</span>}
              </span>
              <button onClick={() => handleDeleteEpisode(ep.id)} className="text-crimson hover:text-crimson-light">
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {showForm ? (
        <form onSubmit={handleAddEpisode} className="space-y-2 bg-obsidian-light rounded-lg p-3">
          <div className="flex gap-2">
            <input
              type="number"
              value={epNumber}
              onChange={(e) => setEpNumber(e.target.value)}
              placeholder="Ep #"
              className="w-20 bg-obsidian rounded px-2 py-1.5 text-sm border border-obsidian-lighter focus:border-gold outline-none"
            />
            <input
              value={epTitle}
              onChange={(e) => setEpTitle(e.target.value)}
              placeholder="Episode title"
              className="flex-1 bg-obsidian rounded px-2 py-1.5 text-sm border border-obsidian-lighter focus:border-gold outline-none"
            />
          </div>
          <textarea
            value={epOverview}
            onChange={(e) => setEpOverview(e.target.value)}
            placeholder="Episode plot..."
            rows={2}
            className="w-full bg-obsidian rounded px-2 py-1.5 text-sm border border-obsidian-lighter focus:border-gold outline-none resize-none"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="bg-gold hover:bg-gold-light text-obsidian text-xs font-semibold px-3 py-1.5 rounded-full disabled:opacity-50"
            >
              {submitting ? "Adding..." : "Add Episode"}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs text-slateui hover:text-slateui-light px-3 py-1.5"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-1 text-xs text-gold hover:text-gold-light"
        >
          <Plus size={14} /> Add Episode
        </button>
      )}
    </div>
  );
}
