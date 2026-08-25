# ============================================================
# Comments router — movie & series comments.
# Anyone (including guests) can READ comments. Only signed-in
# users can POST or DELETE (their own) comments.
# ============================================================
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, selectinload
from sqlalchemy import select
import uuid

from app.database import get_db
from app.models import MovieComment, SeriesComment
from app.schemas import CommentIn, CommentOut
from app.deps import require_user, get_current_user_optional

router = APIRouter()


def _serialize(comment, current_user_id):
    return {
        "id": comment.id,
        "content": comment.content,
        "created_at": comment.created_at,
        "user_id": comment.user_id,
        "user_display_name": comment.user.display_name if comment.user else None,
        "user_avatar_url": comment.user.avatar_url if comment.user else None,
        "is_own": str(comment.user_id) == str(current_user_id) if current_user_id else False,
    }


# ---------------- Movie comments ----------------
@router.get("/movie/{movie_id}", response_model=list[CommentOut])
def list_movie_comments(movie_id: int, db: Session = Depends(get_db), user=Depends(get_current_user_optional)):
    comments = db.execute(
        select(MovieComment)
        .options(selectinload(MovieComment.user))
        .where(MovieComment.movie_id == movie_id)
        .order_by(MovieComment.created_at.desc())
    ).scalars().all()
    current_id = user["id"] if user else None
    return [_serialize(c, current_id) for c in comments]


@router.post("/movie/{movie_id}", response_model=CommentOut)
def create_movie_comment(movie_id: int, payload: CommentIn, db: Session = Depends(get_db), user=Depends(require_user)):
    comment = MovieComment(id=uuid.uuid4(), movie_id=movie_id, user_id=user["id"], content=payload.content)
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return _serialize(comment, user["id"])


@router.delete("/movie/{comment_id}")
def delete_movie_comment(comment_id: str, db: Session = Depends(get_db), user=Depends(require_user)):
    comment = db.get(MovieComment, comment_id)
    if not comment or str(comment.user_id) != str(user["id"]):
        raise HTTPException(status_code=404, detail="Comment not found")
    db.delete(comment)
    db.commit()
    return {"message": "deleted"}


# ---------------- Series comments ----------------
@router.get("/series/{series_id}", response_model=list[CommentOut])
def list_series_comments(series_id: int, db: Session = Depends(get_db), user=Depends(get_current_user_optional)):
    comments = db.execute(
        select(SeriesComment)
        .options(selectinload(SeriesComment.user))
        .where(SeriesComment.series_id == series_id)
        .order_by(SeriesComment.created_at.desc())
    ).scalars().all()
    current_id = user["id"] if user else None
    return [_serialize(c, current_id) for c in comments]


@router.post("/series/{series_id}", response_model=CommentOut)
def create_series_comment(series_id: int, payload: CommentIn, db: Session = Depends(get_db), user=Depends(require_user)):
    comment = SeriesComment(id=uuid.uuid4(), series_id=series_id, user_id=user["id"], content=payload.content)
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return _serialize(comment, user["id"])


@router.delete("/series/{comment_id}")
def delete_series_comment(comment_id: str, db: Session = Depends(get_db), user=Depends(require_user)):
    comment = db.get(SeriesComment, comment_id)
    if not comment or str(comment.user_id) != str(user["id"]):
        raise HTTPException(status_code=404, detail="Comment not found")
    db.delete(comment)
    db.commit()
    return {"message": "deleted"}
