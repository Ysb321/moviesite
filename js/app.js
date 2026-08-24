document.addEventListener("DOMContentLoaded", initHome);

const GENRE_COLORS = [
  "genre-one","genre-two","genre-three","genre-four","genre-five","genre-six",
  "genre-seven","genre-eight","genre-nine","genre-ten","genre-eleven","genre-twelve"
];

async function initHome() {
  bindGlobalEvents();
  try {
    const [trending, popular, topRated, nowPlaying, upcoming, genres] = await Promise.all([
      API.trending(), API.popular(), API.topRated(), API.nowPlaying(), API.upcoming(), API.genres()
    ]);

    renderHero(trending.results || []);
    renderRow("trending", trending.results || []);
    renderRow("popular", popular.results || []);
    renderRow("topRated", topRated.results || []);
    renderRow("nowPlaying", nowPlaying.results || []);
    renderRow("upcoming", upcoming.results || []);
    renderGenres(genres.genres || []);
    renderMyList();
  } catch (error) {
    showPageError(error.message);
  }
}

function bindGlobalEvents() {
  document.getElementById("searchToggle")?.addEventListener("click", () => {
    const bar = document.getElementById("searchBar");
    bar.classList.toggle("open");
    if (bar.classList.contains("open")) document.getElementById("searchInput").focus();
  });

  document.getElementById("searchForm")?.addEventListener("submit", e => {
    e.preventDefault();
    const q = document.getElementById("searchInput").value.trim();
    if (q) window.location.href = `search.html?q=${encodeURIComponent(q)}`;
  });

  document.querySelectorAll("[data-scroll]").forEach(button => {
    button.addEventListener("click", () => {
      const row = document.getElementById(button.dataset.scroll);
      row?.scrollBy({ left: Number(button.dataset.direction) * row.clientWidth * 0.85, behavior: "smooth" });
    });
  });

  document.addEventListener("click", handleCardActions);
  document.querySelectorAll("[data-close-modal]").forEach(el => el.addEventListener("click", closeTrailer));
}

function renderHero(movies) {
  const heroMovie = movies.find(m => m.backdrop_path) || movies[0];
  const hero = document.getElementById("hero");
  if (!heroMovie) return;

  hero.innerHTML = `
    <div class="hero-bg" style="background-image:url('${backdropUrl(heroMovie.backdrop_path)}')"></div>
    <div class="hero-gradient"></div>
    <div class="hero-content">
      <span class="eyebrow">TRENDING THIS WEEK</span>
      <h1>${escapeHTML(heroMovie.title || heroMovie.original_title)}</h1>
      <div class="hero-meta">
        <span class="match">${Math.round((heroMovie.vote_average || 0) * 10)}% Match</span>
        <span>${movieYear(heroMovie)}</span>
        <span class="rating">★ ${rating(heroMovie)}</span>
        <span>Movie</span>
      </div>
      <p>${escapeHTML(heroMovie.overview || "Discover this movie and explore more details.")}</p>
      <div class="hero-actions">
        <a class="btn btn-light" href="movie.html?id=${heroMovie.id}">▶ Watch Details</a>
        <button class="btn btn-dark" data-action="add" data-id="${heroMovie.id}" data-title="${escapeHTML(heroMovie.title || "")}" data-poster="${heroMovie.poster_path || ""}">＋ My List</button>
      </div>
    </div>
  `;
}

function renderRow(id, movies) {
  const row = document.getElementById(id);
  if (!row) return;
  row.innerHTML = movies.filter(m => m.poster_path).map(movieCard).join("");
}

function movieCard(movie) {
  return `
    <article class="movie-card" data-id="${movie.id}">
      <a class="poster-wrap" href="movie.html?id=${movie.id}">
        <img src="${posterUrl(movie.poster_path)}" alt="${escapeHTML(movie.title || "")}" loading="lazy">
        <span class="poster-rating">★ ${rating(movie)}</span>
        <span class="card-play">▶</span>
      </a>
      <div class="card-info">
        <a href="movie.html?id=${movie.id}" class="movie-title">${escapeHTML(movie.title || movie.original_title || "Untitled")}</a>
        <div class="movie-sub">${movieYear(movie)} <button class="mini-add" data-action="add" data-id="${movie.id}" data-title="${escapeHTML(movie.title || "")}" data-poster="${movie.poster_path || ""}">＋</button></div>
      </div>
    </article>
  `;
}

function renderGenres(genres) {
  const grid = document.getElementById("genreGrid");
  grid.innerHTML = genres.map((genre, index) => `
    <a class="genre-card ${GENRE_COLORS[index % GENRE_COLORS.length]}" href="search.html?genre=${genre.id}&name=${encodeURIComponent(genre.name)}">
      <span>${escapeHTML(genre.name)}</span><b>›</b>
    </a>
  `).join("");
}

function renderMyList() {
  const list = JSON.parse(localStorage.getItem("cineflix_mylist") || "[]");
  const row = document.getElementById("myList");
  const empty = document.getElementById("myListEmpty");
  if (!list.length) {
    row.innerHTML = "";
    empty.style.display = "block";
    return;
  }
  empty.style.display = "none";
  row.innerHTML = list.map(movieCard).join("");
}

function handleCardActions(e) {
  const button = e.target.closest("[data-action]");
  if (!button) return;
  e.preventDefault();
  e.stopPropagation();
  if (button.dataset.action === "add") toggleMyList(button);
  if (button.dataset.action === "trailer") openTrailer(button.dataset.key, button.dataset.title);
}

function toggleMyList(button) {
  const movie = {
    id: Number(button.dataset.id),
    title: button.dataset.title,
    poster_path: button.dataset.poster
  };
  let list = JSON.parse(localStorage.getItem("cineflix_mylist") || "[]");
  const exists = list.some(item => item.id === movie.id);
  if (exists) {
    list = list.filter(item => item.id !== movie.id);
    showToast("Removed from My List");
  } else {
    list.unshift(movie);
    showToast("Added to My List");
  }
  localStorage.setItem("cineflix_mylist", JSON.stringify(list));
  renderMyList();
}

function openTrailer(key, title) {
  if (!key) return showToast("Trailer not available");
  document.getElementById("trailerContent").innerHTML = `
    <div class="trailer-title">${escapeHTML(title)}</div>
    <div class="video-frame"><iframe src="https://www.youtube.com/embed/${encodeURIComponent(key)}?autoplay=1" title="Trailer" allow="autoplay; encrypted-media" allowfullscreen></iframe></div>`;
  const modal = document.getElementById("trailerModal");
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
}

function closeTrailer() {
  const modal = document.getElementById("trailerModal");
  if (!modal) return;
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  document.getElementById("trailerContent").innerHTML = "";
}

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
}

function showPageError(message) {
  const hero = document.getElementById("hero");
  hero.innerHTML = `<div class="error-box"><h2>Unable to load movies</h2><p>${escapeHTML(message)}</p><p>Open <strong>js/config.js</strong> and add your TMDB API Read Access Token.</p></div>`;
}