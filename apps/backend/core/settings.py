import os


class Settings:

    def __init__(self):
        self.gcs_bucket_name = os.getenv(
            "GCS_BUCKET_NAME",
            "my-recipes-json"
        )

        self.dropbox_folder = os.getenv(
            "DROPBOX_RECIPE_FOLDER",
            "/Recipes",
        )

        self.log_level = os.getenv("LOG_LEVEL", "INFO")

        self.cors_origins = os.getenv(
            "CORS_ORIGINS",
            "http://localhost:19006,http://127.0.0.1:19006"
        ).split(",")

        self.api_key = os.getenv("APP_API_KEY", "").strip()

        self.google_client_id = os.getenv("GOOGLE_CLIENT_ID", "").strip()
        self.allowed_emails = frozenset(
            email.strip().lower()
            for email in os.getenv("AUTH_ALLOWED_EMAILS", "").split(",")
            if email.strip()
        )
        self.jwt_secret = os.getenv("JWT_SECRET", "").strip()
        self.jwt_ttl_days = int(os.getenv("JWT_TTL_DAYS", "30"))
        self.jwt_issuer = os.getenv("JWT_ISSUER", "recipe-assistant")
        self.jwt_audience = os.getenv(
            "JWT_AUDIENCE",
            "recipe-assistant-mobile",
        )

        self.auth_rate_limit = int(os.getenv("AUTH_RATE_LIMIT", "10"))
        self.auth_rate_window = int(os.getenv("AUTH_RATE_WINDOW_SECONDS", "60"))

        self.chat_rate_limit = int(os.getenv("CHAT_RATE_LIMIT", "30"))
        self.chat_rate_window = int(os.getenv("CHAT_RATE_WINDOW_SECONDS", "60"))
        self.sync_rate_limit = int(os.getenv("SYNC_RATE_LIMIT", "3"))
        self.sync_rate_window = int(os.getenv("SYNC_RATE_WINDOW_SECONDS", "300"))


settings = Settings()