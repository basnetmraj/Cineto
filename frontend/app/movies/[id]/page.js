// ============================================================
// Movie detail page — poster, overview, rating control,
// "More Like This" recommendation row.
// ============================================================
"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import RatingStars from "../../../components/RatingStars";
import RecommendationRow from "../../../components/RecommendationRow";
import { Film } from "lucide-react";
import { supabase } from "../../../lib/supabaseClient";
import { getMovie, rateMovie, getMoreLikeThis } from "../../../lib/api";

export default function MoviePage({ params }) {
  const { id } = params;
  const [movie, setMovie] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [user, setUser] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data?.session?.user ?? null));
  }, []);

  useEffect(() => {
    getMovie(id).then(setMovie).catch(() => setMovie(null));
    getMoreLikeThis("movie", id).then(setSimilar).catch(() => setSimilar([]));
  }, [id]);

  const handleRate = async (rating) => {
    try {
      await rateMovie(id, rating);
      setMovie((m) => ({ ...m, user_rating: rating }));
    } catch (err) {
      console.error(err);
    }
  };

  if (!movie) return <div className="max-w-7xl mx-auto px-4 py-16 text-slateui">Loading...</div>;

  return (
    <div>
      <div className="relative w-full h-[45vh] md:h-[55vh] bg-obsidian-light">
        {movie.backdrop_url ? (
          <Image src={movie.backdrop_url} alt={movie.title} fill className="object-cover" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-obsidian-light to-obsidian">
            <Film size={48} className="text-slateui opacity-30" />
          </div>
        )}
        <div className="absolute inset-0 bg-hero-gradient" />
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 -mt-24 relative z-10 flex flex-col md:flex-row gap-8">
        <div className="w-40 md:w-56 shrink-0 rounded-lg overflow-hidden shadow-gold bg-obsidian-light aspect-[2/3] flex items-center justify-center">
          {movie.poster_url ? (
            <Image src={movie.poster_url} alt={movie.title} width={300} height={450} className="w-full h-auto" />
          ) : (
            <Film size={32} className="text-slateui opacity-30" />
          )}
        </div>

        <div className="flex-1 pt-4">
          <h1 className="text-2xl md:text-4xl font-extrabold">{movie.title}</h1>
          <p className="text-slateui text-sm mt-1">
            {movie.release_date?.slice(0, 4)} • {movie.runtime_minutes} min • {movie.genres?.join(", ")}
          </p>
          <p className="mt-4 text-slate-200 max-w-2xl">{movie.overview}</p>

          <div className="mt-6 flex items-center gap-4">
            <span className="text-gold font-bold text-lg">
              ★ {movie.avg_rating?.toFixed(1)}/10
            </span>
            <span className="text-slateui text-sm">({movie.rating_count} ratings)</span>
          </div>

          <div className="mt-4">
            <RatingStars value={movie.user_rating || 0} disabled={!user} onRate={handleRate} />
          </div>
        </div>
      </div>

      <RecommendationRow title="More Like This" items={similar} />
    </div>
  );
}
