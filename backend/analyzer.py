"""
Multimodal Content Analyzer - Backend Core
Handles analysis via multiple AI providers.
"""

import os
import json
import base64
import time
import requests
from typing import Optional


class Analyzer:
    """Multimodal content analyzer supporting OpenAI-compatible APIs."""

    def __init__(self):
        self.api_key = os.environ.get("AI_API_KEY", "")
        self.api_base = os.environ.get("AI_API_BASE", "https://api.openai.com/v1")
        self.model = os.environ.get("AI_MODEL", "gpt-4o")
        self.timeout = int(os.environ.get("AI_TIMEOUT", "120"))

    def analyze(
        self,
        file_path: str,
        file_type: str,
        prompt: str,
        mime_type: Optional[str] = None,
    ) -> dict:
        """
        Analyze a file (image/video/audio) with AI.

        Returns: { "content": str, "usage": dict, "duration": str }
        """
        start = time.time()

        # Encode file
        with open(file_path, "rb") as f:
            file_data = base64.b64encode(f.read()).decode("utf-8")

        if not mime_type:
            mime_type = self._guess_mime(file_path, file_type)

        # Build message
        if file_type == "image":
            messages = [
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": prompt},
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:{mime_type};base64,{file_data}",
                                "detail": "high",
                            },
                        },
                    ],
                }
            ]
        elif file_type in ("video", "audio"):
            # For video/audio, use base64 data URL in content
            messages = [
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": prompt},
                        {
                            "type": "input_audio",
                            "input_audio": {
                                "data": file_data,
                                "format": "wav" if file_type == "audio" else "mp4",
                            },
                        },
                    ],
                }
            ]
            # Fallback: some APIs use image_url format for video/audio too
            # Try with data URL approach
            messages = [
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": prompt},
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:{mime_type};base64,{file_data}",
                            },
                        },
                    ],
                }
            ]
        else:
            raise ValueError(f"Unsupported file type: {file_type}")

        # Call API
        resp = requests.post(
            f"{self.api_base}/chat/completions",
            headers={
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json",
            },
            json={
                "model": self.model,
                "messages": messages,
                "max_tokens": 4096,
            },
            timeout=self.timeout,
        )

        if resp.status_code != 200:
            error_msg = self._parse_error(resp)
            raise Exception(error_msg)

        data = resp.json()
        content = data["choices"][0]["message"]["content"]
        usage = data.get("usage", {})
        duration = f"{time.time() - start:.1f}s"

        return {"content": content, "usage": usage, "duration": duration}

    def _guess_mime(self, path: str, file_type: str) -> str:
        ext = os.path.splitext(path)[1].lower()
        mime_map = {
            ".jpg": "image/jpeg",
            ".jpeg": "image/jpeg",
            ".png": "image/png",
            ".gif": "image/gif",
            ".webp": "image/webp",
            ".mp4": "video/mp4",
            ".mov": "video/quicktime",
            ".wmv": "video/x-ms-wmv",
            ".mp3": "audio/mpeg",
            ".wav": "audio/wav",
            ".m4a": "audio/mp4",
            ".ogg": "audio/ogg",
            ".flac": "audio/flac",
        }
        return mime_map.get(ext, f"{file_type}/octet-stream")

    def _parse_error(self, resp) -> str:
        try:
            err = resp.json()
            msg = err.get("error", {}).get("message", "")
            if msg:
                return f"API Error ({resp.status_code}): {msg}"
        except Exception:
            pass
        return f"API Error: HTTP {resp.status_code}"


class MiMoAnalyzer(Analyzer):
    """MiMo multimodal API analyzer (Xiaomi)."""

    def __init__(self):
        super().__init__()
        self.api_key = os.environ.get("MIMO_API_KEY", self.api_key)
        self.api_base = os.environ.get(
            "MIMO_API_BASE", "https://api.mimo.ai/v1"
        )
        self.model = os.environ.get("MIMO_MODEL", "mimo-v2-pro")


class OpenAICompatibleAnalyzer(Analyzer):
    """Generic OpenAI-compatible API analyzer."""

    pass
