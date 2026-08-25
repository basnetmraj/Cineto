// ============================================================
// Admin dashboard — TMDB sync, content management (list/delete
// movies & series), user management (promote/demote admins),
// and basic analytics. Access is enforced server-side by the
// backend (role='admin'); this page hides itself from
// non-admins for UX only.
// ============================================================
"use client";
import { useEffect, useState } from "react";
import { Trash2, ShieldCheck, ShieldOff } from "lucide-react";
import {
  adminSyncTmdb,
  adminAnalytics,
  adminListMovies,
  adminListSeries,
  adminDeleteMovie,
  adminDeleteSeries,
  adminListUsers,
  adminUpdateUserRole,
} from "../../lib/api";
import { supabase } from "../../lib/supabaseClient";
import AddContentTab from "../../components/AddContentTab";

const COUNTRIES = ["Nepal", "India", "United States", "South Korea", "Japan", "United Kingdom"];
const TABS = ["Sync Content", "Add Content", "Manage Content", "Manage Users"];

export default function AdminPage() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState("Sync Content");
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data?.session?.user ?? null));
    adminAnalytics().then(setAnalytics).catch(() => setAnalytics(null));
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-10">
      <h1 className="text-2xl md:text-3xl font-bold mb-2">Admin Dashboard</h1>
      <p className="text-slateui text-sm mb-6">
        Manage content, sync from TMDB, and manage user roles.
      </p>

      {/* Analytics strip — always visible */}
      {analytics && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Stat label="Total Movies" value={analytics.total_movies} />
          <Stat label="Total Series" value={analytics.total_series} />
          <Stat label="Total Users" value={analytics.total_users} />
          <Stat label="Total Ratings" value={analytics.total_ratings} />
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 mb-6 border-b border-obsidian-lighter">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 ${
              activeTab === tab
                ? "border-gold text-gold"
                : "border-transparent text-slateui hover:text-slateui-light"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "Sync Content" && <SyncTab />}
      {activeTab === "Add Content" && <AddContentTab />}
      {activeTab === "Manage Content" && <ContentTab />}
      {activeTab === "Manage Users" && <UsersTab currentUserId={user?.id} />}
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="bg-obsidian-light rounded-lg p-4 text-center">
      <p className="text-2xl font-bold text-gold">{value ?? "-"}</p>
      <p className="text-xs text-slateui mt-1">{label}</p>
    </div>
  );
}

// ------------------------------------------------------------------
// TAB 1 — Sync content from TMDB
// ------------------------------------------------------------------
function SyncTab() {
  const [country, setCountry] = useState("Nepal");
  const [contentType, setContentType] = useState("movie");
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState(null);

  const handleSync = async () => {
    setSyncing(true);
    setSyncResult(null);
    try {
      const result = await adminSyncTmdb({ country, content_type: contentType });
      setSyncResult(result);
    } catch (e) {
      setSyncResult({ error: e.message });
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="bg-obsidian-light rounded-xl p-6">
      <h2 className="font-semibold text-lg mb-4">Sync Content from TMDB</h2>
      <div className="flex flex-wrap gap-3 items-center">
        <select
          value={country}
          onChange={(e) => setCountry(e.target.value)}
          className="bg-obsidian rounded-full px-4 py-2 text-sm border border-obsidian-lighter"
        >
          {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select
          value={contentType}
          onChange={(e) => setContentType(e.target.value)}
          className="bg-obsidian rounded-full px-4 py-2 text-sm border border-obsidian-lighter"
        >
          <option value="movie">Movies</option>
          <option value="series">Series</option>
        </select>
        <button
          onClick={handleSync}
          disabled={syncing}
          className="bg-gold hover:bg-gold-light text-obsidian font-semibold px-5 py-2 rounded-full disabled:opacity-50"
        >
          {syncing ? "Syncing..." : "Sync from TMDB"}
        </button>
      </div>
      {syncResult && (
        <pre className="mt-4 text-xs bg-obsidian rounded-lg p-4 overflow-x-auto text-slateui-light">
          {JSON.stringify(syncResult, null, 2)}
        </pre>
      )}
    </div>
  );
}

// ------------------------------------------------------------------
// TAB 2 — Manage content (list + delete movies/series)
// ------------------------------------------------------------------
function ContentTab() {
  const [type, setType] = useState("movie");
  const [search, setSearch] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = type === "movie" ? await adminListMovies(search) : await adminListSeries(search);
      setItems(data);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [type]);

  const handleDelete = async (id) => {
    if (!confirm("Delete this title? This cannot be undone.")) return;
    try {
      if (type === "movie") await adminDeleteMovie(id);
      else await adminDeleteSeries(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
    } catch (e) {
      alert(e.message);
    }
  };

  return (
    <div className="bg-obsidian-light rounded-xl p-6">
      <div className="flex flex-wrap gap-3 items-center mb-4">
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="bg-obsidian rounded-full px-4 py-2 text-sm border border-obsidian-lighter"
        >
          <option value="movie">Movies</option>
          <option value="series">Series</option>
        </select>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && load()}
          placeholder="Search by title..."
          className="bg-obsidian rounded-full px-4 py-2 text-sm border border-obsidian-lighter flex-1 min-w-[200px]"
        />
        <button
          onClick={load}
          className="bg-obsidian-lighter hover:bg-slateui-dark text-sm px-4 py-2 rounded-full"
        >
          Search
        </button>
      </div>

      {loading ? (
        <p className="text-slateui text-sm">Loading...</p>
      ) : items.length === 0 ? (
        <p className="text-slateui text-sm">No titles found. Try syncing content first.</p>
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between bg-obsidian rounded-lg px-4 py-3"
            >
              <div className="flex items-center gap-3">
                {item.poster_url && (
                  <img src={item.poster_url} alt={item.title} className="w-8 h-12 object-cover rounded" />
                )}
                <div>
                  <p className="text-sm font-medium">{item.title}</p>
                  <p className="text-xs text-slateui">
                    ★ {item.avg_rating?.toFixed(1)} ({item.rating_count} ratings)
                  </p>
                </div>
              </div>
              <button
                onClick={() => handleDelete(item.id)}
                className="text-crimson hover:text-crimson-light p-2"
                aria-label="Delete"
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------
// TAB 3 — Manage users (promote/demote admin)
// ------------------------------------------------------------------
function UsersTab({ currentUserId }) {
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setUsers(await adminListUsers(search));
    } catch {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const toggleRole = async (u) => {
    const newRole = u.role === "admin" ? "user" : "admin";
    try {
      await adminUpdateUserRole(u.id, newRole);
      setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, role: newRole } : x)));
    } catch (e) {
      alert(e.message);
    }
  };

  return (
    <div className="bg-obsidian-light rounded-xl p-6">
      <div className="flex flex-wrap gap-3 items-center mb-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && load()}
          placeholder="Search by email or name..."
          className="bg-obsidian rounded-full px-4 py-2 text-sm border border-obsidian-lighter flex-1 min-w-[200px]"
        />
        <button
          onClick={load}
          className="bg-obsidian-lighter hover:bg-slateui-dark text-sm px-4 py-2 rounded-full"
        >
          Search
        </button>
      </div>

      {loading ? (
        <p className="text-slateui text-sm">Loading...</p>
      ) : users.length === 0 ? (
        <p className="text-slateui text-sm">No users found.</p>
      ) : (
        <div className="space-y-2">
          {users.map((u) => (
            <div
              key={u.id}
              className="flex items-center justify-between bg-obsidian rounded-lg px-4 py-3"
            >
              <div className="flex items-center gap-3">
                {u.avatar_url && (
                  <img src={u.avatar_url} alt="" className="w-8 h-8 rounded-full" />
                )}
                <div>
                  <p className="text-sm font-medium">{u.display_name || u.email || u.phone}</p>
                  <p className="text-xs text-slateui">
                    {u.email || u.phone} • via {u.auth_provider} •{" "}
                    <span className={u.role === "admin" ? "text-gold" : ""}>{u.role}</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => toggleRole(u)}
                disabled={u.id === currentUserId && u.role === "admin"}
                title={
                  u.id === currentUserId && u.role === "admin"
                    ? "You can't demote yourself"
                    : u.role === "admin"
                    ? "Demote to user"
                    : "Promote to admin"
                }
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border border-obsidian-lighter hover:border-gold disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                {u.role === "admin" ? (
                  <>
                    <ShieldOff size={14} /> Demote
                  </>
                ) : (
                  <>
                    <ShieldCheck size={14} /> Promote
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
