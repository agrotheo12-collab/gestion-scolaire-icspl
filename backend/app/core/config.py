from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    """Paramètres généraux de l'application ICSPL."""

    APP_NAME: str = "ICSPL - Gestion scolaire"
    DEBUG: bool = False

    DATABASE_URL: str

    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    ADMIN_EMAIL: str
    ADMIN_PASSWORD: str

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )


settings = Settings()
