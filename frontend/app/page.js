// ============================================================
// Home page — hero banner + AI recommendation rows
// (For You / Trending / Top Rated). Guests see Trending + Top
// Rated only; logged-in users additionally get "For You".
// ============================================================
"use client";
import { useEffect, useState } from "react";
import HeroBanner from "../components/HeroBanner";
import RecommendationRow from "../components/RecommendationRow";
import { supabase } from "../lib/supabaseClient";
import { getForYou, getTrending, getTopRated, browseContent } from "../lib/api";

export default function HomePage() {
  const [user, setUser] = useState(null);
  const [forYou, setForYou] = useState([]);
  const [trending, setTrending] = useState([]);
  const [topRated, setTopRated] = useState([]);
  const [movies, setMovies] = useState([]);
  const [series, setSeries] = useState([]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data?.session?.user ?? null));
  }, []);

  useEffect(() => {
    getTrending().then(setTrending).catch(() => {});
    getTopRated().then(setTopRated).catch(() => {});
    browseContent({ type: "movie" }).then(setMovies).catch(() => {});
    browseContent({ type: "series" }).then(setSeries).catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      getForYou().then(setForYou).catch(() => {});
    } else {
      setForYou([]);
    }
  }, [user]);

  const featured = trending[0];

  return (
    <div>
      <HeroBanner item={featured} />

      {user && (
        <RecommendationRow
          title="For You"
          subtitle="Personalized by our AI engine"
          items={forYou}
        />
      )}
      <RecommendationRow title="Trending Now" items={trending} />
      <RecommendationRow title="Popular Movies" items={movies} />
      <RecommendationRow title="Popular Series" items={series} />
      <RecommendationRow title="Top Rated" items={topRated} />

      {!user && (
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-10 text-center text-slateui">
          <p>
            <a href="/login" className="text-gold font-semibold hover:underline">
              Sign in
            </a>{" "}
            to rate titles and unlock AI-personalized recommendations built just for you.
          </p>
        </div>
      )}
    </div>
  );
}
