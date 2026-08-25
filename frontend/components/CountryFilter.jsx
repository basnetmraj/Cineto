"use client";
// ============================================================
// Dropdown/pill filter for browsing content by country. Fed by
// GET /api/countries which returns the full world list.
// ============================================================
import { useEffect, useState } from "react";
import { getCountries } from "../lib/api";

export default function CountryFilter({ selected, onChange }) {
  const [countries, setCountries] = useState([]);

  useEffect(() => {
    getCountries().then(setCountries).catch(() => setCountries([]));
  }, []);

  return (
    <select
      value={selected || ""}
      onChange={(e) => onChange(e.target.value)}
      className="bg-obsidian-light text-slate-100 text-sm rounded-full px-4 py-2 outline-none border border-obsidian-lighter focus:border-gold"
    >
      <option value="">All Countries 🌍</option>
      {countries.map((c) => (
        <option key={c.id} value={c.id}>
          {c.flag_emoji} {c.name}
        </option>
      ))}
    </select>
  );
}
