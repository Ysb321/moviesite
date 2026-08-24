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
  trending: () => tmdb("/trending/movie/week"),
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
    append_to_response: "credits,videos,similar,recommendations"
  })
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

function movieYear(movie) {
  const date = movie.release_date || "";
  return date ? date.slice(0, 4) : "N/A";
}

function rating(movie) {
  const value = Number(movie.vote_average || 0);
  return value ? value.toFixed(1) : "N/A";
}