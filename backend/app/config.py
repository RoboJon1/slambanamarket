from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str
    backend_jwt_secret: str
    backend_jwt_issuer: str = "slambanamarket-frontend"
    backend_jwt_audience: str = "slambanamarket-backend"
    cors_origins: str = "http://localhost:3000"
    timezone: str = "America/Chicago"

    class Config:
        env_file = ".env"
        case_sensitive = False


settings = Settings()
