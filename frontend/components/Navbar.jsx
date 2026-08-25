"use client";
// ============================================================
// Top navigation bar — logo, search, country/genre nav links,
// and auth state (Login button vs. user avatar + logout).
// ============================================================
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Menu, X, Film } from "lucide-react";
import { supabase, signOut } from "../lib/supabaseClient";

export default function Navbar() {
  const [user, setUser] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data?.session?.user ?? null));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    router.push(`/browse?q=${encodeURIComponent(trimmed)}`);
    setMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 bg-obsidian/90 backdrop-blur-md border-b border-obsidian-lighter">
      <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <Film className="text-gold" size={26} />
          <span className="text-xl font-bold brand-gradient">Cineto</span>
        </Link>

        {/* Desktop nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm text-slateui-light">
          <Link href="/browse" className="hover:text-gold transition-colors">Browse</Link>
          <Link href="/browse?type=movie" className="hover:text-gold transition-colors">Movies</Link>
          <Link href="/browse?type=series" className="hover:text-gold transition-colors">Series</Link>
          <Link href="/browse?sort=top_rated" className="hover:text-gold transition-colors">Top Rated</Link>
          <Link href="/community" className="hover:text-gold transition-colors">Screening Room</Link>
          <Link href="/marquee" className="hover:text-gold transition-colors">The Marquee</Link>
        </nav>

        {/* Search */}
        <form
          onSubmit={handleSearch}
          className="hidden md:flex items-center flex-1 max-w-sm bg-obsidian-light rounded-full px-3 py-1.5"
        >
          <button type="submit" aria-label="Search" className="text-slateui hover:text-gold transition-colors">
            <Search size={16} />
          </button>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search movies, series..."
            className="bg-transparent outline-none px-2 text-sm w-full placeholder:text-slateui"
          />
        </form>

        {/* Auth */}
        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <img
                src={user.user_metadata?.avatar_url || "/avatar-placeholder.png"}
                alt="avatar"
                className="w-8 h-8 rounded-full border border-gold/50"
              />
              <button
                onClick={() => signOut()}
                className="text-xs text-slateui hover:text-crimson"
              >
                Sign out
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="bg-gold hover:bg-gold-light text-obsidian font-semibold text-sm px-4 py-2 rounded-full transition-colors"
            >
              Sign In
            </Link>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button className="md:hidden text-slateui-light" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden px-4 pb-4 flex flex-col gap-3 text-sm text-slateui-light border-t border-obsidian-lighter">
          <form onSubmit={handleSearch} className="flex items-center bg-obsidian-light rounded-full px-3 py-2 mt-3">
            <button type="submit" aria-label="Search" className="text-slateui">
              <Search size={16} />
            </button>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search movies, series..."
              className="bg-transparent outline-none px-2 text-sm w-full placeholder:text-slateui"
            />
          </form>
          <Link href="/browse" onClick={() => setMenuOpen(false)}>Browse</Link>
          <Link href="/browse?type=movie" onClick={() => setMenuOpen(false)}>Movies</Link>
          <Link href="/browse?type=series" onClick={() => setMenuOpen(false)}>Series</Link>
          <Link href="/browse?sort=top_rated" onClick={() => setMenuOpen(false)}>Top Rated</Link>
          <Link href="/community" onClick={() => setMenuOpen(false)}>Screening Room</Link>
          <Link href="/marquee" onClick={() => setMenuOpen(false)}>The Marquee</Link>
          {user ? (
            <button onClick={() => signOut()} className="text-left text-crimson">Sign out</button>
          ) : (
            <Link href="/login" className="text-gold font-semibold">Sign In</Link>
          )}
        </div>
      )}
    </header>
  );
}
