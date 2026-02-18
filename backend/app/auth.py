from datetime import datetime
from jose import jwt, JWTError
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from zoneinfo import ZoneInfo

from .config import settings
from .database import get_db
from . import crud

security = HTTPBearer()


async def get_current_user(
    creds: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
):
    token = creds.credentials
    try:
        payload = jwt.decode(
            token,
            settings.backend_jwt_secret,
            algorithms=["HS256"],
            issuer=settings.backend_jwt_issuer,
            audience=settings.backend_jwt_audience,
        )
        discord_user_id = payload.get("discord_user_id")
        discord_username = payload.get("discord_username")
        discord_avatar_url = payload.get("discord_avatar_url")
        if not discord_user_id or not discord_username:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    except JWTError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token") from exc

    token_data = crud.TokenData(discord_user_id, discord_username, discord_avatar_url)
    user = crud.get_or_create_user(db, token_data)
    crud.apply_daily_bonus(db, user, datetime.now(ZoneInfo(settings.timezone)).date())
    return user
