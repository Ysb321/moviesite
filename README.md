# CineFlix

A Netflix-style **movie and series** discovery website built with plain HTML, CSS and
JavaScript.

- **Metadata** comes from the TMDB API (posters, plots, cast, seasons, episodes).
- **Playback** is embedded from the [Nxsha embed player](https://nxsha.space/embed) —
  every card and details page has a **Watch Now** button.

## 1. Get a TMDB token

Create/log into a TMDB account and obtain the **API Read Access Token** from your API
settings.

TMDB documentation:
https://developer.themoviedb.org/docs/getting-started

## 2. Add the token

Open `js/config.js` and replace `PASTE_YOUR_TMDB_API_READ_ACCESS_TOKEN_HERE`
with your token.

## 3. Run it

Do not rely on opening `index.html` with `file://` if your browser blocks requests.
Use a local web server.

### VS Code

Install the Live Server extension, right-click `index.html`, and choose **Open with Live Server**.

### Python

From the project folder:

```
python -m http.server 5500
```

Then open `http://localhost:5500`.

## Included

- Netflix-style responsive UI
- Hero banner
- Trending (movies **and** series)
- Popular / Top Rated / Now Playing / Upcoming movies
- Trending / Popular / Currently Airing series
- Genre browsing for movies and series
- Search across movies and series with type filters
- Movie details and series details (season + episode browser)
- **Watch Now** on every card, hero, movie page, series page and episode row
- Cast/director/creator information
- YouTube trailers when available
- My List using localStorage (stores both movies and series)
- Mobile responsive layout
- TMDB attribution

## Deploying (free, and you never touch a certificate)

Plain static HTML/CSS/JS with no build step and every path relative, so both
root-domain and subpath deploys work. Every host below issues and renews the TLS
certificate for you — there is nothing to install or configure.

| Host              | How                                                                | You get                 |
| ----------------- | ------------------------------------------------------------------ | ----------------------- |
| **Netlify Drop**  | Drag this folder onto `app.netlify.com/drop` — no CLI, no account to start | `name.netlify.app` |
| **Cloudflare Pages** | Connect the repo, leave the build command empty, output `/`     | `name.pages.dev`        |
| **Surge**         | `npx surge .`                                                      | `name.surge.sh`         |
| **Vercel**        | Connect the repo, framework preset "Other"                         | `name.vercel.app`       |
| **Render**        | Static Site, publish directory `.`                                 | `name.onrender.com`     |

`netlify.toml` is included so Netlify does not have to guess the publish
directory. Serving over plain HTTP instead is not worth it: browsers label the
page "Not secure", several player features assume a secure context, and the free
hosts above redirect to HTTPS regardless.

## ⚠️ Read this before hosting the site publicly

The embed provider is an **unlicensed streaming aggregator**. Pages that embed or
link to such a host get flagged by **Google Safe Browsing** — the full-page
"Deceptive site ahead" / "dangerous site" warning — because of the content and
the ad network behind the frame. Google's own guidance lists *"deceptive
embedded resources"* as a social-engineering issue, and Firefox and Safari read
the same lists, so clearing it in one browser clears it everywhere. GitHub can
also act on the repository.

**This is not something a code change can work around: the flag follows the
embedded host, not your markup.**

For a public deployment, turn the embed off:

```js
// js/config.js
window.NXSHA_CONFIG = { ENABLED: false, /* ... */ };
```

Any player URL also accepts `?safe=1` to force it off for one page. In that mode
the watch page shows the TMDB trailer instead, hides the server switcher, and
**removes the `href` from every provider link** so no URL to the host remains in
the DOM for a crawler to find.

After the content is gone, ask Google to re-review:
**Search Console → Security & Manual Actions → Security Issues → Request review**.
Do not request it before the embed is removed — a rejected review just adds days.
Phishing flags clear in about a day, malware/unwanted-software flags take longer.

Keep `ENABLED: true` only on a deployment you control and are not publishing.

## Playback: Nxsha embed player

`js/embed.js` builds the iframe URL from a TMDB id, following the API documented on
https://nxsha.space/embed:

| Media  | Embed URL                                            |
| ------ | ---------------------------------------------------- |
| Movie  | `https://nxsha.space/embed/movie/{tmdbId}`           |
| Series | `https://nxsha.space/embed/tv/{tmdbId}/{season}/{episode}` |

Supported query parameters (all optional, all configurable in `js/config.js`):

| Parameter             | Meaning                                                    |
| --------------------- | ---------------------------------------------------------- |
| `server`              | Preferred server, e.g. `MbPly-[Multi-Lang]`                |
| `one_server`          | Disable automatic fail-over to another node                |
| `sub`                 | Subtitle language (ISO 639-1), e.g. `en`                   |
| `lang`                | Audio language (ISO 639-1), e.g. `en`                      |
| `disable_dl_button`   | Hide the download button in the player                     |
| `disable_app_ad`      | Hide the app promo in the player menu                      |

Download / watch endpoints used for the toolbar links:
`/dl/movie/{id}`, `/dl/tv/{id}/{season}/{episode}`, `/watch/movie/{id}`,
`/watch/tv/{id}/{season}/{episode}`.

### Configure it

```js
// js/config.js
window.NXSHA_CONFIG = {
  BASE: "https://nxsha.space",
  DEFAULT_SERVER: "",            // "" = let Nxsha pick a node and fail over
  ONE_SERVER: false,
  SUBTITLE_LANG: "en",
  AUDIO_LANG: "en",
  HIDE_DOWNLOAD_BUTTON: false,
  HIDE_APP_PROMO: true,
  SERVERS: [ "", "MbPly-[Multi-Lang]", "Ophm", /* ... */ ]
};
```

The empty entry renders as the **Auto** chip. Users can switch servers from the chips
under the player; the choice is written to the URL (`?server=...`) so it survives a
reload or a shared link.

### Watch page URLs

```
player.html?type=movie&id=550
player.html?type=tv&id=1399&s=1&e=1
player.html?type=tv&id=1399&s=2&e=5&server=Ophm
```

### If the embedded player does not play

A cross-origin iframe reports **no error** to the parent page when it is refused,
so a blocked embed looks like a silent black box. After
`FALLBACK_HINT_DELAY_MS` (8s by default) — or immediately via the
**ⓘ Player not working?** button in the toolbar — the watch page shows the exact
embed URL, a reload button, an "open in a new tab" link and a **Test connection**
probe. The probe runs a `no-cors` fetch from your own browser and tells the two
cases apart:

| Probe result                          | Meaning                                                                  |
| ------------------------------------- | ------------------------------------------------------------------------ |
| "`nxsha.space` answered…"             | The host is reachable, so the **frame** is being refused (its `X-Frame-Options` / CSP `frame-ancestors`) or the inner player stalled. Open it in its own tab. |
| "The request … never completed"       | Something on the viewer's side is blocking it: an ad/tracker blocker, DNS filter or firewall. |

Other things worth trying, in order:

1. **Open the player in a new tab** — rules out framing restrictions entirely.
2. **Switch server** with the chips under the player; individual nodes do go down.
3. **Switch host** — `web.nxsha.app` serves the same player:
   `NXSHA_CONFIG.BASE = "https://web.nxsha.app"`.
4. **Change the referrer policy** — `NXSHA_CONFIG.REFERRER_POLICY` defaults to
   `"no-referrer"` because embed hosts often reject an unknown `Referer` while
   accepting none. Try `"origin"` or `""` (omit the attribute) if it misbehaves.
5. **Disable tracker/ad blocking** for the page, or view the site in a top-level
   tab rather than nested inside another iframe.

Whether a third party lets you frame its player is entirely that provider's
decision and can change at any time — nothing in this repository can override it.

### Using your own licensed files instead

`js/licensed-sources.js` is optional and takes priority over the embed. Add a TMDB id
(optionally namespaced with `movie:` / `tv:`) pointing at a file you own or are
licensed to stream, and it plays in the native `<video>` element instead of the iframe.
`player.html?type=movie&id=550&video=https://…/movie.mp4` does the same for one link.

## Files

| File                     | Purpose                                                        |
| ------------------------ | -------------------------------------------------------------- |
| `js/config.js`           | TMDB token + Nxsha player settings                             |
| `js/api.js`              | TMDB endpoints for movies and series, formatting helpers        |
| `js/embed.js`            | Nxsha embed URL builder + iframe mounting                      |
| `js/media.js`            | Shared cards, Watch Now links, My List, trailer modal, toast    |
| `js/licensed-sources.js` | Optional self-hosted/licensed video overrides                  |
| `js/app.js`              | Home page rows and hero                                        |
| `js/movie.js`            | Movie details page                                             |
| `js/tv.js`               | Series details page with season/episode browser                |
| `js/search.js`           | Multi search (movies + series) and genre browsing               |
| `js/player.js`           | Watch page: embedded player, server switcher, episode picker    |
| `tests/embed-player.test.cjs` | jsdom harness that runs the real scripts against a stubbed TMDB layer |

## Tests

The harness loads the actual site scripts into jsdom through `<script src>` and
asserts the embed URLs, the player's server/episode behaviour, the Watch Now
links on every page and the fallback paths. It never touches the network, so it
cannot prove that a third-party host allows itself to be framed — only that this
code builds the right URLs and DOM.

```
npm install jsdom        # once; outside the repo is fine
node tests/embed-player.test.cjs
```

## Note

Only embed or host content you have the rights to stream. Verify that any third-party
embed provider is licensed for the media it serves and that embedding it is permitted
in your jurisdiction before you publish this site.

This product uses the TMDB API but is not endorsed or certified by TMDB.
