/* ------------------------------------------------------------------
   Nxsha embed player integration
   Docs: https://nxsha.space/embed

   Build the iframe URL for any TMDB id:
     movie -> https://nxsha.space/embed/movie/{tmdbId}
     tv    -> https://nxsha.space/embed/tv/{tmdbId}/{season}/{episode}
   ------------------------------------------------------------------ */

const NXSHA_FALLBACK_BASE = "https://nxsha.space";

// Full public server list from https://nxsha.space/embed (used when
// NXSHA_CONFIG.SERVERS is missing or empty).
const NXSHA_SERVER_LIST = [
  "MbPly-[Multi-Lang]", "ZetPly-[Multi-Lang]", "OrVid-[Multi-Lang]",
  "QsPly-[Multi-Lang]", "Xuhd-[Multi-Lang]", "Ophm", "Multi-Kil-[Multi-Lang]",
  "Omen", "YFLIX", "Neon", "Cypher", "Breach", "Vyse", "Fade", "Raze",
  "River", "Vid", "Lnx", "RPM", "MU4", "Rive-Ophim", "Gbru", "Hindi",
  "SkPrv", "ibdAsia", "Lug", "WbStrmr", "Vnst-Ophim", "Vnst-Alfa",
  "Vnst-Beta", "Vnst-Lamda", "Vnst-Prime", "Vnst-Gama", "Vnst-Sigma",
  "Vnst-Hexa", "Vnst-Catflix"
];

function nxshaConfig() {
  return window.NXSHA_CONFIG || {};
}

function nxshaBase() {
  return String(nxshaConfig().BASE || NXSHA_FALLBACK_BASE).replace(/\/+$/, "");
}

function nxshaServers() {
  const configured = nxshaConfig().SERVERS;
  return Array.isArray(configured) && configured.length ? configured : ["", ...NXSHA_SERVER_LIST];
}

/*
 * nxshaEmbedUrl("movie", 550)                      -> .../embed/movie/550?...
 * nxshaEmbedUrl("tv", 1399, 1, 1, {server:"Ophm"}) -> .../embed/tv/1399/1/1?server=Ophm
 */
function nxshaEmbedUrl(type, tmdbId, season, episode, options = {}) {
  const cfg = nxshaConfig();
  const isTv = type === "tv";
  const path = isTv
    ? `/embed/tv/${encodeURIComponent(tmdbId)}/${Number(season) || 1}/${Number(episode) || 1}`
    : `/embed/movie/${encodeURIComponent(tmdbId)}`;

  const query = new URLSearchParams();

  const server = options.server !== undefined ? options.server : cfg.DEFAULT_SERVER;
  if (server) query.set("server", server);

  if (options.oneServer !== undefined ? options.oneServer : cfg.ONE_SERVER) query.set("one_server", "true");

  const sub = options.sub !== undefined ? options.sub : cfg.SUBTITLE_LANG;
  if (sub) query.set("sub", sub);

  const lang = options.lang !== undefined ? options.lang : cfg.AUDIO_LANG;
  if (lang) query.set("lang", lang);

  if (options.hideDownloadButton !== undefined ? options.hideDownloadButton : cfg.HIDE_DOWNLOAD_BUTTON) {
    query.set("disable_dl_button", "true");
  }
  if (options.hideAppPromo !== undefined ? options.hideAppPromo : cfg.HIDE_APP_PROMO) {
    query.set("disable_app_ad", "true");
  }

  const qs = query.toString();
  return `${nxshaBase()}${path}${qs ? `?${qs}` : ""}`;
}

/* Human page + download endpoints (documented on /embed). */
function nxshaWatchUrl(type, tmdbId, season, episode) {
  return type === "tv"
    ? `${nxshaBase()}/watch/tv/${encodeURIComponent(tmdbId)}/${Number(season) || 1}/${Number(episode) || 1}`
    : `${nxshaBase()}/watch/movie/${encodeURIComponent(tmdbId)}`;
}

function nxshaDownloadUrl(type, tmdbId, season, episode) {
  return type === "tv"
    ? `${nxshaBase()}/dl/tv/${encodeURIComponent(tmdbId)}/${Number(season) || 1}/${Number(episode) || 1}`
    : `${nxshaBase()}/dl/movie/${encodeURIComponent(tmdbId)}`;
}

/*
 * Mounts the Nxsha iframe into `container`. Returns the iframe element.
 */
function mountNxshaFrame(container, { type, tmdbId, season, episode, server, title, referrerPolicy } = {}) {
  if (!container) return null;

  const cfg = nxshaConfig();
  const url = nxshaEmbedUrl(type, tmdbId, season, episode, { server });
  const frame = document.createElement("iframe");

  frame.className = "embed-frame";
  frame.src = url;
  frame.title = title ? `Watch ${title}` : "Nxsha player";
  frame.setAttribute("allow", "autoplay; fullscreen; picture-in-picture; encrypted-media; web-share; clipboard-write");
  frame.setAttribute("allowfullscreen", "");

  // Embed hosts often reject an unknown Referer while accepting none at all.
  // Set REFERRER_POLICY to "" to omit the attribute entirely.
  const policy = referrerPolicy !== undefined
    ? referrerPolicy
    : (cfg.REFERRER_POLICY !== undefined ? cfg.REFERRER_POLICY : "no-referrer");
  if (policy) frame.setAttribute("referrerpolicy", policy);
  frame.setAttribute("loading", "eager");

  container.replaceChildren(frame);
  return frame;
}
