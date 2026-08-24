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

## Note

Only embed or host content you have the rights to stream. Verify that any third-party
embed provider is licensed for the media it serves and that embedding it is permitted
in your jurisdiction before you publish this site.

This product uses the TMDB API but is not endorsed or certified by TMDB.
