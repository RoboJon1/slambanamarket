from datetime import datetime
from typing import List
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from uuid import uuid4

from .config import settings
from .database import get_db
from .auth import get_current_user
from . import models, schemas, crud

app = FastAPI(title="SlambanaMarket API")

origins = [o.strip() for o in settings.cors_origins.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/me", response_model=schemas.UserOut)
def me(user: models.User = Depends(get_current_user)):
    return user


@app.get("/events", response_model=List[schemas.EventOut])
def list_events(
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    now = datetime.utcnow()
    events = db.query(models.Event).order_by(models.Event.created_at.desc()).all()
    results = []
    for event in events:
        crud.close_if_expired(db, event, now)
        yes_total, no_total = crud.event_totals(db, event.id)
        total = yes_total + no_total
        yes_percent = int((yes_total / total) * 100) if total else 0
        no_percent = 100 - yes_percent if total else 0
        user_has_bet = db.query(models.Bet).filter_by(event_id=event.id, user_id=user.id).count() > 0
        results.append(
            schemas.EventOut(
                id=event.id,
                title=event.title,
                description=event.description,
                creator_user_id=event.creator_user_id,
                status=event.status.value,
                close_at=event.close_at,
                created_at=event.created_at,
                closed_at=event.closed_at,
                yes_total=yes_total,
                no_total=no_total,
                yes_percent=yes_percent,
                no_percent=no_percent,
                user_has_bet=user_has_bet,
            )
        )
    return results


@app.post("/events", response_model=schemas.EventOut)
def create_event(
    payload: schemas.EventCreate,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    event = models.Event(
        id=str(uuid4()),
        title=payload.title,
        description=payload.description,
        creator_user_id=user.id,
        status=models.EventStatus.open,
        close_at=payload.close_at,
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return schemas.EventOut(
        id=event.id,
        title=event.title,
        description=event.description,
        creator_user_id=event.creator_user_id,
        status=event.status.value,
        close_at=event.close_at,
        created_at=event.created_at,
        closed_at=event.closed_at,
        yes_total=0,
        no_total=0,
        yes_percent=0,
        no_percent=0,
        user_has_bet=False,
    )


@app.post("/events/{event_id}/close")
def close_event(
    event_id: str,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    event = db.query(models.Event).filter_by(id=event_id).one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    if event.creator_user_id != user.id and not user.is_admin:
        raise HTTPException(status_code=403, detail="Not allowed")
    if event.status != models.EventStatus.open:
        return {"status": event.status.value}
    event.status = models.EventStatus.closed
    event.closed_at = datetime.utcnow()
    db.commit()
    return {"status": "closed"}


@app.post("/events/{event_id}/bets", response_model=schemas.BetOut)
def place_bet(
    event_id: str,
    payload: schemas.BetCreate,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    event = db.query(models.Event).filter_by(id=event_id).one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    crud.close_if_expired(db, event, datetime.utcnow())
    if event.status != models.EventStatus.open:
        raise HTTPException(status_code=400, detail="Betting is closed")
    if payload.amount > user.coins:
        raise HTTPException(status_code=400, detail="Insufficient coins")

    user.coins -= payload.amount
    existing_bets = (
        db.query(models.Bet)
        .filter_by(event_id=event.id, user_id=user.id, side=models.BetSide(payload.side))
        .order_by(models.Bet.created_at.asc())
        .all()
    )
    if existing_bets:
        bet = existing_bets[0]
        existing_total = sum(b.amount for b in existing_bets)
        bet.amount = existing_total + payload.amount
        bet.created_at = datetime.utcnow()
        for extra in existing_bets[1:]:
            db.delete(extra)
    else:
        bet = models.Bet(
            id=str(uuid4()),
            event_id=event.id,
            user_id=user.id,
            side=models.BetSide(payload.side),
            amount=payload.amount,
        )
        db.add(bet)
    db.add(models.LedgerEntry(
        id=str(uuid4()),
        user_id=user.id,
        event_id=event.id,
        delta=-payload.amount,
        reason=models.LedgerReason.bet,
    ))
    db.commit()
    db.refresh(bet)
    return schemas.BetOut(
        id=bet.id,
        event_id=bet.event_id,
        side=bet.side.value,
        amount=bet.amount,
        created_at=bet.created_at,
    )


@app.post("/events/{event_id}/propose")
def propose_resolution(
    event_id: str,
    payload: schemas.ResolutionPropose,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    event = db.query(models.Event).filter_by(id=event_id).one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    if event.creator_user_id != user.id and not user.is_admin:
        raise HTTPException(status_code=403, detail="Not allowed")
    crud.close_if_expired(db, event, datetime.utcnow())
    if event.status != models.EventStatus.closed:
        raise HTTPException(status_code=400, detail="Event must be closed before proposing")

    resolution = db.query(models.Resolution).filter_by(event_id=event.id).one_or_none()
    if resolution:
        resolution.proposed_result = models.ResolutionResult(payload.result)
        resolution.proposed_by_user_id = user.id
    else:
        resolution = models.Resolution(
            id=str(uuid4()),
            event_id=event.id,
            proposed_by_user_id=user.id,
            proposed_result=models.ResolutionResult(payload.result),
        )
        db.add(resolution)
    db.commit()
    return {"status": "ok"}


@app.post("/events/{event_id}/resolve")
def resolve_event(
    event_id: str,
    payload: schemas.ResolutionPropose,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    if not user.is_admin:
        raise HTTPException(status_code=403, detail="Admins only")

    event = db.query(models.Event).filter_by(id=event_id).one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    if event.status == models.EventStatus.resolved:
        raise HTTPException(status_code=400, detail="Already resolved")
    crud.close_if_expired(db, event, datetime.utcnow())
    if event.status != models.EventStatus.closed:
        raise HTTPException(status_code=400, detail="Event must be closed before resolving")

    resolution = db.query(models.Resolution).filter_by(event_id=event.id).one_or_none()
    if not resolution:
        resolution = models.Resolution(
            id=str(uuid4()),
            event_id=event.id,
            proposed_by_user_id=user.id,
            proposed_result=models.ResolutionResult(payload.result),
        )
        db.add(resolution)

    resolution.proposed_result = models.ResolutionResult(payload.result)
    resolution.admin_approved_by = user.id
    resolution.approved_at = datetime.utcnow()
    resolution.resolved_at = datetime.utcnow()

    bets = db.query(models.Bet).filter_by(event_id=event.id).all()
    if resolution.proposed_result == models.ResolutionResult.invalid:
        for bet in bets:
            bettor = db.query(models.User).filter_by(id=bet.user_id).one()
            bettor.coins += bet.amount
            db.add(models.LedgerEntry(
                id=str(uuid4()),
                user_id=bettor.id,
                event_id=event.id,
                delta=bet.amount,
                reason=models.LedgerReason.refund_invalid,
            ))
    else:
        winning_side = models.BetSide(resolution.proposed_result.value)
        total_pot = sum(b.amount for b in bets)
        winner_pot = sum(b.amount for b in bets if b.side == winning_side)
        if winner_pot == 0:
            for bet in bets:
                bettor = db.query(models.User).filter_by(id=bet.user_id).one()
                bettor.coins += bet.amount
                db.add(models.LedgerEntry(
                    id=str(uuid4()),
                    user_id=bettor.id,
                    event_id=event.id,
                    delta=bet.amount,
                    reason=models.LedgerReason.refund_invalid,
                ))
        else:
            for bet in bets:
                if bet.side != winning_side:
                    continue
                payout = int((bet.amount / winner_pot) * total_pot)
                if payout <= 0:
                    continue
                bettor = db.query(models.User).filter_by(id=bet.user_id).one()
                bettor.coins += payout
                db.add(models.LedgerEntry(
                    id=str(uuid4()),
                    user_id=bettor.id,
                    event_id=event.id,
                    delta=payout,
                    reason=models.LedgerReason.payout,
                ))

    event.status = models.EventStatus.resolved
    db.commit()
    return {"status": "resolved"}


@app.get("/events/{event_id}/bets", response_model=List[schemas.EventBetOut])
def event_bets(
    event_id: str,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    event = db.query(models.Event).filter_by(id=event_id).one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    bets = (
        db.query(models.Bet)
        .filter_by(event_id=event.id)
        .order_by(models.Bet.created_at.desc())
        .all()
    )
    merged = {}
    for bet in bets:
        key = (bet.user_id, bet.side.value)
        if key not in merged:
            merged[key] = {
                "id": bet.id,
                "event_id": bet.event_id,
                "side": bet.side.value,
                "amount": bet.amount,
                "created_at": bet.created_at,
                "user": bet.user,
            }
        else:
            merged[key]["amount"] += bet.amount
            if bet.created_at > merged[key]["created_at"]:
                merged[key]["created_at"] = bet.created_at
    merged_bets = list(merged.values())
    merged_bets.sort(key=lambda item: item["created_at"], reverse=True)
    return [
        schemas.EventBetOut(
            id=item["id"],
            event_id=item["event_id"],
            side=item["side"],
            amount=item["amount"],
            created_at=item["created_at"],
            user=schemas.BetUserOut(
                id=item["user"].id,
                discord_user_id=item["user"].discord_user_id,
                discord_username=item["user"].discord_username,
                discord_avatar_url=item["user"].discord_avatar_url,
            ),
        )
        for item in merged_bets
    ]


@app.get("/leaderboard", response_model=List[schemas.LeaderboardEntry])
def leaderboard(
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    users = db.query(models.User).order_by(models.User.coins.desc()).limit(100).all()
    return [
        schemas.LeaderboardEntry(
            id=u.id,
            discord_user_id=u.discord_user_id,
            discord_username=u.discord_username,
            discord_avatar_url=u.discord_avatar_url,
            coins=u.coins,
        )
        for u in users
    ]


@app.get("/profile/bets", response_model=schemas.ProfileOut)
def profile_bets(
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    bets = db.query(models.Bet).filter_by(user_id=user.id).order_by(models.Bet.created_at.desc()).all()
    bet_out = [
        schemas.BetOut(
            id=b.id,
            event_id=b.event_id,
            side=b.side.value,
            amount=b.amount,
            created_at=b.created_at,
        )
        for b in bets
    ]
    return schemas.ProfileOut(user=user, bets=bet_out)


@app.get("/users/{user_id}/profile", response_model=schemas.ProfilePublicOut)
def user_profile(
    user_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    target = db.query(models.User).filter_by(id=user_id).one_or_none()
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
    bets = (
        db.query(models.Bet)
        .filter_by(user_id=target.id)
        .order_by(models.Bet.created_at.desc())
        .all()
    )
    bet_out = [
        schemas.BetOut(
            id=b.id,
            event_id=b.event_id,
            side=b.side.value,
            amount=b.amount,
            created_at=b.created_at,
        )
        for b in bets
    ]
    return schemas.ProfilePublicOut(
        user=schemas.UserPublicOut(
            id=target.id,
            discord_user_id=target.discord_user_id,
            discord_username=target.discord_username,
            discord_avatar_url=target.discord_avatar_url,
            coins=target.coins,
        ),
        bets=bet_out,
    )
