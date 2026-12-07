import json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit


ROOT = Path(__file__).resolve().parent
PICTURES = ROOT / "pictures"
IMAGE_EXTENSIONS = {".avif", ".bmp", ".gif", ".jpeg", ".jpg", ".png", ".svg", ".webp"}


class StudyRequestHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        if urlsplit(self.path).path == "/api/images":
            images = []
            if PICTURES.is_dir():
                for path in sorted(PICTURES.rglob("*")):
                    if path.is_file() and path.suffix.lower() in IMAGE_EXTENSIONS:
                        relative_path = path.relative_to(ROOT).as_posix()
                        name = path.name
                        images.append({
                            "id": relative_path,
                            "src": relative_path,
                            "name": name,
                            "alt": path.stem.replace("_", " ")
                        })

            payload = json.dumps(images).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(payload)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(payload)
            return

        super().do_GET()


if __name__ == "__main__":
    address = ("127.0.0.1", 8000)
    print("Study website available at http://127.0.0.1:8000")
    ThreadingHTTPServer(address, StudyRequestHandler).serve_forever()
