# Blue & White 3D Gerbera Bouquet — For Mongmong

A full-stack interactive 3D floral bouquet experience with a Python backend and a WebGL/Three.js frontend.

## How to Open

1. Double-click **`Open Bouquet.bat`** (or run `python server.py` inside this folder).
2. Your browser will automatically open to `http://127.0.0.1:8080`.
3. Click **Open Your Bouquet** to reveal the 3D arrangement and begin playing **Powfu — *a castle by the sea*** on repeat.

## Project Structure

- `server.py` — Multi-threaded Python backend server (`http.server`) serving the frontend, REST APIs, and range-enabled audio streaming.
- `backend/bouquet_engine.py` — Procedural botanical blueprint generator (33 blue & white Gerbera daisies, eucalyptus/salal foliage, baby's breath clusters) and persistent note configuration.
- `frontend/index.html`, `frontend/styles.css` — Frosted editorial UI, entrance reveal, camera controls, and music dock.
- `frontend/js/gerbera3d.js` — Realistic 3D Gerbera daisy builder (3 staggered ray-floret rings, Fibonacci-spiral 3D disc florets, calyxes, curved stems, luxury paper wrap, and satin ribbon bow).
- `frontend/js/music.js` — Dual-mode repeat music engine (YouTube IFrame player for Powfu's *a castle by the sea* + persistent local audio upload fallback).
- `data/` — Persisted `bouquet_blueprint.json` and `note.json`.
- `assets/audio/` — Optional folder for a local `.mp3`/`.m4a`/`.wav` file (saved here automatically if you click **Add MP3** in the player).

