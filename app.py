"""
ConversaAI - Application Entry Point (app.py)
==============================================
Provides compatibility for running with `python app.py` or `gunicorn app:app`.
"""

import os
from dotenv import load_dotenv

load_dotenv()

from app import create_app
from app.config import get_config

app = create_app()

if __name__ == "__main__":
    config = get_config()
    app.run(
        host=config.HOST,
        port=config.PORT,
        debug=config.DEBUG
    )
