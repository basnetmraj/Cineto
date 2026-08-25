"use client";
// ============================================================
// 1-10 rating control. Renders as ten selectable "bars" rather
// than 5 stars, since Cineto ratings are a 1-10 scale.
// Guests see it disabled with a "Sign in to rate" prompt.
// ============================================================
import { useState } from "react";
import { Star } from "lucide-react";

export default function RatingStars({ value = 0, onRate, disabled = false, size = "md" }) {
  const [hover, setHover] = useState(0);
  const display = hover || value;
  const barHeight = size === "sm" ? "h-4" : "h-6";

  if (disabled) {
    return (
      <div className="flex items-center gap-2 text-slateui text-xs">
        <Star size={16} className="text-slateui" />
        <span>Sign in to rate this title</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            aria-label={`Rate ${n} out of 10`}
            onMouseEnter={() => setHover(n)}
            onClick={() => onRate?.(n)}
            className={`w-3 ${barHeight} rounded-sm transition-colors ${
              n <= display ? "bg-gold" : "bg-obsidian-lighter"
            }`}
          />
        ))}
      </div>
      <span className="text-gold font-semibold text-sm w-8">{display || "-"}/10</span>
    </div>
  );
}
