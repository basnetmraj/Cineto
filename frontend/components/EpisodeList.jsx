"use client";
// ============================================================
// Season/episode browser for a series detail page — lets a
// logged-in user rate each episode individually (1-10).
// ============================================================
import { useState } from "react";
import RatingStars from "./RatingStars";
import { rateEpisode } from "../lib/api";

export default function EpisodeList({ seasons = [], isLoggedIn }) {
  const [activeSeason, setActiveSeason] = useState(seasons[0]?.season_number ?? 1);
  const season = seasons.find((s) => s.season_number === activeSeason);

  const handleRate = async (episodeId, rating) => {
    try {
      await rateEpisode(episodeId, rating);
    } catch (err) {
      console.error("Failed to rate episode:", err);
    }
  };

  return (
    <div className="mt-8">
      {/* Season tabs */}
      <div className="flex gap-2 overflow-x-auto mb-6">
        {seasons.map((s) => (
          <button
            key={s.season_number}
            onClick={() => setActiveSeason(s.season_number)}
            className={`px-4 py-2 rounded-full text-sm whitespace-nowrap transition-colors ${
              activeSeason === s.season_number
                ? "bg-gold text-obsidian font-semibold"
                : "bg-obsidian-light text-slateui-light hover:bg-obsidian-lighter"
            }`}
          >
            Season {s.season_number}
          </button>
        ))}
      </div>

      {/* Episode list */}
      <div className="space-y-4">
        {season?.episodes?.map((ep) => (
          <div
            key={ep.id}
            className="flex flex-col md:flex-row gap-4 bg-obsidian-light rounded-lg p-4"
          >
            <div className="flex-1">
              <h4 className="font-semibold text-slate-100">
                E{ep.episode_number}. {ep.title}
              </h4>
              <p className="text-sm text-slateui mt-1 line-clamp-2">{ep.overview}</p>
            </div>
            <div className="shrink-0">
              <RatingStars
                value={ep.user_rating || 0}
                disabled={!isLoggedIn}
                size="sm"
                onRate={(r) => handleRate(ep.id, r)}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
