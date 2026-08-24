/* ------------------------------------------------------------------
   Shared UI helpers used by every page:
   links, cards with a "Watch Now" button, My List, trailer modal, toast.
   ------------------------------------------------------------------ */

function mediaDetailsUrl(item) {
  const type = mediaType(item);
  return `${type}.html?id=${encodeURIComponent(item.id)}`;
}

function mediaWatchUrl(item, season, episode) {
  const type = mediaType(item);
  return type === "tv"
    ? `player.html?type=tv&id=${encodeURIComponent(item.id)}&s=${Number(season) || 1}&e=${Number(episode) || 1}`
    : `player.html?type=movie&id=${encodeURIComponent(item.id)}`;
}

/* One card = poster + title + a Watch Now button (movies and series). */
function mediaCard(item) {
  const type = mediaType(item);
  const title = mediaTitle(item);
  const safeTitle = escapeHTML(title);
  const details = mediaDetailsUrl(item);

  return `
    <article class="movie-card" data-type="${type}" data-id="${item.id}">
      <a class="poster-wrap" href="${details}" aria-label="${safeTitle} - details">
        <img src="${posterUrl(item.poster_path)}" alt="${safeTitle}" loading="lazy">
        <span class="poster-rating">★ ${rating(item)}</span>
        <span class="type-badge ${type === "tv" ? "badge-tv" : "badge-movie"}">${type === "tv" ? "SERIES" : "MOVIE"}</span>
        <span class="card-play" aria-hidden="true">▶</span>
      </a>
      <div class="card-info">
        <a href="${details}" class="movie-title">${safeTitle}</a>
        <div class="movie-sub"><span>${mediaYear(item)}</span></div>
        <div class="card-actions">
          <a class="watch-btn" href="${mediaWatchUrl(item)}" aria-label="Watch now: ${safeTitle}">▶ Watch Now</a>
          <button class="mini-add" data-action="add" data-type="${type}" data-id="${item.id}"
                  data-title="${safeTitle}" data-poster="${item.poster_path || ""}"
                  aria-label="Add ${safeTitle} to My List">＋</button>
        </div>
      </div>
    </article>
  `;
}

function renderMediaRow(elementId, items) {
  const row = document.getElementById(elementId);
  if (!row) return;
  row.innerHTML = (items || []).filter(m => m.poster_path && mediaType(m) !== "person").map(mediaCard).join("");
}

/* ------------------------ series season helpers ------------------------ */

/* Seasons that actually have episodes (Specials included). */
function playableSeasons(details) {
  return ((details && details.seasons) || []).filter(s => (s.episode_count ?? 0) > 0);
}

/* Where "Watch Now" should start: first real season, falling back to specials. */
function defaultSeason(details) {
  const seasons = playableSeasons(details);
  return seasons.find(s => s.season_number > 0) || seasons[0] || null;
}

/* ----------------------------- My List ----------------------------- */

const MY_LIST_KEY = "cineflix_mylist";

function readMyList() {
  try {
    const list = JSON.parse(localStorage.getItem(MY_LIST_KEY) || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function saveMyList(list) {
  localStorage.setItem(MY_LIST_KEY, JSON.stringify(list));
}

function isInMyList(id, type = "movie") {
  return readMyList().some(item => Number(item.id) === Number(id) && (item.media_type || "movie") === type);
}

function myListEntry(item) {
  return {
    id: Number(item.id),
    title: mediaTitle(item),
    poster_path: item.poster_path || "",
    media_type: mediaType(item)
  };
}

function toggleMyListEntry(item) {
  const type = mediaType(item);
  const id = Number(item.id);
  const list = readMyList();
  const exists = list.some(x => Number(x.id) === id && (x.media_type || "movie") === type);
  const next = exists
    ? list.filter(x => !(Number(x.id) === id && (x.media_type || "movie") === type))
    : [myListEntry(item), ...list];

  saveMyList(next);
  return !exists;
}

function listButtonLabel(item) {
  return isInMyList(item.id, mediaType(item)) ? "✓ In My List" : "＋ My List";
}

/* ------------- click delegation for cards / detail buttons ---------- */

function bindMediaActions(onListChange) {
  document.addEventListener("click", e => {
    const closeBtn = e.target.closest("[data-close-modal]");
    if (closeBtn) closeTrailer();

    const button = e.target.closest("[data-action]");
    if (!button) return;

    if (button.dataset.action === "add") {
      e.preventDefault();
      e.stopPropagation();
      const added = toggleMyListEntry({
        id: Number(button.dataset.id),
        title: button.dataset.title || "",
        poster_path: button.dataset.poster || "",
        media_type: button.dataset.type || "movie"
      });
      button.textContent = added ? "✓" : "＋";
      showToast(added ? "Added to My List" : "Removed from My List");
      if (typeof onListChange === "function") onListChange();
    }

    if (button.dataset.action === "trailer") {
      e.preventDefault();
      openTrailer(button.dataset.key, button.dataset.title);
    }
  });
}

/* ------------------------- trailer + toast -------------------------- */

function openTrailer(key, title) {
  const content = document.getElementById("trailerContent");
  const modal = document.getElementById("trailerModal");
  if (!content || !modal) return;
  if (!key) return showToast("Trailer not available");

  content.innerHTML = `
    <div class="trailer-title">${escapeHTML(title || "")}</div>
    <div class="video-frame"><iframe src="https://www.youtube.com/embed/${encodeURIComponent(key)}?autoplay=1" title="Trailer" allow="autoplay; encrypted-media" allowfullscreen></iframe></div>`;
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
}

function closeTrailer() {
  const modal = document.getElementById("trailerModal");
  if (!modal) return;
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  const content = document.getElementById("trailerContent");
  if (content) content.innerHTML = "";
}

function pickTrailer(videos) {
  const results = videos?.results || [];
  return results.find(v => v.site === "YouTube" && v.type === "Trailer" && v.official)
    || results.find(v => v.site === "YouTube");
}

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
}
