document.addEventListener("DOMContentLoaded", initMoviePage);

async function initMoviePage() {
  const id = new URLSearchParams(location.search).get("id");
  if (!id) return renderDetailsError("No movie ID was provided.");

  document.addEventListener("click", e => {
    if (e.target.closest("[data-close-modal]")) closeTrailer();
    const button = e.target.closest("[data-action='add']");
    if (button) {
      e.preventDefault();
      toggleMovieList(button);
    }
  });

  try {
    const movie = await API.details(id);
    renderDetails(movie);
    renderSimilar(movie.similar?.results || movie.recommendations?.results || []);
    document.title = `${movie.title} - CineFlix`;
  } catch (error) {
    renderDetailsError(error.message);
  }
}

function renderDetails(movie) {
  const genres = (movie.genres || []).map(g => `<span>${escapeHTML(g.name)}</span>`).join("");
  const cast = (movie.credits?.cast || []).slice(0, 8);
  const trailer = (movie.videos?.results || []).find(v =>
    v.site === "YouTube" && v.type === "Trailer" && v.official
  ) || (movie.videos?.results || []).find(v => v.site === "YouTube");

  document.getElementById("movieDetails").innerHTML = `
    <div class="details-backdrop" style="background-image:url('${backdropUrl(movie.backdrop_path)}')"></div>
    <div class="details-overlay"></div>
    <div class="details-content page-shell">
      <div class="details-poster"><img src="${posterUrl(movie.poster_path, "w500")}" alt="${escapeHTML(movie.title)}"></div>
      <div class="details-copy">
        <span class="eyebrow">MOVIE DETAILS</span>
        <h1>${escapeHTML(movie.title)}</h1>
        <div class="details-meta">
          <span class="match">${Math.round((movie.vote_average || 0) * 10)}% Match</span>
          <span>${movieYear(movie)}</span>
          <span>★ ${rating(movie)}</span>
          <span>${movie.runtime ? `${movie.runtime} min` : ""}</span>
        </div>
        <div class="genre-pills">${genres}</div>
        <p class="details-overview">${escapeHTML(movie.overview || "No overview available.")}</p>
        <div class="details-actions">
          ${trailer ? `<button class="btn btn-light" data-action="trailer" data-key="${trailer.key}" data-title="${escapeHTML(movie.title)}">▶ Play Trailer</button>` : ""}
          <button class="btn btn-dark" data-action="add" data-id="${movie.id}" data-title="${escapeHTML(movie.title)}" data-poster="${movie.poster_path || ""}">＋ My List</button>
        </div>
        <div class="credits">
          <div><b>Director</b><span>${escapeHTML((movie.credits?.crew || []).find(c => c.job === "Director")?.name || "N/A")}</span></div>
          <div><b>Cast</b><span>${cast.map(c => escapeHTML(c.name)).join(", ") || "N/A"}</span></div>
          <div><b>Language</b><span>${escapeHTML(movie.original_language?.toUpperCase() || "N/A")}</span></div>
        </div>
      </div>
    </div>
  `;
}

function renderSimilar(movies) {
  document.getElementById("similarMovies").innerHTML = movies.filter(m => m.poster_path).slice(0, 15).map(movieCard).join("");
}

function movieCard(movie) {
  return `
    <article class="movie-card">
      <a class="poster-wrap" href="movie.html?id=${movie.id}">
        <img src="${posterUrl(movie.poster_path)}" alt="${escapeHTML(movie.title || "")}" loading="lazy">
        <span class="poster-rating">★ ${rating(movie)}</span>
        <span class="card-play">▶</span>
      </a>
      <div class="card-info">
        <a href="movie.html?id=${movie.id}" class="movie-title">${escapeHTML(movie.title || movie.original_title || "Untitled")}</a>
        <div class="movie-sub">${movieYear(movie)}</div>
      </div>
    </article>`;
}

function toggleMovieList(button) {
  const movie = {
    id: Number(button.dataset.id),
    title: button.dataset.title,
    poster_path: button.dataset.poster
  };
  let list = JSON.parse(localStorage.getItem("cineflix_mylist") || "[]");
  const exists = list.some(x => x.id === movie.id);
  list = exists ? list.filter(x => x.id !== movie.id) : [movie, ...list];
  localStorage.setItem("cineflix_mylist", JSON.stringify(list));
  showToast(exists ? "Removed from My List" : "Added to My List");
}

function openTrailer(key, title) {
  document.getElementById("trailerContent").innerHTML = `
    <div class="trailer-title">${escapeHTML(title)}</div>
    <div class="video-frame"><iframe src="https://www.youtube.com/embed/${encodeURIComponent(key)}?autoplay=1" title="Trailer" allow="autoplay; encrypted-media" allowfullscreen></iframe></div>`;
  document.getElementById("trailerModal").classList.add("open");
}
function closeTrailer() {
  document.getElementById("trailerModal").classList.remove("open");
  document.getElementById("trailerContent").innerHTML = "";
}
function showToast(message) {
  const t = document.getElementById("toast");
  t.textContent = message; t.classList.add("show");
  clearTimeout(window.__t); window.__t = setTimeout(() => t.classList.remove("show"), 2200);
}
function renderDetailsError(message) {
  document.getElementById("movieDetails").innerHTML = `<div class="error-box"><h2>Could not load movie</h2><p>${escapeHTML(message)}</p></div>`;
}