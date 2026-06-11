"""Application configuration via environment variables."""
import os
from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    """App settings loaded from environment variables."""

    # App
    app_name: str = "AI PM Workbench"
    debug: bool = True
    cors_origins: str = "http://localhost:3000,http://localhost:3001,http://localhost:3002,http://localhost:3003"

    # DeepSeek LLM
    deepseek_api_key: str = ""
    deepseek_base_url: str = "https://api.deepseek.com"
    deepseek_model: str = "deepseek-chat"

    # Tavily Search
    tavily_api_key: str = ""

    # Feishu (Lark)
    feishu_app_id: str = ""
    feishu_app_secret: str = ""

    # Database
    database_url: str = "sqlite+aiosqlite:///./storage/aipm.db"

    # Storage
    storage_path: str = "./storage"
    artifact_path: str = "./storage/artifacts"
    upload_path: str = "./storage/uploads"
    max_upload_size_mb: int = 20

    # Agent
    max_scraper_results: int = 50
    scraper_timeout_seconds: int = 30

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


@lru_cache()
def get_settings() -> Settings:
    return Settings()
