from flask import Flask
from flask_cors import CORS


def create_app():
    app = Flask(__name__)
    
    # Enable CORS for all routes and origins
    CORS(app, origins="*")

    # Simple health check
    @app.get("/health")
    def health():  # pragma: no cover - trivial
        return {"status": "ok"}

    # Import routes (registered below)
    from .main import register_chat_routes
    register_chat_routes(app)

    return app

