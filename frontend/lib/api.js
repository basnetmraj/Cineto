// ============================================================
// Thin wrapper around the FastAPI backend. Every function
// attaches the current Supabase access token (if any) so the
// backend can distinguish guests from logged-in users.
// ============================================================
import { supabase } from "./supabaseClient";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api";

async function authHeaders() {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(await authHeaders()),
    ...(options.headers || {}),
  };
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Request failed: ${res.status}`);
  }
  return res.json();
}

// ---------------- Countries / Browse ----------------
export const getCountries = () => request("/countries");
export const browseContent = (params = {}) => {
  // Only include params that actually have a value — sending empty
  // strings for numeric fields (year, min_rating) causes FastAPI to
  // reject the request with a 422 validation error.
  const cleaned = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== "" && v !== null && v !== undefined)
  );
  const qs = new URLSearchParams(cleaned).toString();
  return request(`/browse?${qs}`);
};

// ---------------- Movies ----------------
export const getMovie = (id) => request(`/movies/${id}`);
export const rateMovie = (movieId, rating) =>
  request(`/ratings/movie/${movieId}`, { method: "POST", body: JSON.stringify({ rating }) });

// ---------------- Series ----------------
export const getSeries = (id) => request(`/series/${id}`);
export const rateSeries = (seriesId, rating) =>
  request(`/ratings/series/${seriesId}`, { method: "POST", body: JSON.stringify({ rating }) });
export const rateEpisode = (episodeId, rating) =>
  request(`/ratings/episode/${episodeId}`, { method: "POST", body: JSON.stringify({ rating }) });

// ---------------- Recommendations ----------------
export const getForYou = () => request("/recommendations/for-you");
export const getTrending = () => request("/recommendations/trending");
export const getTopRated = () => request("/recommendations/top-rated");
export const getMoreLikeThis = (itemType, itemId) =>
  request(`/recommendations/more-like-this?item_type=${itemType}&item_id=${itemId}`);

// ---------------- Admin ----------------
export const adminSyncTmdb = (payload) =>
  request("/admin/sync-tmdb", { method: "POST", body: JSON.stringify(payload) });
export const adminAnalytics = () => request("/admin/analytics");
export const adminListMovies = (search = "") =>
  request(`/admin/movies${search ? `?search=${encodeURIComponent(search)}` : ""}`);
export const adminListSeries = (search = "") =>
  request(`/admin/series${search ? `?search=${encodeURIComponent(search)}` : ""}`);
export const adminDeleteMovie = (id) => request(`/admin/movies/${id}`, { method: "DELETE" });
export const adminDeleteSeries = (id) => request(`/admin/series/${id}`, { method: "DELETE" });
export const adminListUsers = (search = "") =>
  request(`/admin/users${search ? `?search=${encodeURIComponent(search)}` : ""}`);
export const adminUpdateUserRole = (userId, role) =>
  request(`/admin/users/${userId}/role`, { method: "PATCH", body: JSON.stringify({ role }) });

// ---------------- Admin: Manual content creation ----------------
export const adminCreateMovie = (payload) =>
  request("/admin/movies", { method: "POST", body: JSON.stringify(payload) });
export const adminUpdateMovie = (id, payload) =>
  request(`/admin/movies/${id}`, { method: "PATCH", body: JSON.stringify(payload) });

export const adminCreateSeries = (payload) =>
  request("/admin/series", { method: "POST", body: JSON.stringify(payload) });
export const adminUpdateSeries = (id, payload) =>
  request(`/admin/series/${id}`, { method: "PATCH", body: JSON.stringify(payload) });

export const adminListSeasons = (seriesId) => request(`/admin/series/${seriesId}/seasons`);
export const adminCreateSeason = (seriesId, payload) =>
  request(`/admin/series/${seriesId}/seasons`, { method: "POST", body: JSON.stringify(payload) });
export const adminDeleteSeason = (seasonId) =>
  request(`/admin/seasons/${seasonId}`, { method: "DELETE" });

export const adminListEpisodes = (seasonId) => request(`/admin/seasons/${seasonId}/episodes`);
export const adminCreateEpisode = (seasonId, payload) =>
  request(`/admin/seasons/${seasonId}/episodes`, { method: "POST", body: JSON.stringify(payload) });
export const adminUpdateEpisode = (episodeId, payload) =>
  request(`/admin/episodes/${episodeId}`, { method: "PATCH", body: JSON.stringify(payload) });
export const adminDeleteEpisode = (episodeId) =>
  request(`/admin/episodes/${episodeId}`, { method: "DELETE" });

// ---------------- Comments (movie/series) ----------------
export const getMovieComments = (movieId) => request(`/comments/movie/${movieId}`);
export const postMovieComment = (movieId, content) =>
  request(`/comments/movie/${movieId}`, { method: "POST", body: JSON.stringify({ content }) });
export const deleteMovieComment = (commentId) =>
  request(`/comments/movie/${commentId}`, { method: "DELETE" });

export const getSeriesComments = (seriesId) => request(`/comments/series/${seriesId}`);
export const postSeriesComment = (seriesId, content) =>
  request(`/comments/series/${seriesId}`, { method: "POST", body: JSON.stringify({ content }) });
export const deleteSeriesComment = (commentId) =>
  request(`/comments/series/${commentId}`, { method: "DELETE" });

// ---------------- Community ("The Screening Room") ----------------
export const getCommunityPosts = (before) =>
  request(`/community/posts${before ? `?before=${encodeURIComponent(before)}` : ""}`);
export const createCommunityPost = (payload) =>
  request("/community/posts", { method: "POST", body: JSON.stringify(payload) });
export const deleteCommunityPost = (postId) =>
  request(`/community/posts/${postId}`, { method: "DELETE" });
export const reactToPost = (postId, reaction) =>
  request(`/community/posts/${postId}/react`, { method: "POST", body: JSON.stringify({ reaction }) });
export const getPostComments = (postId) => request(`/community/posts/${postId}/comments`);
export const postPostComment = (postId, content) =>
  request(`/community/posts/${postId}/comments`, { method: "POST", body: JSON.stringify({ content }) });
export const deletePostComment = (commentId) =>
  request(`/community/posts/comments/${commentId}`, { method: "DELETE" });

// ---------------- Comments (movies/series) ----------------
export const getMovieComments = (movieId) => request(`/comments/movie/${movieId}`);
export const postMovieComment = (movieId, content) =>
  request(`/comments/movie/${movieId}`, { method: "POST", body: JSON.stringify({ content }) });
export const deleteMovieComment = (commentId) =>
  request(`/comments/movie/${commentId}`, { method: "DELETE" });

export const getSeriesComments = (seriesId) => request(`/comments/series/${seriesId}`);
export const postSeriesComment = (seriesId, content) =>
  request(`/comments/series/${seriesId}`, { method: "POST", body: JSON.stringify({ content }) });
export const deleteSeriesComment = (commentId) =>
  request(`/comments/series/${commentId}`, { method: "DELETE" });

// ---------------- The Marquee (community posts) ----------------
export const getPosts = (offset = 0) => request(`/community/posts?offset=${offset}`);
export const getPost = (postId) => request(`/community/posts/${postId}`);
export const createPost = (payload) =>
  request("/community/posts", { method: "POST", body: JSON.stringify(payload) });
export const deletePost = (postId) => request(`/community/posts/${postId}`, { method: "DELETE" });
export const reactToPost = (postId, isLike) =>
  request(`/community/posts/${postId}/react`, { method: "POST", body: JSON.stringify({ is_like: isLike }) });
export const getPostComments = (postId) => request(`/community/posts/${postId}/comments`);
export const postPostComment = (postId, content) =>
  request(`/community/posts/${postId}/comments`, { method: "POST", body: JSON.stringify({ content }) });
export const deletePostComment = (commentId) =>
  request(`/community/comments/${commentId}`, { method: "DELETE" });
