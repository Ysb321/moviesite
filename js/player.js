document.addEventListener("DOMContentLoaded", initPlayer);

let currentMovie = null;

async function initPlayer() {
  const params = new URLSearchParams(location.search);
  const id = params.get("id");

  if (!id) {
    showPlayerMessage("No movie was selected.");
    return;
  }

  document.getElementById("detailsLink").href = `movie.html?id=${encodeURIComponent(id)}`;
  document.getElementById("backToMovie").href = `movie.html?id=${encodeURIComponent(id)}`;

  try {
    currentMovie = await API.details(id);
    renderPlayerInfo(currentMovie);
    renderSimilar(currentMovie.similar?.results || currentMovie.recommendations?.results || []);
    configureVideo(currentMovie, params);
  } catch (error) {
    showPlayerMessage(error.message);
  }

  bindPlayerControls();
}

function renderPlayerInfo(movie) {
  document.title = `Watch ${movie.title} - CineFlix`;

  document.getElementById("watchTitle").textContent = movie.title || "Untitled";
  document.getElementById("watchMeta").innerHTML = `
    <span class="match">${Math.round((movie.vote_average || 0) * 10)}% Match</span>
    <span>${movieYear(movie)}</span>
    <span>★ ${rating(movie)}</span>
    ${movie.runtime ? `<span>${movie.runtime} min</span>` : ""}
  `;
  document.getElementById("watchOverview").textContent =
    movie.overview || "Enjoy this movie.";

  const poster = document.getElementById("playerPoster");
  if (movie.backdrop_path) {
    poster.style.backgroundImage = `url('${backdropUrl(movie.backdrop_path, "w1280")}')`;
  } else if (movie.poster_path) {
    poster.style.backgroundImage = `url('${posterUrl(movie.poster_path, "w780")}')`;
  }

  updateListButton(movie);
}

function configureVideo(movie, params) {
  /*
    Licensed video source options:
    1. Pass ?video=https://your-domain/video.mp4
    2. Add the TMDB ID to LICENSED_VIDEO_SOURCES below.
    3. Replace this section with your licensed provider/player SDK.
  */
  const requestedVideo = params.get("video");
  const source = requestedVideo || window.LICENSED_VIDEO_SOURCES?.[String(movie.id)];

  if (!source) {
    showPlayerMessage(
      "No licensed video source is configured for this movie. " +
      "Add a source in js/player.js or pass a licensed video URL using ?video=."
    );
    return;
  }

  const video = document.getElementById("videoPlayer");
  video.src = source;
  video.classList.add("ready");

  document.getElementById("playerMessage").classList.add("hidden");
  document.getElementById("playerCenter").classList.add("visible");

  video.addEventListener("loadedmetadata", () => {
    document.getElementById("playerCenter").classList.add("visible");
  });
  video.addEventListener("play", () => {
    document.getElementById("playerCenter").classList.remove("visible");
  });
  video.addEventListener("pause", () => {
    document.getElementById("playerCenter").classList.add("visible");
  });
}

function bindPlayerControls() {
  document.getElementById("bigPlay").addEventListener("click", () => {
    const video = document.getElementById("videoPlayer");
    if (!video.src) return;
    if (video.paused) video.play();
    else video.pause();
  });

  document.getElementById("listButton").addEventListener("click", () => {
    if (!currentMovie) return;
    toggleList(currentMovie);
  });
}

function toggleList(movie) {
  const saved = JSON.parse(localStorage.getItem("cineflix_mylist") || "[]");
  const exists = saved.some(x => x.id === movie.id);

  const item = {
    id: movie.id,
    title: movie.title,
    poster_path: movie.poster_path
  };

  const next = exists
    ? saved.filter(x => x.id !== movie.id)
    : [item, ...saved];

  localStorage.setItem("cineflix_mylist", JSON.stringify(next));
  updateListButton(movie);
  showToast(exists ? "Removed from My List" : "Added to My List");
}

function updateListButton(movie) {
  const saved = JSON.parse(localStorage.getItem("cineflix_mylist") || "[]");
  const exists = saved.some(x => x.id === movie.id);
  document.getElementById("listButton").textContent =
    exists ? "✓ In My List" : "＋ My List";
}

function renderSimilar(movies) {
  document.getElementById("similarMovies").innerHTML =
    movies.filter(m => m.poster_path).slice(0, 15).map(movieCard).join("");
}

function movieCard(movie) {
  return `
    <article class="movie-card">
      <a class="poster-wrap" href="movie.html?id=${movie.id}">
        <img src="${posterUrl(movie.poster_path)}"
             alt="${escapeHTML(movie.title || "")}" loading="lazy">
        <span class="poster-rating">★ ${rating(movie)}</span>
        <span class="card-play">▶</span>
      </a>
      <div class="card-info">
        <a href="movie.html?id=${movie.id}" class="movie-title">
          ${escapeHTML(movie.title || movie.original_title || "Untitled")}
        </a>
        <div class="movie-sub">${movieYear(movie)}</div>
      </div>
    </article>`;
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

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
}