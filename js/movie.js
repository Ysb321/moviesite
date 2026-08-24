document.addEventListener("DOMContentLoaded", initMoviePage);

async function initMoviePage() {
  const id = new URLSearchParams(location.search).get("id");
  if (!id) return renderDetailsError("No movie ID was provided.");

  bindMediaActions();

  try {
    const movie = await API.details(id);
    renderDetails(movie);
    renderMediaRow("similarMovies", movie.similar?.results || movie.recommendations?.results || []);
    document.title = `${mediaTitle(movie)} - CineFlix`;
  } catch (error) {
    renderDetailsError(error.message);
  }
}

function renderDetails(movie) {
  const genres = (movie.genres || []).map(g => `<span>${escapeHTML(g.name)}</span>`).join("");
  const cast = (movie.credits?.cast || []).slice(0, 8);
  const trailer = pickTrailer(movie.videos);

  document.getElementById("movieDetails").innerHTML = `
    <div class="details-backdrop" style="background-image:url('${backdropUrl(movie.backdrop_path)}')"></div>
    <div class="details-overlay"></div>
    <div class="details-content page-shell">
      <div class="details-poster"><img src="${posterUrl(movie.poster_path, "w500")}" alt="${escapeHTML(mediaTitle(movie))}"></div>
      <div class="details-copy">
        <span class="eyebrow">MOVIE DETAILS</span>
        <h1>${escapeHTML(mediaTitle(movie))}</h1>
        <div class="details-meta">
          <span class="match">${Math.round((movie.vote_average || 0) * 10)}% Match</span>
          <span>${mediaYear(movie)}</span>
          <span>★ ${rating(movie)}</span>
          <span>${movie.runtime ? `${movie.runtime} min` : ""}</span>
        </div>
        <div class="genre-pills">${genres}</div>
        <p class="details-overview">${escapeHTML(movie.overview || "No overview available.")}</p>
        <div class="details-actions">
          <a class="btn btn-light" href="${mediaWatchUrl(movie)}">▶ Watch Now</a>
          ${trailer ? `<button class="btn btn-dark" data-action="trailer" data-key="${trailer.key}" data-title="${escapeHTML(mediaTitle(movie))}">▶ Play Trailer</button>` : ""}
          <button class="btn btn-dark" data-action="add" data-type="movie" data-id="${movie.id}"
                  data-title="${escapeHTML(mediaTitle(movie))}" data-poster="${movie.poster_path || ""}">
            ${listButtonLabel(movie)}
          </button>
        </div>
        <div class="credits">
          <div><b>Director</b><span>${escapeHTML((movie.credits?.crew || []).find(c => c.job === "Director")?.name || "N/A")}</span></div>
          <div><b>Cast</b><span>${cast.map(c => escapeHTML(c.name)).join(", ") || "N/A"}</span></div>
          <div><b>Language</b><span>${escapeHTML(movie.original_language?.toUpperCase() || "N/A")}</span></div>
          <div><b>Status</b><span>${escapeHTML(movie.status || "N/A")}</span></div>
        </div>
      </div>
    </div>
  `;
}

function renderDetailsError(message) {
  document.getElementById("movieDetails").innerHTML =
    `<div class="error-box"><h2>Could not load movie</h2><p>${escapeHTML(message)}</p></div>`;
}
