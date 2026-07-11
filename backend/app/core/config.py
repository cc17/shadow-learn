from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]
    caption_languages: list[str] = ["en", "en-US", "en-GB"]
    max_emphasis_words: int = 36
    demo_username: str = "admin"
    demo_password: str = "123456"
    demo_access_token: str = "shadow-demo-admin-token"


settings = Settings()
