/**
 * Tailwind config — encodes Cineto's brand design tokens
 * (Cinematic Gold, Deep Obsidian, Electric Crimson, Muted Slate)
 * so every component can use semantic class names like
 * bg-obsidian, text-gold, bg-crimson, text-slate-ui.
 */
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: {
          DEFAULT: "#0F172A",
          light: "#1E293B",
          lighter: "#334155",
        },
        gold: {
          DEFAULT: "#F59E0B",
          light: "#FBBF24",
          dark: "#B45309",
        },
        crimson: {
          DEFAULT: "#E11D48",
          light: "#FB7185",
          dark: "#9F1239",
        },
        slateui: {
          DEFAULT: "#64748B",
          light: "#94A3B8",
          dark: "#475569",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      backgroundImage: {
        "hero-gradient":
          "linear-gradient(180deg, rgba(15,23,42,0) 0%, rgba(15,23,42,0.85) 70%, #0F172A 100%)",
      },
      boxShadow: {
        gold: "0 0 20px rgba(245, 158, 11, 0.35)",
      },
    },
  },
  plugins: [],
};
