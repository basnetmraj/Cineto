import Link from "next/link";
import Image from "next/image";
import { Star } from "lucide-react";

// ============================================================
// Poster card used across Trending / For You / Browse grids.
// Works for both movies and series (pass type="movie"|"series").
// ============================================================
export default function MovieCard({ id, type = "movie", title, posterUrl, avgRating, year }) {
  const href = `/${type === "series" ? "series" : "movies"}/${id}`;
  return (
    <Link href={href} className="group shrink-0 w-40 md:w-48">
      <div className="relative aspect-[2/3] rounded-lg overflow-hidden bg-obsidian-light shadow-md group-hover:shadow-gold transition-shadow">
        {posterUrl ? (
          <Image
            src={posterUrl}
            alt={title}
            fill
            sizes="200px"
            className="object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slateui text-xs">
            No Poster
          </div>
        )}
        {avgRating > 0 && (
          <div className="absolute top-2 right-2 flex items-center gap-1 bg-obsidian/80 backdrop-blur px-2 py-0.5 rounded-full text-xs font-semibold text-gold">
            <Star size={12} fill="currentColor" />
            {avgRating.toFixed(1)}
          </div>
        )}
      </div>
      <p className="mt-2 text-sm font-medium text-slate-100 line-clamp-1 group-hover:text-gold transition-colors">
        {title}
      </p>
      {year && <p className="text-xs text-slateui">{year}</p>}
    </Link>
  );
}
