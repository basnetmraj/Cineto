// ============================================================
// Browse page — filter by country, genre, year, rating, and
// free-text title search (?q=...). Works identically for
// guests and users.
// ============================================================
"use client";
import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Search } from "lucide-react";
import MovieCard from "../../components/MovieCard";
import CountryFilter from "../../components/CountryFilter";
import { browseContent } from "../../lib/api";

const GENRES = ["Action", "Drama", "Comedy", "Thriller", "Romance", "Horror", "Sci-Fi", "Animation", "Documentary"];

export default function BrowsePage() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [searchInput, setSearchInput] = useState(searchParams.get("q") || "");
  const [country, setCountry] = useState("");
  const [genre, setGenre] = useState("");
  const [year, setYear] = useState("");
  const [minRating, setMinRating] = useState("");
  const [type, setType] = useState(searchParams.get("type") || "");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  // Keep the search box in sync if the user arrives via the navbar search
  // (which sets ?q=... in the URL) after this page is already mounted.
  useEffect(() => {
    setSearchInput(searchParams.get("q") || "");
  }, [searchParams]);

  const q = searchParams.get("q") || "";

  useEffect(() => {
    setLoading(true);
    browseContent({ q, country, genre, year, min_rating: minRating, type })
      .then(setResults)
      .catch((err) => {
        console.error("Browse request failed:", err);
        setResults([]);
      })
      .finally(() => setLoading(false));
  }, [q, country, genre, year, minRating, type]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    const params = new URLSearchParams(searchParams.toString());
    if (trimmed) params.set("q", trimmed);
    else params.delete("q");
    router.push(`/browse?${params.toString()}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
      <h1 className="text-2xl md:text-3xl font-bold mb-6">
        {q ? `Search results for "${q}"` : "Browse"}
      </h1>

      {/* Search box */}
      <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 bg-obsidian-light rounded-full px-4 py-2.5 mb-6 max-w-md">
        <Search size={18} className="text-slateui" />
        <input
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search by title..."
          className="bg-transparent outline-none text-sm w-full placeholder:text-slateui"
        />
        {searchInput && (
          <button
            type="button"
            onClick={() => {
              setSearchInput("");
              const params = new URLSearchParams(searchParams.toString());
              params.delete("q");
              router.push(`/browse?${params.toString()}`);
            }}
            className="text-slateui hover:text-crimson text-xs"
          >
            Clear
          </button>
        )}
      </form>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-8">
        <CountryFilter selected={country} onChange={setCountry} />

        <select
          value={genre}
          onChange={(e) => setGenre(e.target.value)}
          className="bg-obsidian-light text-sm rounded-full px-4 py-2 border border-obsidian-lighter focus:border-gold outline-none"
        >
          <option value="">All Genres</option>
          {GENRES.map((g) => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>

        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="bg-obsidian-light text-sm rounded-full px-4 py-2 border border-obsidian-lighter focus:border-gold outline-none"
        >
          <option value="">Movies & Series</option>
          <option value="movie">Movies Only</option>
          <option value="series">Series Only</option>
        </select>

        <input
          type="number"
          placeholder="Year"
          value={year}
          onChange={(e) => setYear(e.target.value)}
          className="bg-obsidian-light text-sm rounded-full px-4 py-2 w-24 border border-obsidian-lighter focus:border-gold outline-none"
        />

        <select
          value={minRating}
          onChange={(e) => setMinRating(e.target.value)}
          className="bg-obsidian-light text-sm rounded-full px-4 py-2 border border-obsidian-lighter focus:border-gold outline-none"
        >
          <option value="">Any Rating</option>
          {[9, 8, 7, 6, 5].map((r) => (
            <option key={r} value={r}>{r}+ ⭐</option>
          ))}
        </select>
      </div>

      {/* Results grid */}
      {loading ? (
        <p className="text-slateui">Loading...</p>
      ) : results.length === 0 ? (
        <p className="text-slateui">
          {q ? `No titles match "${q}".` : "No titles match these filters yet."}
        </p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-x-4 gap-y-8">
          {results.map((item) => (
            <MovieCard
              key={`${item.type}-${item.id}`}
              id={item.id}
              type={item.type}
              title={item.title}
              posterUrl={item.poster_url}
              avgRating={item.avg_rating}
              year={item.year}
            />
          ))}
        </div>
      )}
    </div>
  );
}
