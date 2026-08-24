const TMDB_BASE = "https://api.themoviedb.org/3";
const TMDB_IMAGE = "https://image.tmdb.org/t/p/";

function tmdbHeaders() {
  const token = window.TMDB_CONFIG?.ACCESS_TOKEN || "";
  return {
    accept: "application/json",
    Authorization: `Bearer ${token}`
  };
}

async function tmdb(path, params = {}) {
  if (!window.TMDB_CONFIG?.ACCESS_TOKEN || window.TMDB_CONFIG.ACCESS_TOKEN.includes("PASTE_YOUR")) {
    throw new Error("TMDB token missing. Add your API Read Access Token in js/config.js.");
  }

  const query = new URLSearchParams({
    language: window.TMDB_CONFIG.LANGUAGE || "en-US",
    ...params
  });

  const response = await fetch(`${TMDB_BASE}${path}?${query}`, {
    headers: tmdbHeaders()
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`TMDB request failed (${response.status}): ${text}`);
  }
  return response.json();
}

const API = {
  /* ----------------------------- movies ----------------------------- */
  trending: () => tmdb("/trending/movie/week"),
  trendingAll: () => tmdb("/trending/all/week"),
  popular: (page = 1) => tmdb("/movie/popular", { page, region: TMDB_CONFIG.REGION }),
  topRated: (page = 1) => tmdb("/movie/top_rated", { page }),
  nowPlaying: (page = 1) => tmdb("/movie/now_playing", { page, region: TMDB_CONFIG.REGION }),
  upcoming: (page = 1) => tmdb("/movie/upcoming", { page, region: TMDB_CONFIG.REGION }),
  discover: (genreId, page = 1) => tmdb("/discover/movie", {
    page,
    with_genres: genreId,
    sort_by: "popularity.desc",
    include_adult: false,
    region: TMDB_CONFIG.REGION
  }),
  genres: () => tmdb("/genre/movie/list"),
  search: (query, page = 1) => tmdb("/search/movie", {
    query,
    page,
    include_adult: false
  }),
  details: (id) => tmdb(`/movie/${id}`, {
    append_to_response: "credits,videos,similar,recommendations,external_ids"
  }),

  /* ------------------------------ series ---------------------------- */
  tvTrending: () => tmdb("/trending/tv/week"),
  tvPopular: (page = 1) => tmdb("/tv/popular", { page }),
  tvTopRated: (page = 1) => tmdb("/tv/top_rated", { page }),
  tvOnTheAir: (page = 1) => tmdb("/tv/on_the_air", { page }),
  tvAiringToday: (page = 1) => tmdb("/tv/airing_today", { page }),
  tvDiscover: (genreId, page = 1) => tmdb("/discover/tv", {
    page,
    with_genres: genreId,
    sort_by: "popularity.desc",
    include_adult: false
  }),
  tvGenres: () => tmdb("/genre/tv/list"),
  tvDetails: (id) => tmdb(`/tv/${id}`, {
    append_to_response: "credits,videos,similar,recommendations,content_ratings,external_ids"
  }),
  tvSeason: (id, seasonNumber) => tmdb(`/tv/${id}/season/${seasonNumber}`),

  /* ------------------------------ shared ---------------------------- */
  searchMulti: (query, page = 1) => tmdb("/search/multi", {
    query,
    page,
    include_adult: false
  }),
  mediaDetails: (type, id) => (type === "tv" ? API.tvDetails(id) : API.details(id))
};

function posterUrl(path, size = "w500") {
  return path ? `${TMDB_IMAGE}${size}${path}` : "https://via.placeholder.com/500x750/151515/888?text=No+Poster";
}

function backdropUrl(path, size = "original") {
  return path ? `${TMDB_IMAGE}${size}${path}` : "";
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[char]));
}

/* Works for both movies (release_date) and series (first_air_date). */
function mediaYear(item = {}) {
  const date = item.release_date || item.first_air_date || "";
  return date ? date.slice(0, 4) : "N/A";
}

/* Kept for backwards compatibility with the original movie-only code. */
function movieYear(item) {
  return mediaYear(item);
}

function mediaTitle(item = {}) {
  return item.title || item.name || item.original_title || item.original_name || "Untitled";
}

/* Guesses "movie" | "tv" for any TMDB payload. */
function mediaType(item = {}) {
  if (item.media_type === "movie" || item.media_type === "tv") return item.media_type;
  if (item.first_air_date || item.name || item.number_of_seasons || item.seasons) return "tv";
  return "movie";
}

function rating(item = {}) {
  const value = Number(item.vote_average || 0);
  return value ? value.toFixed(1) : "N/A";
}
