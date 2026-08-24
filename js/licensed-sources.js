/*
  OPTIONAL: files you own or are licensed to stream yourself.

  Playback on this site is handled by the Nxsha embed player
  (see js/config.js -> NXSHA_CONFIG and js/embed.js). Anything listed
  here takes priority over the embed and plays in the native <video>
  element instead.

  Keys are TMDB ids, optionally namespaced by media type:
    "550"       -> matches the movie and the series with TMDB id 550
    "movie:550" -> matches only the movie
    "tv:1399"   -> matches only the series

  Example:
  window.LICENSED_VIDEO_SOURCES = {
    "movie:550": "https://your-domain.example/movies/fight-club.mp4"
  };

  The Watch page also accepts a direct file URL:
  player.html?type=movie&id=550&video=https%3A%2F%2Fyour-domain.example%2Fmovie.mp4

  Do not put secret API keys in this file.
*/
window.LICENSED_VIDEO_SOURCES = {};
