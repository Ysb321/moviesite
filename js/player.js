document.addEventListener("DOMContentLoaded", initPlayer);

const playerState = {
  type: "movie",
  id: null,
  season: 1,                  // season currently playing
  episode: 1,                 // episode currently playing
  viewSeason: 1,              // season whose episode list is on screen
  server: undefined,          // undefined -> NXSHA_CONFIG.DEFAULT_SERVER
  details: null,
  episodes: {},               // { [seasonNumber]: episodes[] }
  usingDirectFile: false
};

async function initPlayer() {
  const params = new URLSearchParams(location.search);
  const id = params.get("id");

  if (!id) {
    showPlayerMessage("No title was selected.");
    return;
  }

  playerState.type = params.get("type") === "tv" ? "tv" : "movie";
  playerState.id = id;
  playerState.season = Number(params.get("s")) || 1;
  playerState.episode = Number(params.get("e")) || 1;
  if (params.has("server")) playerState.server = params.get("server");

  document.getElementById("nxshaHost").textContent =
    nxshaBase().replace(/^https?:\/\//, "");

  bindPlayerControls();
  renderServerChips();

  try {
    playerState.details = await API.mediaDetails(playerState.type, id);
    renderPlayerInfo(playerState.details);
    renderMediaRow("similarMovies",
      playerState.details.similar?.results || playerState.details.recommendations?.results || []);
    mountPlayer();

    if (playerState.type === "tv") initEpisodePanel();
  } catch (error) {
    showPlayerMessage(error.message);
  }
}

/* ------------------------------------------------------------------
   Player: Nxsha iframe (default) or a licensed direct file (optional)
   ------------------------------------------------------------------ */

function directSource() {
  const params = new URLSearchParams(location.search);
  const fromParam = params.get("video");
  if (fromParam) return fromParam;

  const sources = window.LICENSED_VIDEO_SOURCES || {};
  return sources[`${playerState.type}:${playerState.id}`] || sources[String(playerState.id)] || "";
}

/* Third-party embed on or off for this page load. */
function embedEnabled() {
  if (new URLSearchParams(location.search).get("safe") === "1") return false;
  return nxshaConfig().ENABLED !== false;
}

function mountPlayer() {
  const source = directSource();

  if (source) {
    playerState.usingDirectFile = true;
    document.querySelector(".server-bar")?.classList.add("hidden");
    document.getElementById("playerFrame").innerHTML = "";

    const video = document.getElementById("videoPlayer");
    video.src = source;
    video.classList.add("ready");
    hidePlayerMessage();
    document.getElementById("playerCenter").classList.add("visible");

    video.addEventListener("play", () => document.getElementById("playerCenter").classList.remove("visible"));
    video.addEventListener("pause", () => document.getElementById("playerCenter").classList.add("visible"));
    return;
  }

  if (!embedEnabled()) {
    mountSafeMode();
    return;
  }

  playerState.usingDirectFile = false;
  document.querySelector(".server-bar")?.classList.remove("hidden");
  document.getElementById("videoPlayer").classList.remove("ready");
  document.getElementById("playerCenter").classList.remove("visible");
  showPlayerSpinner();

  const frame = mountNxshaFrame(document.getElementById("playerFrame"), {
    type: playerState.type,
    tmdbId: playerState.id,
    season: playerState.season,
    episode: playerState.episode,
    server: playerState.server,
    title: nowPlayingText()
  });

  if (frame) frame.addEventListener("load", hidePlayerMessage, { once: true });
  // Some players never fire `load` for cross-origin frames - fall back to a timer.
  setTimeout(hidePlayerMessage, 3500);

  updatePlayerLinks();
  scheduleFallbackHint(frame ? frame.getAttribute("src") : "");
}

/*
  A blocked embed (framing refused, blocked by an extension, dead node) shows up
  as a silent black box - there is no error we can read cross-origin. So after a
  short wait we surface the exact URL plus a way out.
*/
let fallbackTimer = null;

function scheduleFallbackHint(url) {
  const box = document.getElementById("playerFallback");
  if (!box || playerState.usingDirectFile) return;

  box.classList.add("hidden");
  playerState.embedUrl = url;
  document.getElementById("fallbackUrl").textContent = url;
  document.getElementById("fallbackOpen").href = url;

  clearTimeout(fallbackTimer);
  const delay = Number(nxshaConfig().FALLBACK_HINT_DELAY_MS) || 8000;
  fallbackTimer = setTimeout(() => box.classList.remove("hidden"), delay);
}

/*
  Cross-origin iframes tell us nothing when they are refused, so probe the
  embed host from the page itself: a no-cors fetch resolves when the host
  answers (=> the frame is being refused, not the network) and rejects when
  something on the viewer's side blocks the request outright.
*/
async function probeEmbedHost() {
  const url = playerState.embedUrl;
  const out = document.getElementById("probeResult");
  if (!url || !out) return;

  const host = new URL(url).host;
  out.className = "probe-result";
  out.textContent = `Testing ${host}...`;

  try {
    await fetch(url, { mode: "no-cors", cache: "no-store", referrerPolicy: "no-referrer" });
    out.classList.add("probe-warn");
    out.textContent = `${host} answered, so it is reachable from your browser. The frame itself is being refused or the inner player stalled - open the player in its own tab, or try another server.`;
  } catch (error) {
    out.classList.add("probe-bad");
    out.textContent = `The request to ${host} never completed. An ad/tracker blocker, DNS filter or firewall is stopping it - allow ${host}, then reload the player.`;
  }
}

function revealFallbackPanel() {
  const box = document.getElementById("playerFallback");
  if (box) box.classList.remove("hidden");
}

/*
  Public-deployment mode: no third-party frame and no outbound links to the
  provider - just the TMDB trailer, or a message if there isn't one.
*/
function mountSafeMode() {
  playerState.usingDirectFile = false;
  document.querySelector(".server-bar")?.classList.add("hidden");
  document.getElementById("playerFallback")?.classList.add("hidden");
  ["openExternal", "downloadLink", "playerHelpToggle"].forEach(id => {
    document.getElementById(id)?.classList.add("hidden");
  });

  const wrap = document.getElementById("playerFrame");
  const trailer = pickTrailer(playerState.details?.videos);

  if (trailer) {
    const frame = document.createElement("iframe");
    frame.className = "embed-frame";
    frame.src = `https://www.youtube.com/embed/${encodeURIComponent(trailer.key)}`;
    frame.title = `Trailer - ${mediaTitle(playerState.details || {})}`;
    frame.setAttribute("allow", "autoplay; encrypted-media; picture-in-picture; fullscreen");
    frame.setAttribute("allowfullscreen", "");
    wrap.replaceChildren(frame);
    hidePlayerMessage();
  } else {
    wrap.replaceChildren();
    showPlayerMessage("Playback is switched off on this deployment.");
  }

  const credit = document.querySelector(".player-credit");
  if (credit) {
    credit.textContent = "Third-party playback is disabled on this deployment, so only the "
      + "trailer is shown. Add a source you are licensed to stream in js/licensed-sources.js.";
  }

  updatePlayerLinks();
}

/* ---------------------------- server chips --------------------------- */

function renderServerChips() {
  const wrap = document.getElementById("serverChips");
  if (!wrap) return;

  const active = playerState.server ?? nxshaConfig().DEFAULT_SERVER ?? "";

  wrap.innerHTML = nxshaServers().map(server => {
    const isActive = String(server) === String(active);
    const label = server ? escapeHTML(server) : "Auto";
    return `<button class="server-chip${isActive ? " active" : ""}" data-server="${escapeHTML(server)}">${label}</button>`;
  }).join("");

  wrap.querySelectorAll("[data-server]").forEach(chip => {
    chip.addEventListener("click", () => {
      playerState.server = chip.dataset.server;
      wrap.querySelectorAll("[data-server]").forEach(c => c.classList.remove("active"));
      chip.classList.add("active");
      syncUrl();
      mountPlayer();
      showToast(chip.dataset.server ? `Switched to ${chip.dataset.server}` : "Switched to automatic server");
    });
  });
}

/* ------------------------- series: episodes ------------------------- */

function initEpisodePanel() {
  const panel = document.getElementById("episodePanel");
  const seasons = playableSeasons(playerState.details);
  panel.hidden = false;

  if (!seasons.length) {
    document.getElementById("episodeList").innerHTML =
      `<div class="empty-state">No episodes found for this series.</div>`;
    return;
  }

  // Bad/absent season in the URL -> start at the first playable season.
  if (!seasons.some(s => s.season_number === playerState.season)) {
    playerState.season = defaultSeason(playerState.details).season_number;
    playerState.episode = 1;
    syncUrl();
    mountPlayer();
  }

  document.getElementById("seasonTabs").innerHTML = seasons.map(s => `
    <button class="season-tab${s.season_number === playerState.viewSeason ? " active" : ""}"
            data-season="${s.season_number}">${escapeHTML(s.name || `Season ${s.season_number}`)}</button>
  `).join("");

  document.getElementById("seasonTabs").querySelectorAll("[data-season]").forEach(tab => {
    tab.addEventListener("click", () => loadEpisodes(Number(tab.dataset.season)));
  });

  loadEpisodes(playerState.season);
}

/* Browsing a season only changes the list on screen - playback keeps going
   until an episode is picked. */
async function loadEpisodes(seasonNumber) {
  playerState.viewSeason = seasonNumber;

  document.getElementById("seasonTabs").querySelectorAll("[data-season]").forEach(tab => {
    tab.classList.toggle("active", Number(tab.dataset.season) === seasonNumber);
  });

  const list = document.getElementById("episodeList");

  if (playerState.episodes[seasonNumber]) {
    renderEpisodes(playerState.episodes[seasonNumber], seasonNumber);
    return;
  }

  list.innerHTML = `<div class="episode-loading"><div class="spinner"></div></div>`;

  try {
    const data = await API.tvSeason(playerState.id, seasonNumber);
    playerState.episodes[seasonNumber] = data.episodes || [];
    renderEpisodes(playerState.episodes[seasonNumber], seasonNumber);
  } catch (error) {
    list.innerHTML = `<div class="empty-state">Could not load episodes: ${escapeHTML(error.message)}</div>`;
  }
}

function renderEpisodes(episodes, seasonNumber) {
  document.getElementById("seasonTitle").textContent = `Season ${seasonNumber}`;

  document.getElementById("episodeList").innerHTML = episodes.map(ep => {
    const isPlaying = seasonNumber === playerState.season && ep.episode_number === playerState.episode;
    return `
      <button class="episode-card${isPlaying ? " active" : ""}"
              data-season="${seasonNumber}" data-episode="${ep.episode_number}">
        <span class="episode-still" style="background-image:url('${backdropUrl(ep.still_path, "w300")}')">
          <span class="episode-play">▶</span>
        </span>
        <span class="episode-body">
          <b>E${ep.episode_number} · ${escapeHTML(ep.name || "Episode")}</b>
          <em>${escapeHTML(ep.air_date ? ep.air_date.slice(0, 4) : "")}${ep.runtime ? ` · ${ep.runtime} min` : ""}</em>
          <p>${escapeHTML((ep.overview || "").slice(0, 140))}${(ep.overview || "").length > 140 ? "…" : ""}</p>
        </span>
      </button>`;
  }).join("") || `<div class="empty-state">This season has no episodes yet.</div>`;

  document.getElementById("episodeList").querySelectorAll("[data-episode]").forEach(card => {
    card.addEventListener("click", () => {
      switchEpisode(Number(card.dataset.season), Number(card.dataset.episode));
    });
  });

  if (seasonNumber === playerState.season) updateEpisodeNav();
}

function switchEpisode(season, episode) {
  playerState.season = season;
  playerState.episode = episode;
  syncUrl();
  mountPlayer();

  if (playerState.viewSeason === season) {
    renderEpisodes(playerState.episodes[season] || [], season);
  } else {
    loadEpisodes(season);
  }

  updateNowPlaying();
  document.getElementById("playerShell").scrollIntoView({ behavior: "smooth", block: "start" });
}

function updateEpisodeNav() {
  const episodes = playerState.episodes[playerState.season] || [];
  const numbers = episodes.map(e => e.episode_number).sort((a, b) => a - b);
  const index = numbers.indexOf(playerState.episode);
  const prev = document.getElementById("prevEpisode");
  const next = document.getElementById("nextEpisode");

  prev.hidden = index <= 0;
  next.hidden = index === -1 || index >= numbers.length - 1;
  prev.dataset.season = next.dataset.season = playerState.season;
  prev.dataset.episode = index > 0 ? numbers[index - 1] : "";
  next.dataset.episode = index >= 0 && index < numbers.length - 1 ? numbers[index + 1] : "";
}

/* ------------------------------ chrome ------------------------------ */

function nowPlayingText() {
  if (!playerState.details) return "Loading...";
  const title = mediaTitle(playerState.details);
  return playerState.type === "tv"
    ? `${title} · S${playerState.season}:E${playerState.episode}`
    : title;
}

function updateNowPlaying() {
  document.getElementById("nowPlayingText").textContent = nowPlayingText();
}

function updatePlayerLinks() {
  const { type, id, season, episode } = playerState;
  const external = document.getElementById("openExternal");
  const download = document.getElementById("downloadLink");

  if (embedEnabled()) {
    external.href = nxshaWatchUrl(type, id, season, episode);
    download.href = nxshaDownloadUrl(type, id, season, episode);
  } else {
    // No href at all - an <a> without one is not a link, so crawlers and
    // Safe Browsing never see a URL pointing at the provider.
    external.removeAttribute("href");
    download.removeAttribute("href");
  }
  document.getElementById("detailsLink").href = `${type}.html?id=${encodeURIComponent(id)}`;
  document.getElementById("backLink").href = `${type}.html?id=${encodeURIComponent(id)}`;
  updateNowPlaying();
}

function syncUrl() {
  const query = new URLSearchParams({
    type: playerState.type,
    id: playerState.id
  });
  if (playerState.type === "tv") {
    query.set("s", playerState.season);
    query.set("e", playerState.episode);
  }
  if (playerState.server) query.set("server", playerState.server);
  history.replaceState(null, "", `player.html?${query}`);
  updatePlayerLinks();
}

function renderPlayerInfo(details) {
  const isTv = playerState.type === "tv";
  const title = mediaTitle(details);

  document.title = `Watch ${title}${isTv ? ` S${playerState.season}:E${playerState.episode}` : ""} - CineFlix`;
  document.getElementById("watchTitle").textContent = title;
  document.getElementById("watchMeta").innerHTML = `
    <span class="match">${Math.round((details.vote_average || 0) * 10)}% Match</span>
    <span>${mediaYear(details)}</span>
    <span>★ ${rating(details)}</span>
    <span>${isTv ? "Series" : "Movie"}</span>
    ${isTv
      ? `<span>${details.number_of_seasons || 0} seasons · ${details.number_of_episodes || 0} episodes</span>`
      : (details.runtime ? `<span>${details.runtime} min</span>` : "")}
  `;
  document.getElementById("watchOverview").textContent = details.overview || "Enjoy the show.";
  document.getElementById("detailsLink").textContent = isTv ? "Series Details" : "Movie Details";

  const poster = document.getElementById("playerPoster");
  if (details.backdrop_path) {
    poster.style.backgroundImage = `url('${backdropUrl(details.backdrop_path, "w1280")}')`;
  } else if (details.poster_path) {
    poster.style.backgroundImage = `url('${posterUrl(details.poster_path, "w780")}')`;
  }

  updateListButton();
  updatePlayerLinks();
}

function bindPlayerControls() {
  document.getElementById("bigPlay").addEventListener("click", () => {
    const video = document.getElementById("videoPlayer");
    if (!video.src) return;
    if (video.paused) video.play();
    else video.pause();
  });

  document.getElementById("probeButton").addEventListener("click", probeEmbedHost);
  document.getElementById("playerHelpToggle").addEventListener("click", revealFallbackPanel);

  document.getElementById("reloadPlayer").addEventListener("click", () => {
    mountPlayer();
    showToast("Reloading player");
  });

  document.getElementById("listButton").addEventListener("click", () => {
    if (!playerState.details) return;
    toggleMyListEntry(playerState.details);
    updateListButton();
    showToast(isInMyList(playerState.details.id, playerState.type) ? "Added to My List" : "Removed from My List");
  });

  ["prevEpisode", "nextEpisode"].forEach(buttonId => {
    document.getElementById(buttonId).addEventListener("click", () => {
      const button = document.getElementById(buttonId);
      const season = Number(button.dataset.season);
      const episode = Number(button.dataset.episode);
      if (season && episode) switchEpisode(season, episode);
    });
  });
}

function updateListButton() {
  if (!playerState.details) return;
  document.getElementById("listButton").textContent = listButtonLabel(playerState.details);
}

/* ---------------------------- player state --------------------------- */

function showPlayerSpinner() {
  const box = document.getElementById("playerMessage");
  box.innerHTML = `<div class="player-spinner"></div><p>Loading player...</p>`;
  box.classList.remove("hidden");
}

function hidePlayerMessage() {
  document.getElementById("playerMessage")?.classList.add("hidden");
}

function showPlayerMessage(message) {
  const box = document.getElementById("playerMessage");
  box.innerHTML = `
    <div class="player-message-icon">▶</div>
    <h2>Watch Now</h2>
    <p>${escapeHTML(message)}</p>
  `;
  box.classList.remove("hidden");
}
