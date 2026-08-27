"""
ConversaAI - Flask Application Factory
=======================================
Creates and configures the Flask application instance, registers route Blueprints,
enables CORS, and sets up static asset serving.
"""

import os
from flask import Flask, send_from_directory, render_template, jsonify
from app.config import get_config
from app.routes.chat import chat_bp
from app.routes.health import health_bp
from app.utils.helpers import error_response


def create_app(config_class=None):
    """
    Application Factory Pattern for ConversaAI.
    """
    # Determine base directory and frontend path
    base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    frontend_dir = os.path.join(base_dir, "frontend")

    app = Flask(
        __name__,
        static_folder=frontend_dir,
        static_url_path="",
        template_folder=frontend_dir
    )

    # Load configuration
    if config_class is None:
        config_class = get_config()
    app.config.from_object(config_class)

    # Enable CORS
    try:
        from flask_cors import CORS
        CORS(app, resources={r"/api/*": {"origins": "*"}})
    except ImportError:
        # Fallback manual CORS headers if flask_cors not installed
        @app.after_request
        def after_request_cors(response):
            response.headers.add("Access-Control-Allow-Origin", "*")
            response.headers.add("Access-Control-Allow-Headers", "Content-Type,Authorization")
            response.headers.add("Access-Control-Allow-Methods", "GET,PUT,POST,DELETE,OPTIONS")
            return response

    # Register Blueprints
    app.register_blueprint(health_bp)
    app.register_blueprint(chat_bp)

    # Root route: Serve frontend index.html
    @app.route("/", methods=["GET"])
    def index():
        """Serve the frontend single page app."""
        if os.path.exists(os.path.join(frontend_dir, "index.html")):
            return send_from_directory(frontend_dir, "index.html")
        return jsonify({
            "service": "ConversaAI API",
            "status": "online",
            "message": "Frontend static file index.html not found in frontend directory."
        })

    # Serve static assets from frontend (css, js, images)
    @app.route("/<path:path>", methods=["GET"])
    def static_files(path):
        """Serve CSS, JS, and asset files."""
        if os.path.exists(os.path.join(frontend_dir, path)):
            return send_from_directory(frontend_dir, path)
        # Fallback to root or 404
        return error_response(f"Resource '{path}' not found", 404, error_type="NotFound")

    # Global Error Handlers
    @app.errorhandler(400)
    def bad_request(e):
        return error_response("Bad Request: The server could not understand the request.", 400, "BadRequest")

    @app.errorhandler(404)
    def not_found(e):
        return error_response("The requested resource or endpoint was not found.", 404, "NotFound")

    @app.errorhandler(405)
    def method_not_allowed(e):
        return error_response("HTTP Method not allowed on this endpoint.", 405, "MethodNotAllowed")

    @app.errorhandler(500)
    def internal_error(e):
        return error_response("Internal Server Error: Something went wrong on the server.", 500, "ServerError")

    return app
