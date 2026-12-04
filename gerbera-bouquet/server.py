"""Full-stack backend server for the 3D Blue & White Gerbera Bouquet."""

from __future__ import annotations

import argparse
import json
import mimetypes
import re
import socket
import threading
import time
import urllib.parse
import webbrowser
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from backend.bouquet_engine import (
    AUDIO_DIR,
    DATA_DIR,
    PHOTOS_DIR,
    add_reason,
    ensure_directories,
    find_local_audio,
    list_photos,
    list_reasons,
    load_note,
    load_or_create_blueprint,
    save_photo_caption,
)

ROOT_DIR = Path(__file__).resolve().parent
FRONTEND_DIR = ROOT_DIR / "frontend"
START_TIME = time.time()
MAX_AUDIO_UPLOAD_BYTES = 35 * 1024 * 1024  # 35 MB

# Ensure Windows registry quirks don't serve .js as text/plain
mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("application/javascript", ".mjs")
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("audio/mpeg", ".mp3")
mimetypes.add_type("audio/mp4", ".m4a")
mimetypes.add_type("audio/ogg", ".ogg")


def _safe_filename(name: str) -> str:
    base = Path(name).name
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "_", base).strip("._")
    if not cleaned:
        cleaned = "castle_by_the_sea.mp3"
    return cleaned[:100]


class BouquetRequestHandler(BaseHTTPRequestHandler):
    server_version = "GerberaBouquetHTTP/1.0"

    def log_message(self, format: str, *args: object) -> None:
        # Keep console clean while logging API / error traffic concisely
        if args and str(args[0]).startswith(("GET /api", "POST /api", "DELETE /api")):
            print(f"[API] {self.address_string()} - {format % args}")

    def _send_json(self, payload: object, status: int = HTTPStatus.OK) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _send_file(self, file_path: Path) -> None:
        if not file_path.is_file():
            self.send_error(HTTPStatus.NOT_FOUND, "File not found")
            return
        mime_type, _ = mimetypes.guess_type(str(file_path))
        content_type = mime_type or "application/octet-stream"
        data = file_path.read_bytes()
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(data)

    def _stream_audio(self, audio_path: Path) -> None:
        file_size = audio_path.stat().st_size
        mime_type, _ = mimetypes.guess_type(str(audio_path))
        content_type = mime_type or "audio/mpeg"
        range_header = self.headers.get("Range")

        start = 0
        end = file_size - 1
        status = HTTPStatus.OK

        if range_header and range_header.startswith("bytes="):
            spec = range_header[6:].split(",")[0].strip()
            parts = spec.split("-", 1)
            if parts[0]:
                start = max(0, min(int(parts[0]), file_size - 1))
            if len(parts) > 1 and parts[1]:
                end = min(int(parts[1]), file_size - 1)
            if start <= end:
                status = HTTPStatus.PARTIAL_CONTENT

        length = end - start + 1
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(length))
        if status == HTTPStatus.PARTIAL_CONTENT:
            self.send_header("Content-Range", f"bytes {start}-{end}/{file_size}")
        self.end_headers()

        with audio_path.open("rb") as fh:
            fh.seek(start)
            remaining = length
            while remaining > 0:
                chunk = fh.read(min(65536, remaining))
                if not chunk:
                    break
                try:
                    self.wfile.write(chunk)
                except BrokenPipeError:
                    break
                remaining -= len(chunk)

    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        path = urllib.parse.unquote(parsed.path)
        query = urllib.parse.parse_qs(parsed.query)

        if path == "/api/health":
            self._send_json({"status": "ok", "uptimeSeconds": round(time.time() - START_TIME, 2)})
            return

        if path == "/api/bouquet":
            regen = query.get("regenerate", ["0"])[0] == "1"
            blueprint = load_or_create_blueprint(force_regenerate=regen)
            note = load_note()
            local_audio = find_local_audio()
            self._send_json(
                {
                    "blueprint": blueprint,
                    "note": note,
                    "photos": list_photos(),
                    "reasons": list_reasons(),
                    "music": {
                        "hasLocalFile": local_audio is not None,
                        "localFilename": local_audio.name if local_audio else None,
                        "streamUrl": "/api/music/stream" if local_audio else None,
                        "youtubeId": note.get("song", {}).get("youtubeId", "RWoYFSut218"),
                        "title": note.get("song", {}).get("title", "a castle by the sea"),
                        "artist": note.get("song", {}).get("artist", "Powfu"),
                    },
                }
            )
            return

        if path == "/api/reasons":
            self._send_json({"reasons": list_reasons()})
            return

        if path == "/api/photos":
            self._send_json({"photos": list_photos()})
            return

        if path == "/api/note":
            self._send_json(load_note())
            return

        if path == "/api/music/status":
            note = load_note()
            local_audio = find_local_audio()
            self._send_json(
                {
                    "hasLocalFile": local_audio is not None,
                    "localFilename": local_audio.name if local_audio else None,
                    "streamUrl": "/api/music/stream" if local_audio else None,
                    "youtubeId": note.get("song", {}).get("youtubeId", "RWoYFSut218"),
                    "title": note.get("song", {}).get("title", "a castle by the sea"),
                    "artist": note.get("song", {}).get("artist", "Powfu"),
                }
            )
            return

        if path == "/api/music/stream":
            local_audio = find_local_audio()
            if not local_audio:
                self._send_json({"error": "No local audio uploaded yet."}, status=HTTPStatus.NOT_FOUND)
                return
            self._stream_audio(local_audio)
            return

        if path in ("/", "/index.html"):
            self._send_file(FRONTEND_DIR / "index.html")
            return

        if path.startswith("/frontend/"):
            rel = path[len("/frontend/") :]
            target = (FRONTEND_DIR / rel).resolve()
            if not str(target).startswith(str(FRONTEND_DIR.resolve())):
                self.send_error(HTTPStatus.FORBIDDEN, "Forbidden")
                return
            self._send_file(target)
            return

        if path.startswith("/assets/photos/"):
            rel = path[len("/assets/photos/") :]
            target = (PHOTOS_DIR / rel).resolve()
            if not str(target).startswith(str(PHOTOS_DIR.resolve())):
                self.send_error(HTTPStatus.FORBIDDEN, "Forbidden")
                return
            self._send_file(target)
            return

        self.send_error(HTTPStatus.NOT_FOUND, "Not found")

    def do_POST(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/music/upload":
            ensure_directories()
            try:
                content_length = int(self.headers.get("Content-Length", "0"))
            except ValueError:
                self._send_json({"error": "Invalid Content-Length"}, status=HTTPStatus.BAD_REQUEST)
                return

            if content_length <= 0 or content_length > MAX_AUDIO_UPLOAD_BYTES:
                self._send_json(
                    {"error": "Audio file must be between 1 byte and 35 MB."},
                    status=HTTPStatus.BAD_REQUEST,
                )
                return

            raw_name = self.headers.get("X-Filename", "castle_by_the_sea.mp3")
            filename = _safe_filename(urllib.parse.unquote(raw_name))
            ext = Path(filename).suffix.lower()
            if ext not in {".mp3", ".wav", ".ogg", ".m4a", ".flac", ".aac", ".webm"}:
                self._send_json(
                    {"error": "Unsupported audio format. Use MP3, WAV, OGG, M4A, FLAC, AAC, or WEBM."},
                    status=HTTPStatus.BAD_REQUEST,
                )
                return

            # Replace existing local audio so /api/music/stream always plays the chosen track
            for existing in AUDIO_DIR.iterdir():
                if existing.is_file():
                    existing.unlink()

            dest = AUDIO_DIR / filename
            body = self.rfile.read(content_length)
            dest.write_bytes(body)
            self._send_json(
                {
                    "ok": True,
                    "filename": filename,
                    "streamUrl": "/api/music/stream",
                }
            )
            return

        if parsed.path == "/api/photos/upload":
            ensure_directories()
            try:
                content_length = int(self.headers.get("Content-Length", "0"))
            except ValueError:
                self._send_json({"error": "Invalid Content-Length"}, status=HTTPStatus.BAD_REQUEST)
                return

            if content_length <= 0 or content_length > 20 * 1024 * 1024:
                self._send_json({"error": "Photo must be under 20 MB."}, status=HTTPStatus.BAD_REQUEST)
                return

            raw_name = self.headers.get("X-Filename", f"memory_{int(time.time())}.jpg")
            filename = _safe_filename(urllib.parse.unquote(raw_name))
            ext = Path(filename).suffix.lower()
            if ext not in {".jpg", ".jpeg", ".png", ".webp", ".gif"}:
                self._send_json({"error": "Unsupported image format."}, status=HTTPStatus.BAD_REQUEST)
                return

            dest = PHOTOS_DIR / filename
            if dest.exists():
                dest = PHOTOS_DIR / f"{dest.stem}_{int(time.time())}{ext}"
            dest.write_bytes(self.rfile.read(content_length))
            caption = urllib.parse.unquote(self.headers.get("X-Caption", "")).strip()
            photos = save_photo_caption(dest.name, caption or "a little moment with you ♡")
            self._send_json({"ok": True, "photos": photos})
            return

        if parsed.path == "/api/reasons":
            try:
                content_length = int(self.headers.get("Content-Length", "0"))
                payload = json.loads(self.rfile.read(content_length).decode("utf-8"))
                title = str(payload.get("title", "")).strip()
                detail = str(payload.get("detail", "")).strip()
                accent = str(payload.get("accent", "lavender")).strip()
                if not title or not detail:
                    raise ValueError("Both title and note are required.")
                reasons = add_reason(title, detail, accent)
                self._send_json({"ok": True, "reasons": reasons})
            except Exception as exc:
                self._send_json({"error": str(exc)}, status=HTTPStatus.BAD_REQUEST)
            return

        self.send_error(HTTPStatus.NOT_FOUND, "Not found")

    def do_PUT(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/photos":
            try:
                content_length = int(self.headers.get("Content-Length", "0"))
                payload = json.loads(self.rfile.read(content_length).decode("utf-8"))
                filename = Path(str(payload.get("filename", ""))).name
                caption = str(payload.get("caption", ""))
                if not filename:
                    raise ValueError("Missing filename")
                photos = save_photo_caption(filename, caption)
                self._send_json({"ok": True, "photos": photos})
            except Exception as exc:
                self._send_json({"error": str(exc)}, status=HTTPStatus.BAD_REQUEST)
            return
        self.send_error(HTTPStatus.NOT_FOUND, "Not found")

    def do_DELETE(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/music/local":
            ensure_directories()
            for existing in AUDIO_DIR.iterdir():
                if existing.is_file():
                    existing.unlink()
            self._send_json({"ok": True})
            return

        self.send_error(HTTPStatus.NOT_FOUND, "Not found")


def _find_open_port(host: str, preferred_port: int) -> int:
    for port in range(preferred_port, preferred_port + 15):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            if sock.connect_ex((host, port)) != 0:
                return port
    return preferred_port


def main() -> None:
    parser = argparse.ArgumentParser(description="Run the 3D Gerbera Bouquet server.")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8080)
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()

    ensure_directories()
    load_note()
    load_or_create_blueprint()

    port = _find_open_port(args.host, args.port)
    server = ThreadingHTTPServer((args.host, port), BouquetRequestHandler)
    url = f"http://{args.host}:{port}"

    print("=" * 60)
    print("  Blue & White 3D Gerbera Bouquet — For mongmong")
    print(f"  Server running at: {url}")
    print(f"  Data directory:    {DATA_DIR}")
    print(f"  Audio directory:   {AUDIO_DIR}")
    print("  Press Ctrl+C to stop the server.")
    print("=" * 60)

    if not args.no_browser:
        threading.Timer(0.65, lambda: webbrowser.open(url)).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server gracefully...")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()

