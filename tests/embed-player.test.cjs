/*
 * Verification harness for CineFlix.
 *
 * Loads the REAL site scripts (config.js, api.js, embed.js, media.js, app.js,
 * player.js, tv.js, search.js) into jsdom the way a browser does - through
 * <script src>, with the local files served by an interceptor - stubs the TMDB
 * fetch layer, and asserts the Nxsha embed integration end to end.
 *
 * It does NOT touch the network and does not prove anything about whether a
 * third-party host allows itself to be framed; it proves that our code builds
 * the right URLs and DOM, and that the player's own failure paths behave.
 *
 * Setup:  npm install jsdom      (outside the repo is fine, e.g. in ~/)
 * Run:    node tests/embed-player.test.cjs
 */
const fs = require("fs");
const path = require("path");
const { JSDOM, requestInterceptor } = require("jsdom");

const ROOT = path.join(__dirname, "..");
let failures = 0;
let checks = 0;

function ok(label, cond, extra = "") {
  checks++;
  if (cond) console.log(`  PASS  ${label}`);
  else { failures++; console.log(`  FAIL  ${label}${extra ? ` -> ${extra}` : ""}`); }
}
function eq(label, actual, expected) {
  ok(label, actual === expected, `expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

/* ----------------------------- TMDB fixtures ----------------------------- */

const movieDetails = {
  id: 550, title: "Fight Club", original_title: "Fight Club", media_type: "movie",
  overview: "A ticking-time-bomb insomniac.", release_date: "1999-10-15",
  vote_average: 8.4, runtime: 139, poster_path: "/a.jpg", backdrop_path: "/b.jpg",
  genres: [{ name: "Drama" }], status: "Released", original_language: "en",
  credits: { cast: [{ name: "Brad Pitt" }], crew: [{ job: "Director", name: "David Fincher" }] },
  videos: { results: [{ site: "YouTube", type: "Trailer", key: "abc123", official: true }] },
  similar: { results: [{ id: 680, title: "Pulp Fiction", media_type: "movie", poster_path: "/p.jpg", vote_average: 8.5, release_date: "1994-09-10" }] },
  recommendations: { results: [] }
};

const tvDetails = {
  id: 1399, name: "Game of Thrones", original_name: "Game of Thrones", media_type: "tv",
  overview: "Seven noble families fight for control.", first_air_date: "2011-04-17",
  vote_average: 8.4, number_of_seasons: 2, number_of_episodes: 5,
  poster_path: "/g.jpg", backdrop_path: "/gb.jpg", status: "Ended",
  genres: [{ name: "Drama" }], created_by: [{ name: "David Benioff" }], networks: [{ name: "HBO" }],
  seasons: [
    { season_number: 0, name: "Specials", episode_count: 2 },
    { season_number: 1, name: "Season 1", episode_count: 3 },
    { season_number: 2, name: "Season 2", episode_count: 2 }
  ],
  credits: { cast: [{ name: "Emilia Clarke" }] },
  videos: { results: [{ site: "YouTube", type: "Trailer", key: "xyz", official: true }] },
  similar: { results: [{ id: 125988, name: "Silo", media_type: "tv", poster_path: "/s.jpg", vote_average: 8.2, first_air_date: "2023-05-04" }] },
  recommendations: { results: [] }
};

const seasons = {
  0: { episodes: [
    { episode_number: 1, name: "Making Of", overview: "Behind the scenes.", air_date: "2011-01-01", runtime: 20, still_path: "/sp.jpg" },
    { episode_number: 2, name: "Cast Q&A", overview: "Interviews.", air_date: "2011-02-01", runtime: 15, still_path: "/sp2.jpg" }
  ] },
  1: { episodes: [
    { episode_number: 1, name: "Winter Is Coming", overview: "Ned leaves Winterfell.", air_date: "2011-04-17", runtime: 62, still_path: "/e1.jpg" },
    { episode_number: 2, name: "The Kingsroad", overview: "The group travels south.", air_date: "2011-04-24", runtime: 56, still_path: "/e2.jpg" },
    { episode_number: 3, name: "Lord Snow", overview: "Jon begins training.", air_date: "2011-05-01", runtime: 58, still_path: "/e3.jpg" }
  ] },
  2: { episodes: [
    { episode_number: 1, name: "The North Remembers", overview: "Tyrion arrives.", air_date: "2012-04-01", runtime: 53, still_path: "/f1.jpg" },
    { episode_number: 2, name: "The Night Lands", overview: "Arya travels.", air_date: "2012-04-08", runtime: 54, still_path: "/f2.jpg" }
  ] }
};

const trendingAll = { results: [
  { id: 550, title: "Fight Club", media_type: "movie", poster_path: "/a.jpg", backdrop_path: "/b.jpg", vote_average: 8.4, release_date: "1999-10-15", overview: "o" },
  { id: 1399, name: "Game of Thrones", media_type: "tv", poster_path: "/g.jpg", backdrop_path: "/gb.jpg", vote_average: 8.4, first_air_date: "2011-04-17", overview: "o" }
] };

const searchMulti = { results: [
  { id: 550, title: "Fight Club", media_type: "movie", poster_path: "/a.jpg", vote_average: 8.4, release_date: "1999-10-15" },
  { id: 125988, name: "Silo", media_type: "tv", poster_path: "/s.jpg", vote_average: 8.2, first_air_date: "2023-05-04" },
  { id: 99, name: "Some Person", media_type: "person", profile_path: "/x.jpg" }
] };

function tmdbStub(url) {
  const u = new URL(url);
  const p = u.pathname.replace(/^\/3/, "");
  const body = (() => {
    if (p.startsWith("/trending/")) return trendingAll;
    if (/^\/movie\/\d+$/.test(p)) return movieDetails;
    if (/^\/tv\/\d+$/.test(p)) return tvDetails;
    const season = p.match(/^\/tv\/\d+\/season\/(\d+)$/);
    if (season) return seasons[Number(season[1])];
    if (p === "/search/multi") return searchMulti;
    if (p === "/genre/movie/list") return { genres: [{ id: 28, name: "Action" }] };
    if (p === "/genre/tv/list") return { genres: [{ id: 18, name: "Drama" }] };
    if (p.startsWith("/discover")) return { results: trendingAll.results };
    // /movie/popular, /movie/now_playing, /tv/popular, /tv/on_the_air, ...
    if (p.startsWith("/movie/") || p.startsWith("/tv/")) return { results: trendingAll.results };
    return { results: [] };
  })();
  return Promise.resolve({
    ok: true, status: 200,
    json: () => Promise.resolve(body),
    text: () => Promise.resolve(JSON.stringify(body))
  });
}

/* ------------------------------ page loader ------------------------------ */

const localInterceptor = requestInterceptor(request => {
  let u;
  try { u = new URL(request.url); } catch { return new Response("", { headers: { "Content-Type": "text/plain" } }); }
  if (u.hostname !== "localhost") return new Response("", { headers: { "Content-Type": "text/plain" } });

  const rel = decodeURIComponent(u.pathname).replace(/^\/moviesite\//, "/");
  const file = path.join(ROOT, rel);
  const body = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
  const type = file.endsWith(".js") ? "application/javascript" : "text/plain";
  return new Response(body, { headers: { "Content-Type": type } });
});

function loadPage(file, url) {
  const html = fs.readFileSync(path.join(ROOT, file), "utf8");
  const dom = new JSDOM(html, {
    url,
    runScripts: "dangerously",
    resources: { interceptors: [localInterceptor] },
    pretendToBeVisual: true,
    beforeParse(window) {
      window.fetch = tmdbStub;
      window.Element.prototype.scrollIntoView = function () {};
    }
  });
  return new Promise(resolve => {
    const done = () => resolve(dom.window);
    if (dom.window.document.readyState === "complete") return done();
    dom.window.addEventListener("load", done, { once: true });
    setTimeout(done, 2000);
  });
}

const tick = (ms = 0) => new Promise(r => setTimeout(r, ms));
const click = (window, el) => el.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));

/* -------------------------------- tests --------------------------------- */

async function testEmbedUrls(w) {
  console.log("\n[1] js/embed.js -> Nxsha embed URLs");
  eq("movie embed url", w.nxshaEmbedUrl("movie", 550),
    "https://nxsha.space/embed/movie/550?sub=en&lang=en&disable_app_ad=true");
  eq("tv embed url with season/episode + server", w.nxshaEmbedUrl("tv", 1399, 2, 5, { server: "Ophm" }),
    "https://nxsha.space/embed/tv/1399/2/5?server=Ophm&sub=en&lang=en&disable_app_ad=true");
  eq("one_server flag", w.nxshaEmbedUrl("movie", 550, null, null, { oneServer: true, server: "Ophm" }),
    "https://nxsha.space/embed/movie/550?server=Ophm&one_server=true&sub=en&lang=en&disable_app_ad=true");
  eq("download url (tv)", w.nxshaDownloadUrl("tv", 1399, 1, 2), "https://nxsha.space/dl/tv/1399/1/2");
  eq("watch url (movie)", w.nxshaWatchUrl("movie", 550), "https://nxsha.space/watch/movie/550");
  ok("server list exposed", Array.isArray(w.nxshaServers()) && w.nxshaServers().includes("MbPly-[Multi-Lang]"));
}

async function testPlayerTv() {
  console.log("\n[2] player.html?type=tv&id=1399&s=1&e=1");
  const w = await loadPage("player.html", "http://localhost/player.html?type=tv&id=1399&s=1&e=1");
  await tick(80);

  const frame = w.document.querySelector("#playerFrame iframe");
  ok("Nxsha iframe mounted", !!frame);
  eq("iframe src", frame?.getAttribute("src"),
    "https://nxsha.space/embed/tv/1399/1/1?sub=en&lang=en&disable_app_ad=true");
  eq("iframe allow", frame?.getAttribute("allow"),
    "autoplay; fullscreen; picture-in-picture; encrypted-media; web-share; clipboard-write");
  ok("iframe allowfullscreen", frame?.hasAttribute("allowfullscreen"));

  const chips = [...w.document.querySelectorAll("#serverChips .server-chip")];
  eq("server chips rendered", chips.length, w.NXSHA_CONFIG.SERVERS.length);
  eq("first chip is Auto", chips[0]?.textContent, "Auto");
  ok("Auto chip active by default", chips[0]?.classList.contains("active"));
  ok("server chip value preserved", chips[1]?.dataset.server === "MbPly-[Multi-Lang]",
    `dataset.server=${chips[1]?.dataset.server}`);

  eq("episode panel visible", w.document.getElementById("episodePanel").hidden, false);
  eq("all playable seasons listed (incl. specials)",
    w.document.querySelectorAll("#seasonTabs .season-tab").length, 3);
  eq("episodes rendered", w.document.querySelectorAll("#episodeList .episode-card").length, 3);
  ok("episode 1 marked active", w.document.querySelector("#episodeList .episode-card").classList.contains("active"));

  eq("title", w.document.getElementById("watchTitle").textContent, "Game of Thrones");
  eq("now playing label", w.document.getElementById("nowPlayingText").textContent, "Game of Thrones · S1:E1");
  eq("details link", w.document.getElementById("detailsLink").getAttribute("href"), "tv.html?id=1399");
  eq("nxsha external link", w.document.getElementById("openExternal").getAttribute("href"),
    "https://nxsha.space/watch/tv/1399/1/1");
  eq("download link", w.document.getElementById("downloadLink").getAttribute("href"),
    "https://nxsha.space/dl/tv/1399/1/1");
  eq("prev episode hidden on first ep", w.document.getElementById("prevEpisode").hidden, true);
  eq("next episode shown", w.document.getElementById("nextEpisode").hidden, false);

  click(w, w.document.querySelectorAll("#episodeList .episode-card")[1]);
  await tick(20);
  eq("episode switch remounts iframe", w.document.querySelector("#playerFrame iframe").getAttribute("src"),
    "https://nxsha.space/embed/tv/1399/1/2?sub=en&lang=en&disable_app_ad=true");
  eq("url synced", w.location.search, "?type=tv&id=1399&s=1&e=2");
  eq("now playing label updated", w.document.getElementById("nowPlayingText").textContent, "Game of Thrones · S1:E2");

  click(w, w.document.querySelectorAll("#seasonTabs .season-tab")[2]);   // Specials, S1, S2
  await tick(40);
  eq("season 2 title", w.document.getElementById("seasonTitle").textContent, "Season 2");
  eq("season 2 episodes", w.document.querySelectorAll("#episodeList .episode-card").length, 2);
  eq("browsing season 2 keeps S1:E2 playing", w.document.querySelector("#playerFrame iframe").getAttribute("src"),
    "https://nxsha.space/embed/tv/1399/1/2?sub=en&lang=en&disable_app_ad=true");
  eq("url unchanged while browsing", w.location.search, "?type=tv&id=1399&s=1&e=2");
  eq("nav still points at season 1", w.document.getElementById("nextEpisode").dataset.season, "1");
  eq("season 2 cards not marked active", w.document.querySelectorAll("#episodeList .episode-card.active").length, 0);

  click(w, w.document.querySelectorAll("#episodeList .episode-card")[0]);
  await tick(30);
  eq("picking S2E1 remounts iframe", w.document.querySelector("#playerFrame iframe").getAttribute("src"),
    "https://nxsha.space/embed/tv/1399/2/1?sub=en&lang=en&disable_app_ad=true");
  eq("url follows playback", w.location.search, "?type=tv&id=1399&s=2&e=1");

  click(w, w.document.querySelectorAll("#seasonTabs .season-tab")[1]);   // back to S1
  await tick(30);
  click(w, w.document.querySelectorAll("#episodeList .episode-card")[1]);
  await tick(30);

  const chip = [...w.document.querySelectorAll("#serverChips .server-chip")].find(c => c.dataset.server === "YFLIX");
  click(w, chip);
  await tick(20);
  eq("server switch remounts iframe", w.document.querySelector("#playerFrame iframe").getAttribute("src"),
    "https://nxsha.space/embed/tv/1399/1/2?server=YFLIX&sub=en&lang=en&disable_app_ad=true");
  eq("server in url", new URLSearchParams(w.location.search).get("server"), "YFLIX");
  ok("chip active state", chip.classList.contains("active"));
}

async function testPlayerMovie() {
  console.log("\n[3] player.html?type=movie&id=550");
  const w = await loadPage("player.html", "http://localhost/player.html?type=movie&id=550");
  await tick(80);

  eq("movie iframe src", w.document.querySelector("#playerFrame iframe")?.getAttribute("src"),
    "https://nxsha.space/embed/movie/550?sub=en&lang=en&disable_app_ad=true");
  eq("episode panel hidden for movies", w.document.getElementById("episodePanel").hidden, true);
  eq("details link", w.document.getElementById("detailsLink").getAttribute("href"), "movie.html?id=550");
  eq("title", w.document.getElementById("watchTitle").textContent, "Fight Club");
  eq("similar row rendered", w.document.querySelectorAll("#similarMovies .movie-card").length, 1);
  eq("similar card watch link", w.document.querySelector("#similarMovies .watch-btn").getAttribute("href"),
    "player.html?type=movie&id=680");
}

async function testLicensedOverride() {
  console.log("\n[4] licensed direct file override (?video=)");
  const w = await loadPage("player.html",
    "http://localhost/player.html?type=movie&id=550&video=" + encodeURIComponent("https://example.org/club.mp4"));
  await tick(80);

  eq("no iframe when a licensed file exists", w.document.querySelectorAll("#playerFrame iframe").length, 0);
  eq("native video used", w.document.getElementById("videoPlayer").getAttribute("src"), "https://example.org/club.mp4");
  eq("server bar hidden", w.document.querySelector(".server-bar").classList.contains("hidden"), true);
  eq("fallback panel not used for direct files",
    w.document.getElementById("playerFallback").classList.contains("hidden"), true);
}

async function testHome() {
  console.log("\n[5] index.html home rows + hero");
  const w = await loadPage("index.html", "http://localhost/index.html");
  await tick(120);

  eq("hero Watch Now -> player", w.document.querySelector(".hero-actions .btn-light").getAttribute("href"),
    "player.html?type=movie&id=550");
  eq("hero More Info -> details", w.document.querySelectorAll(".hero-actions .btn-dark")[0].getAttribute("href"),
    "movie.html?id=550");

  for (const row of ["trending", "popular", "tvTrending", "nowPlaying", "tvPopular", "topRated", "tvOnTheAir", "upcoming"]) {
    const cards = w.document.querySelectorAll(`#${row} .movie-card`);
    ok(`${row} row has cards with Watch Now`,
      cards.length > 0 && w.document.querySelectorAll(`#${row} .watch-btn`).length === cards.length);
  }

  const tvCard = w.document.querySelector('#tvTrending .movie-card[data-type="tv"]');
  ok("series card detected", !!tvCard);
  eq("series card watch url", tvCard.querySelector(".watch-btn").getAttribute("href"),
    "player.html?type=tv&id=1399&s=1&e=1");
  eq("series card details url", tvCard.querySelector(".movie-title").getAttribute("href"), "tv.html?id=1399");
  eq("series badge", tvCard.querySelector(".type-badge").textContent, "SERIES");

  click(w, tvCard.querySelector('[data-action="add"]'));
  await tick(10);
  const list = JSON.parse(w.localStorage.getItem("cineflix_mylist"));
  eq("my list stored with media_type", list[0].media_type, "tv");
  eq("my list rendered", w.document.querySelectorAll("#myList .movie-card").length, 1);
  eq("my list series links to tv page", w.document.querySelector("#myList .movie-title").getAttribute("href"),
    "tv.html?id=1399");
  eq("my list watch link", w.document.querySelector("#myList .watch-btn").getAttribute("href"),
    "player.html?type=tv&id=1399&s=1&e=1");

  click(w, w.document.querySelector('[data-genre-tab="tv"]'));
  await tick(40);
  eq("tv genre grid", w.document.querySelector("#genreGrid .genre-card").getAttribute("href"),
    "search.html?type=tv&genre=18&name=Drama");
}

async function testTvDetails() {
  console.log("\n[6] tv.html series details page");
  const w = await loadPage("tv.html", "http://localhost/tv.html?id=1399");
  await tick(120);

  eq("watch now -> first episode", w.document.querySelector(".details-actions .btn-light").getAttribute("href"),
    "player.html?type=tv&id=1399&s=1&e=1");
  eq("season tabs incl. specials", w.document.querySelectorAll("#detailSeasonTabs .season-tab").length, 3);
  eq("details default to season 1",
    w.document.querySelectorAll("#detailSeasonTabs .season-tab")[1].classList.contains("active"), true);
  eq("episodes listed", w.document.querySelectorAll("#detailEpisodeList .episode-card").length, 3);
  eq("episode 3 watch link", w.document.querySelectorAll("#detailEpisodeList .episode-card")[2].getAttribute("href"),
    "player.html?type=tv&id=1399&s=1&e=3");
  eq("similar series card links to tv page", w.document.querySelector("#similarShows .movie-title").getAttribute("href"),
    "tv.html?id=125988");
}

async function testMovieDetails() {
  console.log("\n[7] movie.html details page");
  const w = await loadPage("movie.html", "http://localhost/movie.html?id=550");
  await tick(120);

  eq("watch now -> player", w.document.querySelector(".details-actions .btn-light").getAttribute("href"),
    "player.html?type=movie&id=550");
  eq("similar movie watch link", w.document.querySelector("#similarMovies .watch-btn").getAttribute("href"),
    "player.html?type=movie&id=680");
}

async function testSearch() {
  console.log("\n[8] search.html multi search + filters");
  const w = await loadPage("search.html", "http://localhost/search.html?q=fight");
  await tick(120);

  eq("people excluded", w.document.querySelectorAll("#searchResults .movie-card").length, 2);
  eq("tabs rendered", w.document.querySelectorAll("#searchTabs .filter-tab").length, 3);

  click(w, [...w.document.querySelectorAll("[data-type-tab]")].find(t => t.dataset.typeTab === "tv"));
  await tick(40);
  eq("series filter", w.document.querySelectorAll("#searchResults .movie-card").length, 1);
  eq("series result links to tv page", w.document.querySelector("#searchResults .movie-title").getAttribute("href"),
    "tv.html?id=125988");

  click(w, [...w.document.querySelectorAll("[data-type-tab]")].find(t => t.dataset.typeTab === "movie"));
  await tick(40);
  eq("movie filter", w.document.querySelectorAll("#searchResults .movie-card").length, 1);
  eq("movie result watch link", w.document.querySelector("#searchResults .watch-btn").getAttribute("href"),
    "player.html?type=movie&id=550");

  const genrePage = await loadPage("search.html", "http://localhost/search.html?type=tv&genre=18&name=Drama");
  await tick(120);
  eq("genre tabs only movie/series", genrePage.document.querySelectorAll("#searchTabs .filter-tab").length, 2);
  ok("genre results rendered", genrePage.document.querySelectorAll("#searchResults .movie-card").length > 0);
}

async function testFallbackHint() {
  console.log("\n[9] 'player not starting?' fallback panel");
  const w = await loadPage("player.html", "http://localhost/player.html?type=movie&id=550");
  await tick(80);

  const expected = "https://nxsha.space/embed/movie/550?sub=en&lang=en&disable_app_ad=true";
  const box = w.document.getElementById("playerFallback");

  eq("hidden right after mount", box.classList.contains("hidden"), true);
  eq("panel exposes the exact embed url", w.document.getElementById("fallbackUrl").textContent, expected);
  eq("open-in-tab points at the embed", w.document.getElementById("fallbackOpen").getAttribute("href"), expected);

  w.NXSHA_CONFIG.FALLBACK_HINT_DELAY_MS = 40;
  click(w, [...w.document.querySelectorAll("#serverChips .server-chip")].find(c => c.dataset.server === "Ophm"));
  eq("hidden again immediately after remount", box.classList.contains("hidden"), true);
  await tick(220);
  eq("revealed once the delay passes", box.classList.contains("hidden"), false);

  click(w, w.document.getElementById("reloadPlayer"));
  eq("reload hides the panel", box.classList.contains("hidden"), true);
  eq("reload rebuilds the iframe with the chosen server",
    w.document.querySelector("#playerFrame iframe").getAttribute("src"),
    "https://nxsha.space/embed/movie/550?server=Ophm&sub=en&lang=en&disable_app_ad=true");
}

async function testProbe() {
  console.log("\n[10] in-browser connection probe");
  const w = await loadPage("player.html", "http://localhost/player.html?type=movie&id=550");
  await tick(80);

  eq("iframe sends no referrer by default",
    w.document.querySelector("#playerFrame iframe").getAttribute("referrerpolicy"), "no-referrer");
  eq("panel hidden until asked", w.document.getElementById("playerFallback").classList.contains("hidden"), true);
  click(w, w.document.getElementById("playerHelpToggle"));
  eq("help toggle reveals panel", w.document.getElementById("playerFallback").classList.contains("hidden"), false);

  const out = w.document.getElementById("probeResult");

  w.fetch = async () => ({ ok: true });                                    // host answers
  click(w, w.document.getElementById("probeButton"));
  await tick(30);
  ok("reachable host -> 'frame is being refused' verdict",
    /answered, so it is reachable/.test(out.textContent) && out.textContent.includes("nxsha.space"),
    out.textContent);
  ok("reachable host -> warn styling", out.classList.contains("probe-warn"));

  w.fetch = async () => { throw new TypeError("Failed to fetch"); };       // blocked
  click(w, w.document.getElementById("probeButton"));
  await tick(30);
  ok("blocked host -> blocker verdict", /never completed/.test(out.textContent), out.textContent);
  ok("blocked host -> error styling", out.classList.contains("probe-bad"));
}

async function testSafeMode() {
  console.log("\n[12] safe mode - public deployment without the third-party embed");
  const w = await loadPage("player.html", "http://localhost/player.html?type=movie&id=550&safe=1");
  await tick(80);

  eq("no nxsha frame", w.document.querySelectorAll("#playerFrame iframe[src*='nxsha']").length, 0);
  eq("trailer shown instead", w.document.querySelector("#playerFrame iframe")?.getAttribute("src"),
    "https://www.youtube.com/embed/abc123");
  eq("server bar hidden", w.document.querySelector(".server-bar").classList.contains("hidden"), true);
  eq("open-on-provider link hidden", w.document.getElementById("openExternal").classList.contains("hidden"), true);
  eq("download link hidden", w.document.getElementById("downloadLink").classList.contains("hidden"), true);
  eq("help toggle hidden", w.document.getElementById("playerHelpToggle").classList.contains("hidden"), true);
  eq("fallback panel hidden", w.document.getElementById("playerFallback").classList.contains("hidden"), true);
  ok("credit line rewritten", /disabled on this deployment/.test(w.document.querySelector(".player-credit").textContent),
    w.document.querySelector(".player-credit").textContent);
  eq("details link still works", w.document.getElementById("detailsLink").getAttribute("href"), "movie.html?id=550");
  ok("no outbound provider link anywhere in the page",
    !w.document.body.innerHTML.includes("nxsha.space/dl") && !w.document.body.innerHTML.includes("nxsha.space/watch"),
    "found a provider link");

  const w2 = await loadPage("player.html", "http://localhost/player.html?type=tv&id=1399&s=1&e=1");
  await tick(80);
  ok("embed on by default", !!w2.document.querySelector("#playerFrame iframe[src*='nxsha']"));
  w2.NXSHA_CONFIG.ENABLED = false;
  click(w2, [...w2.document.querySelectorAll("#serverChips .server-chip")].find(c => c.dataset.server === "Ophm"));
  await tick(40);
  eq("config flag drops the frame on remount",
    w2.document.querySelectorAll("#playerFrame iframe[src*='nxsha']").length, 0);
  eq("series trailer used instead", w2.document.querySelector("#playerFrame iframe")?.getAttribute("src"),
    "https://www.youtube.com/embed/xyz");
}

async function testSubpathDeploy() {
  console.log("\n[13] deployed under a subpath (e.g. user.github.io/moviesite/)");
  const w = await loadPage("player.html", "http://localhost/moviesite/player.html?type=tv&id=1399&s=1&e=1");
  await tick(100);

  eq("scripts still resolve under a subpath",
    w.document.querySelector("#playerFrame iframe")?.getAttribute("src"),
    "https://nxsha.space/embed/tv/1399/1/1?sub=en&lang=en&disable_app_ad=true");
  eq("episodes loaded", w.document.querySelectorAll("#episodeList .episode-card").length, 3);

  click(w, w.document.querySelectorAll("#episodeList .episode-card")[2]);
  await tick(30);
  eq("replaceState keeps the subpath", w.location.pathname, "/moviesite/player.html");
  eq("replaceState keeps the query", w.location.search, "?type=tv&id=1399&s=1&e=3");
  eq("remounted under the subpath", w.document.querySelector("#playerFrame iframe").getAttribute("src"),
    "https://nxsha.space/embed/tv/1399/1/3?sub=en&lang=en&disable_app_ad=true");
  eq("details link stays relative", w.document.getElementById("detailsLink").getAttribute("href"), "tv.html?id=1399");
}

async function testHtmlWiring() {
  console.log("\n[11] script wiring in every page");
  for (const file of ["index.html", "movie.html", "tv.html", "search.html", "player.html"]) {
    const html = fs.readFileSync(path.join(ROOT, file), "utf8");
    const srcs = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
    ok(`${file} loads embed.js + media.js in order`,
      /config\.js,js\/api\.js,js\/licensed-sources\.js,js\/embed\.js,js\/media\.js/.test(srcs.join(",")),
      srcs.join(","));
    for (const s of srcs) ok(`${file}: ${s} exists`, fs.existsSync(path.join(ROOT, s)));
  }
}

(async () => {
  await testEmbedUrls(await loadPage("player.html", "http://localhost/player.html?type=movie&id=550"));
  await testPlayerTv();
  await testPlayerMovie();
  await testLicensedOverride();
  await testHome();
  await testTvDetails();
  await testMovieDetails();
  await testSearch();
  await testFallbackHint();
  await testProbe();
  await testSafeMode();
  await testSubpathDeploy();
  await testHtmlWiring();

  console.log(`\n${checks - failures}/${checks} checks passed`);
  process.exit(failures ? 1 : 0);
})();
