document.addEventListener("DOMContentLoaded", initHome);

const GENRE_COLORS = [
  "genre-one","genre-two","genre-three","genre-four","genre-five","genre-six",
  "genre-seven","genre-eight","genre-nine","genre-ten","genre-eleven","genre-twelve"
];

let genreCache = { movie: null, tv: null };

async function initHome() {
  bindGlobalEvents();
  try {
    const [trending, popular, tvTrending, nowPlaying, tvPopular, topRated, tvOnTheAir, upcoming, genres] =
      await Promise.all([
        API.trendingAll(),
        API.popular(),
        API.tvTrending(),
        API.nowPlaying(),
        API.tvPopular(),
        API.topRated(),
        API.tvOnTheAir(),
        API.upcoming(),
        API.genres()
      ]);

    genreCache.movie = genres.genres || [];

    renderHero(trending.results || []);
    renderMediaRow("trending", trending.results);
    renderMediaRow("popular", popular.results);
    renderMediaRow("tvTrending", tvTrending.results);
    renderMediaRow("nowPlaying", nowPlaying.results);
    renderMediaRow("tvPopular", tvPopular.results);
    renderMediaRow("topRated", topRated.results);
    renderMediaRow("tvOnTheAir", tvOnTheAir.results);
    renderMediaRow("upcoming", upcoming.results);
    renderGenres(genreCache.movie, "movie");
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

  document.querySelectorAll("[data-genre-tab]").forEach(tab => {
    tab.addEventListener("click", () => switchGenreTab(tab.dataset.genreTab));
  });

  bindMediaActions(renderMyList);
}

function renderHero(items) {
  const heroMovie = items.find(m => m.backdrop_path) || items[0];
  const hero = document.getElementById("hero");
  if (!heroMovie) return;

  const type = mediaType(heroMovie);
  const title = mediaTitle(heroMovie);

  hero.innerHTML = `
    <div class="hero-bg" style="background-image:url('${backdropUrl(heroMovie.backdrop_path)}')"></div>
    <div class="hero-gradient"></div>
    <div class="hero-content">
      <span class="eyebrow">TRENDING THIS WEEK</span>
      <h1>${escapeHTML(title)}</h1>
      <div class="hero-meta">
        <span class="match">${Math.round((heroMovie.vote_average || 0) * 10)}% Match</span>
        <span>${mediaYear(heroMovie)}</span>
        <span class="rating">★ ${rating(heroMovie)}</span>
        <span>${type === "tv" ? "Series" : "Movie"}</span>
      </div>
      <p>${escapeHTML(heroMovie.overview || "Discover this title and explore more details.")}</p>
      <div class="hero-actions">
        <a class="btn btn-light" href="${mediaWatchUrl(heroMovie)}">▶ Watch Now</a>
        <a class="btn btn-dark" href="${mediaDetailsUrl(heroMovie)}">ⓘ More Info</a>
        <button class="btn btn-dark" data-action="add" data-type="${type}" data-id="${heroMovie.id}"
                data-title="${escapeHTML(title)}" data-poster="${heroMovie.poster_path || ""}">＋ My List</button>
      </div>
    </div>
  `;
}

async function switchGenreTab(type) {
  document.querySelectorAll("[data-genre-tab]").forEach(tab => {
    tab.classList.toggle("active", tab.dataset.genreTab === type);
  });

  if (genreCache[type]) return renderGenres(genreCache[type], type);

  try {
    const data = await API.tvGenres();
    genreCache.tv = data.genres || [];
    renderGenres(genreCache.tv, type);
  } catch (error) {
    showToast("Could not load series genres");
  }
}

function renderGenres(genres, type = "movie") {
  const grid = document.getElementById("genreGrid");
  grid.innerHTML = (genres || []).map((genre, index) => `
    <a class="genre-card ${GENRE_COLORS[index % GENRE_COLORS.length]}"
       href="search.html?type=${type}&genre=${genre.id}&name=${encodeURIComponent(genre.name)}">
      <span>${escapeHTML(genre.name)}</span><b>›</b>
    </a>
  `).join("");
}

function renderMyList() {
  const list = readMyList();
  const row = document.getElementById("myList");
  const empty = document.getElementById("myListEmpty");
  if (!row) return;

  if (!list.length) {
    row.innerHTML = "";
    if (empty) empty.style.display = "block";
    return;
  }
  if (empty) empty.style.display = "none";
  row.innerHTML = list.map(item => mediaCard({ ...item, media_type: item.media_type || "movie" })).join("");
}

function showPageError(message) {
  const hero = document.getElementById("hero");
  hero.innerHTML = `<div class="error-box"><h2>Unable to load titles</h2><p>${escapeHTML(message)}</p><p>Open <strong>js/config.js</strong> and add your TMDB API Read Access Token.</p></div>`;
}
