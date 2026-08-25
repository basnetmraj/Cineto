// ============================================================
// Series detail page — overall show rating + per-episode
// ratings via EpisodeList, plus "More Like This" row.
// ============================================================
"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import RatingStars from "../../../components/RatingStars";
import EpisodeList from "../../../components/EpisodeList";
import RecommendationRow from "../../../components/RecommendationRow";
import CommentSection from "../../../components/CommentSection";
import { Film } from "lucide-react";
import { supabase } from "../../../lib/supabaseClient";
import {
  getSeries, rateSeries, getMoreLikeThis,
  getSeriesComments, postSeriesComment, deleteSeriesComment,
} from "../../../lib/api";

export default function SeriesPage({ params }) {
  const { id } = params;
  const [series, setSeries] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [user, setUser] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data?.session?.user ?? null));
  }, []);

  useEffect(() => {
    getSeries(id).then(setSeries).catch(() => setSeries(null));
    getMoreLikeThis("series", id).then(setSimilar).catch(() => setSimilar([]));
  }, [id]);

  const handleRate = async (rating) => {
    try {
      await rateSeries(id, rating);
      setSeries((s) => ({ ...s, user_rating: rating }));
    } catch (err) {
      console.error(err);
    }
  };

  if (!series) return <div className="max-w-7xl mx-auto px-4 py-16 text-slateui">Loading...</div>;

  return (
    <div>
      <div className="relative w-full h-[45vh] md:h-[55vh] bg-obsidian-light">
        {series.backdrop_url ? (
          <Image src={series.backdrop_url} alt={series.title} fill className="object-cover" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-obsidian-light to-obsidian">
            <Film size={48} className="text-slateui opacity-30" />
          </div>
        )}
        <div className="absolute inset-0 bg-hero-gradient" />
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 -mt-24 relative z-10 flex flex-col md:flex-row gap-8">
        <div className="w-40 md:w-56 shrink-0 rounded-lg overflow-hidden shadow-gold bg-obsidian-light aspect-[2/3] flex items-center justify-center">
          {series.poster_url ? (
            <Image src={series.poster_url} alt={series.title} width={300} height={450} className="w-full h-auto" />
          ) : (
            <Film size={32} className="text-slateui opacity-30" />
          )}
        </div>

        <div className="flex-1 pt-4">
          <h1 className="text-2xl md:text-4xl font-extrabold">{series.title}</h1>
          <p className="text-slateui text-sm mt-1">
            {series.first_air_date?.slice(0, 4)} • {series.status} • {series.genres?.join(", ")}
          </p>
          {series.director && (
            <p className="text-sm text-slateui mt-2">
              <span className="text-slate-300">Director:</span> {series.director}
            </p>
          )}
          {series.cast_members?.length > 0 && (
            <p className="text-sm text-slateui mt-1">
              <span className="text-slate-300">Cast:</span> {series.cast_members.join(", ")}
            </p>
          )}
          <p className="mt-4 text-slate-200 max-w-2xl">{series.overview}</p>

          <div className="mt-6 flex items-center gap-4">
            <span className="text-gold font-bold text-lg">★ {series.avg_rating?.toFixed(1)}/10</span>
            <span className="text-slateui text-sm">({series.rating_count} ratings)</span>
          </div>

          <div className="mt-4">
            <p className="text-xs text-slateui mb-1">Rate the whole series</p>
            <RatingStars value={series.user_rating || 0} disabled={!user} onRate={handleRate} />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8">
        <h2 className="text-xl font-bold mt-10">Episodes</h2>
        <EpisodeList seasons={series.seasons || []} isLoggedIn={!!user} />
      </div>

      <RecommendationRow title="More Like This" items={similar} />

      <div className="max-w-7xl mx-auto px-4 md:px-8">
        <CommentSection
          isLoggedIn={!!user}
          fetchComments={() => getSeriesComments(id)}
          postComment={(content) => postSeriesComment(id, content)}
          deleteComment={(commentId) => deleteSeriesComment(commentId)}
        />
      </div>
    </div>
  );
}
