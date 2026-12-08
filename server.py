import json
import errno
import socket
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
import sys
from urllib.parse import urlsplit


ROOT = Path(__file__).resolve().parent
PICTURES = ROOT / "pictures"
SOURCES = ROOT / "sources"
IMAGE_EXTENSIONS = {".avif", ".bmp", ".gif", ".jpeg", ".jpg", ".png", ".svg", ".webp"}
SOURCE_EXTENSIONS = IMAGE_EXTENSIONS | {".m4v", ".mov", ".mp4", ".mpeg", ".mpg", ".webm"}
QUESTION_IDS = {
    "qualified",
    "documented",
    "neutral",
    "languageNeutral",
    "upToDate",
    "verifiable",
}
APP_NUMBER = "1"


def discover_sources(include_answers=False):
    sources = []
    if not SOURCES.is_dir():
        return sources

    for path in sorted(SOURCES.rglob("*")):
        if not path.is_file() or path.suffix.lower() not in SOURCE_EXTENSIONS:
            continue

        metadata_path = path.with_name(path.name + ".meta.json")
        if not metadata_path.is_file():
            raise ValueError("Für die Quelle '" + path.name + "' fehlt '" + metadata_path.name + "'.")

        try:
            metadata = json.loads(metadata_path.read_text(encoding="utf-8-sig"))
        except (OSError, json.JSONDecodeError) as error:
            raise ValueError("Metadaten für '" + path.name + "' konnten nicht gelesen werden: " + str(error))

        if not isinstance(metadata, dict):
            raise ValueError("Die Metadaten für '" + path.name + "' müssen ein JSON-Objekt sein.")
        questions = metadata.get("questions")
        if not isinstance(questions, dict):
            raise ValueError("In '" + metadata_path.name + "' fehlt das Objekt 'questions'.")

        for question_id in QUESTION_IDS:
            question = questions.get(question_id)
            if not isinstance(question, dict) or type(question.get("answer")) is not int:
                raise ValueError("In '" + metadata_path.name + "' fehlt die Antwortzahl für '" + question_id + "'.")
            if question["answer"] not in (-1, 0, 1):
                raise ValueError("Die Antwort für '" + question_id + "' muss -1, 0 oder 1 sein.")
            if "explanation" in question and not isinstance(question["explanation"], str):
                raise ValueError("Die Erklärung für '" + question_id + "' muss eine Zeichenkette sein.")

        relative_path = path.relative_to(ROOT).as_posix()
        source = {
            "id": relative_path,
            "src": relative_path,
            "name": path.name,
            "type": "video" if path.suffix.lower() in {".m4v", ".mov", ".mp4", ".mpeg", ".mpg", ".webm"} else "image",
            "metadata": {key: value for key, value in metadata.items() if key != "questions"},
            "questionIds": [
                question_id for question_id, question in questions.items()
                if question_id in QUESTION_IDS and question["answer"] != -1
            ],
        }
        if include_answers:
            source["questions"] = questions
        sources.append(source)

    return sources


class StudyRequestHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        request_path = urlsplit(self.path).path
        if request_path == "/api/sources":
            try:
                payload = json.dumps(discover_sources(), ensure_ascii=False).encode("utf-8")
            except ValueError as error:
                payload = json.dumps({"error": str(error)}, ensure_ascii=False).encode("utf-8")
                self.send_response(500)
            else:
                self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(payload)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(payload)
            return

        if request_path == "/":
            self.path = "/fakt.html" if APP_NUMBER == "2" else "/index.html"

        if request_path == "/api/images":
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

    def do_POST(self):
        if urlsplit(self.path).path != "/api/answer":
            self.send_error(404)
            return

        try:
            content_length = int(self.headers.get("Content-Length", "0"))
            request = json.loads(self.rfile.read(content_length).decode("utf-8"))
            if not isinstance(request, dict):
                raise ValueError("Die Anfrage muss ein JSON-Objekt sein.")
            source_id = request.get("sourceId")
            question_id = request.get("questionId")
            answer = request.get("answer")
            if not isinstance(source_id, str) or not isinstance(question_id, str) or question_id not in QUESTION_IDS or type(answer) is not int or answer not in (0, 1):
                raise ValueError("Quelle, Frage oder Antwort ist ungültig.")
            source = next((item for item in discover_sources(include_answers=True) if item["id"] == source_id), None)
            if source is None:
                raise ValueError("Die Quelle wurde nicht gefunden.")
            question = source["questions"].get(question_id)
            if not isinstance(question, dict) or question.get("answer") == -1:
                raise ValueError("Diese Frage ist für die Quelle nicht vorgesehen.")
            result = {
                "correct": answer == question["answer"],
                "expectedAnswer": question["answer"],
                "explanation": question.get("explanation", ""),
                "metadata": source["metadata"],
            }
            status = 200
        except (UnicodeDecodeError, json.JSONDecodeError, ValueError) as error:
            result = {"error": str(error)}
            status = 400

        payload = json.dumps(result, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(payload)


class StudyHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = False

    def server_bind(self):
        if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


if __name__ == "__main__":
    APP_NUMBER = sys.argv[1] if len(sys.argv) > 1 else ""
    if APP_NUMBER not in {"1", "2"}:
        raise SystemExit("Bitte mit 'run 1' oder 'run 2' starten.")
    requested_port = int(os.environ.get("PORT", "8000"))
    address = ("127.0.0.1", requested_port)
    try:
        server = StudyHTTPServer(address, StudyRequestHandler)
    except OSError as error:
        if error.errno != errno.EADDRINUSE:
            raise
        server = None
        for port in range(requested_port + 1, min(requested_port + 21, 65536)):
            try:
                server = StudyHTTPServer(("127.0.0.1", port), StudyRequestHandler)
                break
            except OSError as port_error:
                if port_error.errno != errno.EADDRINUSE:
                    raise
        if server is None:
            server = StudyHTTPServer(("127.0.0.1", 0), StudyRequestHandler)

    app_name = "Bildreaktionsstudie" if APP_NUMBER == "1" else "Fakt oder Fälschung"
    print(app_name + " verfügbar unter http://127.0.0.1:" + str(server.server_address[1]), flush=True)
    server.serve_forever()
