"""
ConversaAI - Health Check Route Blueprint
==========================================
Provides system health check and Gemini connectivity diagnostics.
"""

from flask import Blueprint, jsonify
from app.services.gemini_service import gemini_service
from app.utils.helpers import get_current_timestamp

health_bp = Blueprint("health", __name__, url_prefix="/api")


@health_bp.route("/health", methods=["GET"])
def health_check():
    """
    Health check endpoint returning system status and Gemini connection status.
    """
    gemini_status = gemini_service.check_connection()
    
    response = {
        "status": "healthy",
        "gemini": "connected" if gemini_status.get("connected") else "disconnected",
        "details": gemini_status,
        "timestamp": get_current_timestamp(),
        "version": "1.0.0",
        "service": "ConversaAI"
    }
    return jsonify(response), 200
