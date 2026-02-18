import enum
from datetime import datetime
from sqlalchemy import (
    Column,
    String,
    DateTime,
    Date,
    Boolean,
    Integer,
    ForeignKey,
    Enum,
    Text,
)
from sqlalchemy.orm import relationship

from .database import Base


class EventStatus(str, enum.Enum):
    open = "open"
    closed = "closed"
    resolved = "resolved"


class BetSide(str, enum.Enum):
    yes = "yes"
    no = "no"


class ResolutionResult(str, enum.Enum):
    yes = "yes"
    no = "no"
    invalid = "invalid"


class LedgerReason(str, enum.Enum):
    initial_grant = "initial_grant"
    daily_bonus = "daily_bonus"
    bet = "bet"
    payout = "payout"
    refund_invalid = "refund_invalid"


class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True)
    discord_user_id = Column(String, unique=True, nullable=False)
    discord_username = Column(String, nullable=False)
    discord_avatar_url = Column(String)
    coins = Column(Integer, nullable=False, default=10000)
    last_bonus_date = Column(Date)
    is_admin = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    events = relationship("Event", back_populates="creator")
    bets = relationship("Bet", back_populates="user")


class AdminList(Base):
    __tablename__ = "admin_list"

    id = Column(String, primary_key=True)
    discord_user_id = Column(String, unique=True, nullable=False)
    discord_username = Column(String, nullable=False)


class Event(Base):
    __tablename__ = "events"

    id = Column(String, primary_key=True)
    title = Column(String, nullable=False)
    description = Column(Text)
    creator_user_id = Column(String, ForeignKey("users.id"), nullable=False)
    status = Column(Enum(EventStatus), nullable=False, default=EventStatus.open)
    close_at = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)
    closed_at = Column(DateTime(timezone=True))

    creator = relationship("User", back_populates="events")
    bets = relationship("Bet", back_populates="event")
    resolution = relationship("Resolution", back_populates="event", uselist=False)


class Bet(Base):
    __tablename__ = "bets"

    id = Column(String, primary_key=True)
    event_id = Column(String, ForeignKey("events.id"), nullable=False)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    side = Column(Enum(BetSide), nullable=False)
    amount = Column(Integer, nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=datetime.utcnow)

    event = relationship("Event", back_populates="bets")
    user = relationship("User", back_populates="bets")


class Resolution(Base):
    __tablename__ = "resolutions"

    id = Column(String, primary_key=True)
    event_id = Column(String, ForeignKey("events.id"), nullable=False, unique=True)
    proposed_by_user_id = Column(String, ForeignKey("users.id"), nullable=False)
    proposed_result = Column(Enum(ResolutionResult), nullable=False)
    admin_approved_by = Column(String, ForeignKey("users.id"))
    approved_at = Column(DateTime(timezone=True))
    resolved_at = Column(DateTime(timezone=True))

    event = relationship("Event", back_populates="resolution")


class LedgerEntry(Base):
    __tablename__ = "ledger"

    id = Column(String, primary_key=True)
    user_id = Column(String, ForeignKey("users.id"), nullable=False)
    event_id = Column(String, ForeignKey("events.id"))
    delta = Column(Integer, nullable=False)
    reason = Column(Enum(LedgerReason), nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=datetime.utcnow)
