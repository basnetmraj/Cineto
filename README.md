# 🎬 Cineto — Cinema Without Limits

A full-stack movie & series discovery platform covering Nepal, Bollywood, Hollywood, and every country worldwide, with AI-personalized recommendations.

---

## 1. Project Structure

```
cineto/
├── frontend/                  # Next.js (React + Tailwind CSS)
│   ├── app/
│   │   ├── layout.js          # Root layout (Navbar, Footer, fonts)
│   │   ├── page.js            # Home page (Hero + Trending + For You)
│   │   ├── globals.css        # Tailwind + design tokens
│   │   ├── browse/page.js     # Browse by country/genre/year/rating
│   │   ├── movies/[id]/page.js
│   │   ├── series/[id]/page.js
│   │   ├── login/page.js      # Google / Facebook / WhatsApp OTP
│   │   └── admin/page.js      # Admin dashboard
│   ├── components/
│   │   ├── Navbar.jsx
│   │   ├── Footer.jsx
│   │   ├── HeroBanner.jsx
│   │   ├── MovieCard.jsx
│   │   ├── RecommendationRow.jsx
│   │   ├── RatingStars.jsx
│   │   ├── EpisodeList.jsx
│   │   └── CountryFilter.jsx
│   ├── lib/
│   │   ├── supabaseClient.js  # Supabase JS client (auth session)
│   │   └── api.js             # Wrapper around FastAPI backend
│   ├── package.json
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── next.config.js
│
├── backend/                   # FastAPI (Python)
│   ├── main.py                # App entrypoint, CORS, router mounting
│   ├── requirements.txt
│   └── app/
│       ├── config.py          # Env settings (Pydantic BaseSettings)
│       ├── database.py        # Supabase/Postgres connection (SQLAlchemy)
│       ├── models.py          # SQLAlchemy ORM models
│       ├── schemas.py         # Pydantic request/response schemas
│       ├── routers/
│       │   ├── auth.py            # Google/Facebook OAuth + WhatsApp OTP
│       │   ├── countries.py       # Country list & filters
│       │   ├── movies.py          # Movie CRUD + TMDB sync
│       │   ├── series.py          # Series/seasons/episodes CRUD
│       │   ├── ratings.py         # Movie/series/episode ratings
│       │   ├── recommendations.py # AI rec endpoints
│       │   └── admin.py           # Admin-only management + analytics
│       ├── services/
│       │   └── tmdb_service.py    # TMDB API client
│       └── ml/
│           ├── hybrid_recommender.py  # SVD + KNN + LightGBM hybrid engine
│           └── train_model.py         # Offline training script
│
├── database/
│   └── schema.sql             # Full Supabase/Postgres schema (DDL)
│
├── .env.example                # Root example (copy into frontend/backend)
└── README.md                   # You are here
```

---

## 2. Prerequisites

- Node.js 18+
- Python 3.10+
- A free [Supabase](https://supabase.com) project (Postgres + Auth storage)
- A free [TMDB](https://www.themoviedb.org/settings/api) API key
- Google OAuth Client ID/Secret ([console.cloud.google.com](https://console.cloud.google.com))
- Facebook App ID/Secret ([developers.facebook.com](https://developers.facebook.com))
- A WhatsApp OTP provider (e.g. Twilio WhatsApp API, Gupshup, or MSG91) — any provider works, `auth.py` has a pluggable `send_whatsapp_otp()` function

---

## 3. Setup Guide

### Step 1 — Clone & configure environment variables

Copy `.env.example` to `backend/.env` and `frontend/.env.local`, then fill in real values:

```bash
cp .env.example backend/.env
cp .env.example frontend/.env.local
```

### Step 2 — Create the database schema

1. Open your Supabase project → SQL Editor.
2. Paste and run the full contents of `database/schema.sql`.
3. This creates all 9 tables (`countries`, `users`, `movies`, `series`, `seasons`, `episodes`, `movie_ratings`, `series_ratings`, `episode_ratings`) plus indexes, RLS policies, and seed data for `countries`.

### Step 3 — Backend (FastAPI)

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Backend runs at `http://localhost:8000` — interactive docs at `http://localhost:8000/docs`.

### Step 4 — (Optional) Train the recommendation model

Run once you have ratings data (or seed some sample ratings first):

```bash
cd backend
python -m app.ml.train_model
```

This trains the SVD + KNN + LightGBM hybrid model and saves artifacts to `backend/app/ml/artifacts/`. The `recommendations.py` router will fall back to a "Trending / Top Rated" cold-start strategy until a model exists.

### Step 5 — Frontend (Next.js)

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:3000`.

### Step 6 — Sync content from TMDB (Admin)

Log in as an admin user, go to `/admin`, and use "Sync from TMDB" to pull movies/series/episodes for any country/genre — this calls `POST /api/admin/sync-tmdb` on the backend.

---

## 4. Run Instructions (Quick Reference)

| Service   | Command                                   | URL                          |
|-----------|--------------------------------------------|-------------------------------|
| Frontend  | `cd frontend && npm run dev`               | http://localhost:3000        |
| Backend   | `cd backend && uvicorn main:app --reload`  | http://localhost:8000        |
| API Docs  | —                                           | http://localhost:8000/docs   |
| Database  | Supabase Dashboard                          | https://app.supabase.com     |

---

## 5. Design System

| Token              | Value      | Usage                          |
|---------------------|-----------|----------------------------------|
| `--color-bg`         | `#0F172A` (Deep Obsidian) | App background |
| `--color-primary`    | `#F59E0B` (Cinematic Gold) | Highlights, active states, ratings |
| `--color-accent`     | `#E11D48` (Electric Crimson) | CTAs, rating badges |
| `--color-muted`      | `#64748B` (Muted Slate) | Secondary text, borders |
| Font                 | `Inter` (via `next/font/google`) | All UI text |

---

## 6. Notes on the AI Engine

`hybrid_recommender.py` blends three signals:

1. **SVD (Surprise library)** — collaborative filtering on the user–item rating matrix (movies + series treated as items).
2. **KNN (Scikit-learn)** — item-item similarity for "More Like This" using genre/country/cast feature vectors.
3. **LightGBM** — a ranking layer trained on engineered features (user avg rating, item popularity, genre match, recency) to re-rank the SVD+KNN candidate pool — this is what powers the personalized "For You" ordering.

Guests never hit the personalized path — they only see `Trending` and `Top Rated`, computed straight from aggregate ratings (no per-user model needed).

---

## 7. Security Notes

- Row Level Security (RLS) is enabled on all rating tables — a user can only insert/update/delete **their own** ratings (see `schema.sql`).
- Admin routes are protected by a `role = 'admin'` check in `app/routers/admin.py` (dependency `require_admin`).
- Guests get a signed but scope-limited JWT (read-only) so the same API can serve both guest and authenticated traffic.





