"""
ConversaAI - Helper Utilities
=============================
Common utility helpers for IDs, timestamps, response payloads, and sanitization.
"""

import uuid
from datetime import datetime, timezone
from typing import Any, Dict, Optional, Tuple
from flask import jsonify, Response


def generate_id(prefix: str = "conv") -> str:
    """Generate a unique random identifier with optional prefix."""
    return f"{prefix}_{uuid.uuid4().hex[:12]}"


def get_current_timestamp() -> str:
    """Return ISO 8601 formatted UTC timestamp."""
    return datetime.now(timezone.utc).isoformat()


def get_human_timestamp() -> str:
    """Return a clean human readable time string (e.g. 10:45 AM)."""
    return datetime.now().strftime("%I:%M %p").lstrip("0")


def success_response(
    data: Optional[Dict[str, Any]] = None,
    message: str = "Success",
    status_code: int = 200,
    **kwargs: Any
) -> Tuple[Response, int]:
    """Standardized JSON success response helper."""
    payload = {
        "success": True,
        "message": message,
        "timestamp": get_current_timestamp(),
    }
    if data is not None:
        payload.update(data)
    if kwargs:
        payload.update(kwargs)
    return jsonify(payload), status_code


def error_response(
    message: str = "An unexpected error occurred",
    status_code: int = 400,
    error_type: str = "ClientError",
    details: Optional[Any] = None
) -> Tuple[Response, int]:
    """Standardized JSON error response helper."""
    payload = {
        "success": False,
        "error": {
            "type": error_type,
            "message": message,
        },
        "timestamp": get_current_timestamp(),
    }
    if details:
        payload["error"]["details"] = details
    return jsonify(payload), status_code


def sanitize_input(text: Any, max_len: int = 8000) -> str:
    """Sanitize and trim string input."""
    if not isinstance(text, str):
        return ""
    # Strip null bytes and normalize whitespace
    cleaned = text.replace("\x00", "").strip()
    return cleaned[:max_len]
