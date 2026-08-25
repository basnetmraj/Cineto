import Image from "next/image";
import Link from "next/link";
import { Play, Info, Film } from "lucide-react";

// ============================================================
// Full-bleed hero banner for the home page featured title.
// Falls back to a plain gradient background if the title has
// no backdrop image (common for very new/upcoming releases
// TMDB hasn't fully populated yet).
// ============================================================
export default function HeroBanner({ item }) {
  if (!item) return null;

  return (
    <div className="relative w-full h-[60vh] md:h-[75vh] bg-obsidian-light">
      {item.backdrop_url ? (
        <Image
          src={item.backdrop_url}
          alt={item.title}
          fill
          priority
          className="object-cover"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-obsidian-light to-obsidian">
          <Film size={64} className="text-slateui opacity-30" />
        </div>
      )}
      <div className="absolute inset-0 bg-hero-gradient" />
      <div className="absolute bottom-10 left-4 md:left-8 max-w-xl">
        <h1 className="text-3xl md:text-5xl font-extrabold text-white drop-shadow-lg mb-3">
          {item.title}
        </h1>
        <p className="text-slate-200 text-sm md:text-base line-clamp-3 mb-5">
          {item.overview}
        </p>
        <div className="flex gap-3">
          <Link
            href={`/${item.type === "series" ? "series" : "movies"}/${item.id}`}
            className="flex items-center gap-2 bg-gold hover:bg-gold-light text-obsidian font-semibold px-5 py-2.5 rounded-full transition-colors"
          >
            <Play size={18} fill="currentColor" /> View Details
          </Link>
          <button className="flex items-center gap-2 bg-obsidian-light/80 hover:bg-obsidian-light text-white px-5 py-2.5 rounded-full transition-colors">
            <Info size={18} /> More Info
          </button>
        </div>
      </div>
    </div>
  );
}
