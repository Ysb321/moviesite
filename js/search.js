document.addEventListener("DOMContentLoaded", initSearch);

async function initSearch() {
  const params = new URLSearchParams(location.search);
  const query = params.get("q") || "";
  const genre = params.get("genre");
  const genreName = params.get("name") || "Genre";

  const input = document.getElementById("pageSearchInput");
  input.value = query;

  document.getElementById("pageSearchForm").addEventListener("submit", e => {
    e.preventDefault();
    const q = input.value.trim();
    if (q) location.href = `search.html?q=${encodeURIComponent(q)}`;
  });

  try {
    if (query) {
      document.getElementById("searchMeta").innerHTML = `<span class="eyebrow">RESULTS FOR</span><h2>${escapeHTML(query)}</h2>`;
      const data = await API.search(query);
      renderResults(data.results || []);
    } else if (genre) {
      document.getElementById("searchMeta").innerHTML = `<span class="eyebrow">GENRE</span><h2>${escapeHTML(genreName)}</h2>`;
      const data = await API.discover(genre);
      renderResults(data.results || []);
    } else {
      document.getElementById("searchMeta").innerHTML = "";
    }
  } catch (error) {
    document.getElementById("searchResults").innerHTML = `<div class="error-box"><h2>Search failed</h2><p>${escapeHTML(error.message)}</p></div>`;
  }
}

function renderResults(movies) {
  const results = document.getElementById("searchResults");
  const empty = document.getElementById("searchEmpty");
  if (!movies.length) {
    empty.textContent = "No movies found.";
    empty.style.display = "block";
    return;
  }
  empty.style.display = "none";
  results.innerHTML = movies.filter(m => m.poster_path).map(movieCard).join("");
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