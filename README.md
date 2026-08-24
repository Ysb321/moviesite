# CineFlix

A Netflix-style movie discovery website built with plain HTML, CSS and JavaScript, powered by the TMDB API.

## 1. Get a TMDB token

Create/log into a TMDB account and obtain the **API Read Access Token** from your API settings.

TMDB documentation:
https://developer.themoviedb.org/docs/getting-started

## 2. Add the token

Open:

`js/config.js`

Replace:

`PASTE_YOUR_TMDB_API_READ_ACCESS_TOKEN_HERE`

with your token.

## 3. Run it

Do not rely on opening `index.html` with `file://` if your browser blocks requests. Use a local web server.

### VS Code

Install the Live Server extension, right-click `index.html`, and choose **Open with Live Server**.

### Python

From the project folder:

`python -m http.server 5500`

Then open:

`http://localhost:5500`

## Included

- Netflix-style responsive UI
- Hero banner
- Trending
- Popular
- Top Rated
- Now Playing
- Upcoming
- Genre browsing
- Search
- Movie details
- Cast/director information
- Similar movies
- YouTube trailers when available
- My List using localStorage
- Mobile responsive layout
- TMDB attribution

## Important

TMDB supplies movie metadata and images. This project does not provide movie video files. If you add a watch/player feature, use video sources you own or are licensed to stream.

For production, keep API credentials behind a server-side proxy rather than exposing them in browser JavaScript.


## Watch Now / Player

The project now includes `player.html`, a polished Netflix-style watch page.

From a movie details page, **Watch Now** opens:

`player.html?id=TMDB_ID`

For a licensed/owned MP4 source, add it in `js/licensed-sources.js`:

```js
window.LICENSED_VIDEO_SOURCES = {
  "12345": "https://your-domain.example/movie.mp4"
};
```

You can also pass a licensed source directly:

`player.html?id=12345&video=ENCODED_VIDEO_URL`

The player uses the browser's native HTML5 video controls and includes a cinematic backdrop, movie information, My List integration, and similar movies.

The player does not automatically connect to third-party movie-streaming endpoints. Use only video sources you own or are authorized to stream.
