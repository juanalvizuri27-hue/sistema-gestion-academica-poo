from flask import Flask, jsonify
from flask_cors import CORS
from app.config import Config
from app.routes.academic_routes import api_bp


def create_app() -> Flask:
    """Fábrica de aplicación Flask orientada a objetos."""
    app = Flask(__name__)
    app.config.from_object(Config)

    CORS(
        app,
        resources={r"/api/*": {"origins": Config.CORS_ORIGINS}},
        supports_credentials=False,
        allow_headers=["Content-Type", "Authorization"],
        methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    )

    app.register_blueprint(api_bp)

    @app.errorhandler(404)
    def not_found(_err):
        return jsonify({"error": "Recurso no encontrado."}), 404

    @app.errorhandler(500)
    def internal_error(_err):
        return jsonify({"error": "Error interno del servidor académico."}), 500

    return app
