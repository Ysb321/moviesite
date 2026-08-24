document.addEventListener("DOMContentLoaded", initSearch);

const searchState = {
  query: "",
  genre: null,
  genreName: "",
  type: "all",       // "all" | "movie" | "tv"
  results: []
};

async function initSearch() {
  const params = new URLSearchParams(location.search);
  searchState.query = params.get("q") || "";
  searchState.genre = params.get("genre");
  searchState.genreName = params.get("name") || "Genre";

  const typeParam = params.get("type");
  searchState.type = searchState.genre
    ? (typeParam === "tv" ? "tv" : "movie")
    : (["all", "movie", "tv"].includes(typeParam) ? typeParam : "all");

  const input = document.getElementById("pageSearchInput");
  input.value = searchState.query;

  document.getElementById("pageSearchForm").addEventListener("submit", e => {
    e.preventDefault();
    const q = input.value.trim();
    if (q) location.href = `search.html?q=${encodeURIComponent(q)}`;
  });

  bindMediaActions();
  renderTabs();
  await runSearch();
}

function renderTabs() {
  const tabs = searchState.genre
    ? [["movie", "Movies"], ["tv", "Series"]]
    : [["all", "All"], ["movie", "Movies"], ["tv", "Series"]];

  document.getElementById("searchTabs").innerHTML = tabs.map(([value, label]) =>
    `<button class="filter-tab${value === searchState.type ? " active" : ""}" data-type-tab="${value}">${label}</button>`
  ).join("");

  document.getElementById("searchTabs").querySelectorAll("[data-type-tab]").forEach(tab => {
    tab.addEventListener("click", async () => {
      searchState.type = tab.dataset.typeTab;
      renderTabs();
      await runSearch();
    });
  });
}

async function runSearch() {
  const meta = document.getElementById("searchMeta");

  try {
    if (searchState.query) {
      meta.innerHTML = `<span class="eyebrow">RESULTS FOR</span><h2>${escapeHTML(searchState.query)}</h2>`;
      const data = await API.searchMulti(searchState.query);
      searchState.results = (data.results || []).filter(item => mediaType(item) !== "person");
      renderResults();
    } else if (searchState.genre) {
      meta.innerHTML = `<span class="eyebrow">${searchState.type === "tv" ? "SERIES GENRE" : "MOVIE GENRE"}</span><h2>${escapeHTML(searchState.genreName)}</h2>`;
      const data = searchState.type === "tv"
        ? await API.tvDiscover(searchState.genre)
        : await API.discover(searchState.genre);
      searchState.results = data.results || [];
      renderResults();
    } else {
      meta.innerHTML = "";
      searchState.results = [];
      renderResults();
    }
  } catch (error) {
    document.getElementById("searchResults").innerHTML =
      `<div class="error-box"><h2>Search failed</h2><p>${escapeHTML(error.message)}</p></div>`;
  }
}

function renderResults() {
  const results = document.getElementById("searchResults");
  const empty = document.getElementById("searchEmpty");

  const visible = searchState.type === "all"
    ? searchState.results
    : searchState.results.filter(item => mediaType(item) === searchState.type);

  if (!visible.length) {
    results.innerHTML = "";
    empty.textContent = searchState.query || searchState.genre ? "Nothing found." : "Type a movie or series name above to search.";
    empty.style.display = "block";
    return;
  }

  empty.style.display = "none";
  results.innerHTML = visible.filter(item => item.poster_path).map(mediaCard).join("");
}
