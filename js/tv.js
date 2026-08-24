document.addEventListener("DOMContentLoaded", initShowPage);

const showState = { details: null, season: 1, episodes: {} };

async function initShowPage() {
  const id = new URLSearchParams(location.search).get("id");
  if (!id) return renderShowError("No series ID was provided.");

  bindMediaActions();

  try {
    const show = await API.tvDetails(id);
    showState.details = show;
    renderShowDetails(show);
    renderMediaRow("similarShows", show.similar?.results || show.recommendations?.results || []);
    document.title = `${mediaTitle(show)} - CineFlix`;
    initSeasonPicker(show);
  } catch (error) {
    renderShowError(error.message);
  }
}

function renderShowDetails(show) {
  const genres = (show.genres || []).map(g => `<span>${escapeHTML(g.name)}</span>`).join("");
  const cast = (show.credits?.cast || []).slice(0, 8);
  const trailer = pickTrailer(show.videos);
  const season = defaultSeason(show);
  const watchHref = season
    ? mediaWatchUrl(show, season.season_number, 1)
    : `player.html?type=tv&id=${encodeURIComponent(show.id)}`;

  document.getElementById("showDetails").innerHTML = `
    <div class="details-backdrop" style="background-image:url('${backdropUrl(show.backdrop_path)}')"></div>
    <div class="details-overlay"></div>
    <div class="details-content page-shell">
      <div class="details-poster"><img src="${posterUrl(show.poster_path, "w500")}" alt="${escapeHTML(mediaTitle(show))}"></div>
      <div class="details-copy">
        <span class="eyebrow">SERIES DETAILS</span>
        <h1>${escapeHTML(mediaTitle(show))}</h1>
        <div class="details-meta">
          <span class="match">${Math.round((show.vote_average || 0) * 10)}% Match</span>
          <span>${mediaYear(show)}</span>
          <span>★ ${rating(show)}</span>
          <span>${show.number_of_seasons || 0} seasons · ${show.number_of_episodes || 0} episodes</span>
        </div>
        <div class="genre-pills">${genres}</div>
        <p class="details-overview">${escapeHTML(show.overview || "No overview available.")}</p>
        <div class="details-actions">
          <a class="btn btn-light" href="${watchHref}">▶ Watch Now</a>
          ${trailer ? `<button class="btn btn-dark" data-action="trailer" data-key="${trailer.key}" data-title="${escapeHTML(mediaTitle(show))}">▶ Play Trailer</button>` : ""}
          <button class="btn btn-dark" data-action="add" data-type="tv" data-id="${show.id}"
                  data-title="${escapeHTML(mediaTitle(show))}" data-poster="${show.poster_path || ""}">
            ${listButtonLabel(show)}
          </button>
        </div>
        <div class="credits">
          <div><b>Created by</b><span>${(show.created_by || []).map(c => escapeHTML(c.name)).join(", ") || "N/A"}</span></div>
          <div><b>Cast</b><span>${cast.map(c => escapeHTML(c.name)).join(", ") || "N/A"}</span></div>
          <div><b>Network</b><span>${(show.networks || []).map(n => escapeHTML(n.name)).join(", ") || "N/A"}</span></div>
          <div><b>Status</b><span>${escapeHTML(show.status || "N/A")}</span></div>
        </div>
      </div>
    </div>
  `;
}

function initSeasonPicker(show) {
  const seasons = playableSeasons(show);
  if (!seasons.length) return;

  const section = document.getElementById("episodeSection");
  section.hidden = false;
  showState.season = defaultSeason(show).season_number;

  document.getElementById("detailSeasonTabs").innerHTML = seasons.map(s => `
    <button class="season-tab${s.season_number === showState.season ? " active" : ""}"
            data-season="${s.season_number}">${escapeHTML(s.name || `Season ${s.season_number}`)}</button>
  `).join("");

  document.getElementById("detailSeasonTabs").querySelectorAll("[data-season]").forEach(tab => {
    tab.addEventListener("click", () => loadSeason(Number(tab.dataset.season)));
  });

  loadSeason(showState.season);
}

async function loadSeason(seasonNumber) {
  showState.season = seasonNumber;

  document.getElementById("detailSeasonTabs").querySelectorAll("[data-season]").forEach(tab => {
    tab.classList.toggle("active", Number(tab.dataset.season) === seasonNumber);
  });

  const list = document.getElementById("detailEpisodeList");

  if (showState.episodes[seasonNumber]) {
    renderSeasonEpisodes(showState.episodes[seasonNumber], seasonNumber);
    return;
  }

  list.innerHTML = `<div class="episode-loading"><div class="spinner"></div></div>`;

  try {
    const data = await API.tvSeason(showState.details.id, seasonNumber);
    showState.episodes[seasonNumber] = data.episodes || [];
    renderSeasonEpisodes(showState.episodes[seasonNumber], seasonNumber);
  } catch (error) {
    list.innerHTML = `<div class="empty-state">Could not load episodes: ${escapeHTML(error.message)}</div>`;
  }
}

function renderSeasonEpisodes(episodes, seasonNumber) {
  document.getElementById("detailSeasonTitle").textContent = `Season ${seasonNumber}`;
  const showId = showState.details.id;

  document.getElementById("detailEpisodeList").innerHTML = episodes.map(ep => `
    <a class="episode-card" href="player.html?type=tv&id=${encodeURIComponent(showId)}&s=${seasonNumber}&e=${ep.episode_number}">
      <span class="episode-still" style="background-image:url('${backdropUrl(ep.still_path, "w300")}')">
        <span class="episode-play">▶</span>
      </span>
      <span class="episode-body">
        <b>E${ep.episode_number} · ${escapeHTML(ep.name || "Episode")}</b>
        <em>${escapeHTML(ep.air_date ? ep.air_date.slice(0, 4) : "")}${ep.runtime ? ` · ${ep.runtime} min` : ""}</em>
        <p>${escapeHTML((ep.overview || "").slice(0, 140))}${(ep.overview || "").length > 140 ? "…" : ""}</p>
      </span>
      <span class="episode-watch">▶ Watch</span>
    </a>
  `).join("") || `<div class="empty-state">This season has no episodes yet.</div>`;
}

function renderShowError(message) {
  document.getElementById("showDetails").innerHTML =
    `<div class="error-box"><h2>Could not load series</h2><p>${escapeHTML(message)}</p></div>`;
}
