from datetime import date, datetime
from uuid import uuid4
from sqlalchemy.orm import Session
from sqlalchemy import func

from . import models


class TokenData:
    def __init__(self, discord_user_id: str, discord_username: str, discord_avatar_url: str | None):
        self.discord_user_id = discord_user_id
        self.discord_username = discord_username
        self.discord_avatar_url = discord_avatar_url


def _new_id() -> str:
    return str(uuid4())


def get_or_create_user(db: Session, token_data: TokenData) -> models.User:
    user = db.query(models.User).filter_by(discord_user_id=token_data.discord_user_id).one_or_none()
    if user:
        user.discord_username = token_data.discord_username
        user.discord_avatar_url = token_data.discord_avatar_url
    else:
        user = models.User(
            id=_new_id(),
            discord_user_id=token_data.discord_user_id,
            discord_username=token_data.discord_username,
            discord_avatar_url=token_data.discord_avatar_url,
            coins=10000,
        )
        db.add(user)
        db.flush()
        db.add(models.LedgerEntry(
            id=_new_id(),
            user_id=user.id,
            delta=10000,
            reason=models.LedgerReason.initial_grant,
        ))

    admin = db.query(models.AdminList).filter_by(discord_user_id=token_data.discord_user_id).one_or_none()
    user.is_admin = bool(admin)
    db.commit()
    db.refresh(user)
    return user


def apply_daily_bonus(db: Session, user: models.User, today: date) -> None:
    if user.last_bonus_date == today:
        return
    user.coins += 1000
    user.last_bonus_date = today
    db.add(models.LedgerEntry(
        id=_new_id(),
        user_id=user.id,
        delta=1000,
        reason=models.LedgerReason.daily_bonus,
    ))
    db.commit()
    db.refresh(user)


def close_if_expired(db: Session, event: models.Event, now: datetime) -> None:
    if event.status == models.EventStatus.open and event.close_at and event.close_at <= now:
        event.status = models.EventStatus.closed
        event.closed_at = now
        db.commit()
        db.refresh(event)


def event_totals(db: Session, event_id: str) -> tuple[int, int]:
    yes_total = db.query(func.coalesce(func.sum(models.Bet.amount), 0)).filter_by(event_id=event_id, side=models.BetSide.yes).scalar()
    no_total = db.query(func.coalesce(func.sum(models.Bet.amount), 0)).filter_by(event_id=event_id, side=models.BetSide.no).scalar()
    return int(yes_total or 0), int(no_total or 0)
