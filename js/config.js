/* ------------------------------------------------------------------
   CineFlix configuration
   ------------------------------------------------------------------ */

// 1. TMDB metadata (posters, plots, seasons, episodes, cast...)
//    Paste your TMDB API Read Access Token between the quotes.
//    Get it from your TMDB account API settings.
window.TMDB_CONFIG = {
  ACCESS_TOKEN: "eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiJmODI0M2FkNWQ1Y2QxZWYwZWJlNWQ2YzViZmNjNTlmMiIsIm5iZiI6MTc4NjI3MzIwNS45ODU5OTk4LCJzdWIiOiI2YTc4NWRiNTI4NDMwZmViNTg2OGQ3OTgiLCJzY29wZXMiOlsiYXBpX3JlYWQiXSwidmVyc2lvbiI6MX0.rrPdW3yZFnQhSauAXPjmyMUNlxyPPSlUiRPVyzH1uKU",
  LANGUAGE: "en-US",
  REGION: "IN"
};

/* ------------------------------------------------------------------
   2. Nxsha embed player - https://nxsha.space/embed

   Every "Watch Now" button in the site builds an iframe URL from this
   block:

     movies : {BASE}/embed/movie/{tmdbId}
     series : {BASE}/embed/tv/{tmdbId}/{season}/{episode}

   Supported query parameters (documented on https://nxsha.space/embed):
     server              preferred server, e.g. "MbPly-[Multi-Lang]"
     one_server          never auto-fall-back to another node
     sub                 ISO 639-1 subtitle language, e.g. "en"
     lang                ISO 639-1 audio language, e.g. "en"
     disable_dl_button   hide the download button inside the player
     disable_app_ad      hide the app promo inside the player menu

   Leave DEFAULT_SERVER empty ("") to let Nxsha pick a node itself and
   fail over automatically.
   ------------------------------------------------------------------ */
window.NXSHA_CONFIG = {
  /*
    Master switch for the third-party embed.

    Nxsha is an unlicensed streaming aggregator. Embedding or linking to it from
    a PUBLIC site gets that site flagged by Google Safe Browsing ("Deceptive
    site ahead") because of the content and ad network behind the frame - and
    Firefox/Safari use the same lists. GitHub can also act on the repository.

    Set this to false (or add ?safe=1 to any player URL) for a public
    deployment: the player then shows the TMDB trailer instead and drops every
    outbound link to the provider.
  */
  ENABLED: true,

  // "https://web.nxsha.app" serves the same embed player - use it if one
  // host is blocked or unavailable for you.
  BASE: "https://nxsha.space",
  DEFAULT_SERVER: "",
  ONE_SERVER: false,
  SUBTITLE_LANG: "en",
  AUDIO_LANG: "en",
  HIDE_DOWNLOAD_BUTTON: false,
  HIDE_APP_PROMO: true,

  // Sent as the iframe's referrerpolicy. Some embed hosts refuse an unknown
  // Referer but accept none. Use "origin" or "" if "no-referrer" misbehaves.
  REFERRER_POLICY: "no-referrer",

  // How long to wait before showing the "player not starting?" panel.
  FALLBACK_HINT_DELAY_MS: 8000,

  // Shown in the server switcher under the player. Names come from the
  // public server list on https://nxsha.space/embed - edit freely.
  SERVERS: [
    "",
    "MbPly-[Multi-Lang]",
    "ZetPly-[Multi-Lang]",
    "OrVid-[Multi-Lang]",
    "QsPly-[Multi-Lang]",
    "Xuhd-[Multi-Lang]",
    "Ophm",
    "YFLIX",
    "Neon",
    "Cypher",
    "River",
    "Lnx",
    "Rive-Ophim",
    "Hindi",
    "ibdAsia",
    "Vnst-Prime"
  ]
};
