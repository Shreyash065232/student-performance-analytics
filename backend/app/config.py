from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

# backend/ folder (so the .env file is found no matter where you run the server from)
BASE_DIR = Path(__file__).resolve().parents[1]


class Settings(BaseSettings):
    # Required (set them in backend/.env)
    DATABASE_URL: str
    SECRET_KEY: str

    # Optional (these defaults work out of the box)
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    # First admin account, created automatically if no user exists yet
    ADMIN_USERNAME: str = "admin"
    ADMIN_PASSWORD: str = "admin123"
    ADMIN_FULL_NAME: str = "Administrator"

    # Fill an empty database with demo (synthetic) students on first start
    AUTO_SEED_DEMO: bool = True

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]


settings = Settings()
