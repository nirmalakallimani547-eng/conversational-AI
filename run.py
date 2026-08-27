"""
ConversaAI - Application Entry Point
====================================
Launches the Flask development server or WSGI application.

To run:
    python run.py

To run with Gunicorn:
    gunicorn -w 4 -b 0.0.0.0:5000 run:app
"""

import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

from app import create_app
from app.config import get_config

# Create Flask application instance
app = create_app()

if __name__ == "__main__":
    config = get_config()
    print(f"\n==================================================")
    print(f"  🤖 ConversaAI Server Starting")
    print(f"  🌐 URL: http://{config.HOST}:{config.PORT}")
    print(f"  ⚙️  Environment: {config.FLASK_ENV}")
    print(f"  🧠 Model: {config.GEMINI_MODEL}")
    print(f"==================================================\n")
    
    app.run(
        host=config.HOST,
        port=config.PORT,
        debug=config.DEBUG
    )
