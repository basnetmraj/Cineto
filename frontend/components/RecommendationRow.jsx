"use client";
// ============================================================
// A horizontally-scrolling row of MovieCards with a section
// heading — used for "For You", "Trending", "Top Rated",
// "More Like This" rows on the home / detail pages.
// Includes left/right arrow buttons that scroll the row by
// roughly one "page" of cards, in addition to normal
// drag/trackpad/shift-scroll support.
// ============================================================
import { useRef, useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import MovieCard from "./MovieCard";

export default function RecommendationRow({ title, subtitle, items = [] }) {
  const scrollRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateArrows = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    updateArrows();
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener("scroll", updateArrows);
    window.addEventListener("resize", updateArrows);
    return () => {
      el.removeEventListener("scroll", updateArrows);
      window.removeEventListener("resize", updateArrows);
    };
  }, [items]);

  const scrollByAmount = (direction) => {
    const el = scrollRef.current;
    if (!el) return;
    // Scroll by roughly 80% of the visible width — feels like "one page" of cards.
    const amount = el.clientWidth * 0.8 * (direction === "left" ? -1 : 1);
    el.scrollBy({ left: amount, behavior: "smooth" });
  };

  if (!items.length) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 md:px-8 py-8">
      <div className="flex items-baseline justify-between mb-4">
        <h2 className="text-xl md:text-2xl font-bold text-slate-100">{title}</h2>
        {subtitle && <span className="text-xs text-slateui">{subtitle}</span>}
      </div>

      <div className="relative group">
        {/* Left arrow */}
        {canScrollLeft && (
          <button
            onClick={() => scrollByAmount("left")}
            aria-label="Scroll left"
            className="absolute left-0 top-0 bottom-0 z-10 w-10 md:w-12 flex items-center justify-center bg-gradient-to-r from-obsidian to-transparent opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <span className="bg-obsidian-light hover:bg-gold hover:text-obsidian rounded-full p-2 shadow-lg transition-colors">
              <ChevronLeft size={20} />
            </span>
          </button>
        )}

        <div ref={scrollRef} className="scroll-row">
          {items.map((item) => (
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

        {/* Right arrow */}
        {canScrollRight && (
          <button
            onClick={() => scrollByAmount("right")}
            aria-label="Scroll right"
            className="absolute right-0 top-0 bottom-0 z-10 w-10 md:w-12 flex items-center justify-center bg-gradient-to-l from-obsidian to-transparent opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <span className="bg-obsidian-light hover:bg-gold hover:text-obsidian rounded-full p-2 shadow-lg transition-colors">
              <ChevronRight size={20} />
            </span>
          </button>
        )}
      </div>
    </section>
  );
}
