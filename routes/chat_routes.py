"""
Flow AI — Chat Routes
=====================
REST API endpoints for the Flow AI chat application.

Endpoints:
    POST /api/chat    → Send a message, receive AI response
    GET  /api/health  → Health check

All Gemini logic is delegated to services/gemini_service.py.
"""

from flask import Blueprint, request, jsonify
from services.gemini_service import generate_response

# Create the Blueprint — registered in app.py
chat_bp = Blueprint("chat", __name__, url_prefix="/api")

# Maximum allowed characters in a single user message
MAX_MESSAGE_LENGTH = 8000

# Maximum number of history turns to send (keeps context window reasonable)
MAX_HISTORY_TURNS = 20


# ---------------------------------------------------------------------------
# POST /api/chat
# ---------------------------------------------------------------------------

@chat_bp.route("/chat", methods=["POST"])
def chat():
    """
    Main chat endpoint.

    Expects JSON body:
        {
            "message": "Your question here",
            "history": [
                { "role": "user",      "content": "Previous message" },
                { "role": "assistant", "content": "Previous AI reply" }
            ]
        }

    Returns JSON:
        Success: { "success": true,  "response": "...", "model": "..." }
        Error:   { "success": false, "error": "Friendly error message" }
    """

    # ── 1. Parse JSON body ──────────────────────────────────────────────────
    data = request.get_json(silent=True)

    if data is None:
        return jsonify({
            "success": False,
            "error": "Invalid request. Please send a JSON body with a 'message' field."
        }), 400

    # ── 2. Validate 'message' field ─────────────────────────────────────────
    message = data.get("message")

    if message is None:
        return jsonify({
            "success": False,
            "error": "Missing required field: 'message'."
        }), 400

    if not isinstance(message, str):
        return jsonify({
            "success": False,
            "error": "The 'message' field must be a string."
        }), 400

    message = message.strip()

    if not message:
        return jsonify({
            "success": False,
            "error": "Message cannot be empty. Please type something."
        }), 400

    if len(message) > MAX_MESSAGE_LENGTH:
        return jsonify({
            "success": False,
            "error": f"Message is too long. Please keep it under {MAX_MESSAGE_LENGTH} characters."
        }), 400

    # ── 3. Validate 'history' field (optional) ──────────────────────────────
    history = data.get("history", [])

    if not isinstance(history, list):
        return jsonify({
            "success": False,
            "error": "The 'history' field must be an array of message objects."
        }), 400

    # Validate each history entry and sanitise
    validated_history = []
    for i, entry in enumerate(history):
        if not isinstance(entry, dict):
            continue  # Skip malformed entries silently

        role = entry.get("role", "")
        content = entry.get("content", "")

        if role not in ("user", "assistant"):
            continue  # Skip unknown roles

        if not isinstance(content, str) or not content.strip():
            continue  # Skip empty content

        validated_history.append({
            "role": role,
            "content": content.strip()
        })

    # Trim history to the most recent N turns to avoid excessive token usage
    if len(validated_history) > MAX_HISTORY_TURNS * 2:
        validated_history = validated_history[-(MAX_HISTORY_TURNS * 2):]

    # ── 4. Call Gemini service ───────────────────────────────────────────────
    result = generate_response(message, validated_history)

    # ── 5. Return response ───────────────────────────────────────────────────
    if result.get("success"):
        return jsonify(result), 200
    else:
        # Determine appropriate HTTP status code based on error type
        error_msg = result.get("error", "").lower()

        if "not properly configured" in error_msg or "api key" in error_msg:
            status_code = 500  # Server configuration problem
        elif "too many requests" in error_msg or "wait a moment" in error_msg:
            status_code = 429  # Rate limit
        elif "temporarily unavailable" in error_msg:
            status_code = 503  # Service unavailable
        else:
            status_code = 500  # Generic server error

        return jsonify(result), status_code


# ---------------------------------------------------------------------------
# GET /api/health
# ---------------------------------------------------------------------------

@chat_bp.route("/health", methods=["GET"])
def health():
    """
    Health check endpoint.
    Use this to verify the Flask backend is running correctly.

    Returns:
        { "status": "ok", "service": "Flow AI" }
    """
    return jsonify({
        "status": "ok",
        "service": "Flow AI"
    }), 200
