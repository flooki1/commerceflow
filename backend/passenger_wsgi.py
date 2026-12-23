"""
cPanel Phusion Passenger WSGI entrypoint for FastAPI.
This file allows running FastAPI (ASGI) seamlessly inside cPanel's Setup Python App.
Requires `a2wsgi` package installed in the cPanel Python environment (`pip install a2wsgi`).
"""
import os
import sys

# Ensure backend directory is in python search path
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
if CURRENT_DIR not in sys.path:
    sys.path.insert(0, CURRENT_DIR)

# Optional: set environment variables if needed
os.environ.setdefault("DATABASE_URL", "sqlite+aiosqlite:///./data/commerceflow.db")

# pyrefly: ignore [missing-import]
from a2wsgi import ASGIMiddleware
from app.main import app

# Passenger looks for a callable named 'application'
application = ASGIMiddleware(app)
