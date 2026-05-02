"""
🔮 Multimodal Content Analyzer - Flask Backend
"""

import os
import uuid
import tempfile
from flask import Flask, request, jsonify, send_from_directory
from backend.analyzer import Analyzer

app = Flask(__name__, static_folder="static", template_folder="templates")
app.config["MAX_CONTENT_LENGTH"] = 50 * 1024 * 1024  # 50MB

# Initialize analyzer
analyzer = Analyzer()

# Allowed extensions
ALLOWED_EXTENSIONS = {
    "image": {"jpg", "jpeg", "png", "gif", "webp", "bmp"},
    "video": {"mp4", "mov", "wmv", "avi", "mkv"},
    "audio": {"mp3", "wav", "m4a", "ogg", "flac", "aac"},
}


def allowed_file(filename):
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    for file_type, exts in ALLOWED_EXTENSIONS.items():
        if ext in exts:
            return file_type, ext
    return None, None


@app.route("/")
def index():
    return send_from_directory("templates", "index.html")


@app.route("/static/<path:path>")
def serve_static(path):
    return send_from_directory("static", path)


@app.route("/api/analyze", methods=["POST"])
def analyze():
    """Handle file upload and analysis."""
    if "file" not in request.files:
        return jsonify({"error": "未上传文件"}), 400

    file = request.files["file"]
    if not file.filename:
        return jsonify({"error": "文件名为空"}), 400

    file_type, ext = allowed_file(file.filename)
    if not file_type:
        return jsonify({"error": "不支持的文件格式"}), 400

    prompt = request.form.get("prompt", "分析这个文件的内容")

    # Save temp file
    tmp_dir = tempfile.mkdtemp()
    tmp_path = os.path.join(tmp_dir, f"{uuid.uuid4().hex}.{ext}")
    file.save(tmp_path)

    try:
        result = analyzer.analyze(
            file_path=tmp_path,
            file_type=file_type,
            prompt=prompt,
            mime_type=file.content_type,
        )
        return jsonify(result)
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        # Cleanup
        try:
            os.remove(tmp_path)
            os.rmdir(tmp_dir)
        except OSError:
            pass


@app.route("/api/health")
def health():
    return jsonify({"status": "ok", "model": analyzer.model})


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8080))
    debug = os.environ.get("DEBUG", "false").lower() == "true"
    print(f"🔮 Multimodal Content Analyzer starting on port {port}")
    print(f"   Model: {analyzer.model}")
    print(f"   API Base: {analyzer.api_base}")
    app.run(host="0.0.0.0", port=port, debug=debug)
