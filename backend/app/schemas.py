from datetime import datetime, date
from typing import Optional, List
from pydantic import BaseModel, Field


class UserOut(BaseModel):
    id: str
    discord_user_id: str
    discord_username: str
    discord_avatar_url: Optional[str] = None
    coins: int
    is_admin: bool
    last_bonus_date: Optional[date] = None


class EventCreate(BaseModel):
    title: str
    description: Optional[str] = None
    close_at: Optional[datetime] = None


class EventOut(BaseModel):
    id: str
    title: str
    description: Optional[str]
    creator_user_id: str
    status: str
    close_at: Optional[datetime]
    created_at: datetime
    closed_at: Optional[datetime]
    yes_total: int
    no_total: int
    yes_percent: int
    no_percent: int
    user_has_bet: bool


class BetCreate(BaseModel):
    side: str = Field(pattern="^(yes|no)$")
    amount: int = Field(gt=0)


class BetOut(BaseModel):
    id: str
    event_id: str
    side: str
    amount: int
    created_at: datetime


class BetUserOut(BaseModel):
    id: str
    discord_user_id: str
    discord_username: str
    discord_avatar_url: Optional[str] = None


class EventBetOut(BaseModel):
    id: str
    event_id: str
    side: str
    amount: int
    created_at: datetime
    user: BetUserOut


class ResolutionPropose(BaseModel):
    result: str = Field(pattern="^(yes|no|invalid)$")


class ResolutionOut(BaseModel):
    event_id: str
    proposed_by_user_id: str
    proposed_result: str
    admin_approved_by: Optional[str]
    approved_at: Optional[datetime]
    resolved_at: Optional[datetime]


class LeaderboardEntry(BaseModel):
    id: str
    discord_user_id: str
    discord_username: str
    discord_avatar_url: Optional[str]
    coins: int


class ProfileOut(BaseModel):
    user: UserOut
    bets: List[BetOut]


class UserPublicOut(BaseModel):
    id: str
    discord_user_id: str
    discord_username: str
    discord_avatar_url: Optional[str] = None
    coins: int


class ProfilePublicOut(BaseModel):
    user: UserPublicOut
    bets: List[BetOut]
