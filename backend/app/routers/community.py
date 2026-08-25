# ============================================================
# Community router — "The Screening Room".
# Anyone (including guests) can READ posts, reactions, and post
# comments. Only signed-in users can create posts, react
# (like/dislike), or comment on posts.
# ============================================================
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, selectinload
from sqlalchemy import select

from app.database import get_db
from app.models import CommunityPost, PostReaction, PostComment, Movie, Series
from app.schemas import PostCreate, PostOut, ReactionIn, PostCommentIn, PostCommentOut
from app.deps import require_user, get_current_user_optional

router = APIRouter()


def _serialize_post(post, current_user_id, my_reaction=None):
    linked_title = None
    if post.movie:
        linked_title = post.movie.title
    elif post.series:
        linked_title = post.series.title
    return {
        "id": post.id,
        "content": post.content,
        "image_url": post.image_url,
        "movie_id": post.movie_id,
        "series_id": post.series_id,
        "like_count": post.like_count,
        "dislike_count": post.dislike_count,
        "comment_count": post.comment_count,
        "created_at": post.created_at,
        "user_id": post.user_id,
        "user_display_name": post.user.display_name if post.user else None,
        "user_avatar_url": post.user.avatar_url if post.user else None,
        "my_reaction": my_reaction,
        "is_own": str(post.user_id) == str(current_user_id) if current_user_id else False,
        "linked_title": linked_title,
    }


@router.get("/posts", response_model=list[PostOut])
def list_posts(
    db: Session = Depends(get_db),
    user=Depends(get_current_user_optional),
    limit: int = Query(30, le=100),
    before: str = Query(None, description="ISO timestamp — return posts created before this (pagination)"),
):
    """Feed of community posts, newest first."""
    q = (
        select(CommunityPost)
        .options(selectinload(CommunityPost.user), selectinload(CommunityPost.movie), selectinload(CommunityPost.series))
        .order_by(CommunityPost.created_at.desc())
        .limit(limit)
    )
    if before:
        q = q.where(CommunityPost.created_at < before)
    posts = db.execute(q).scalars().all()

    my_reactions = {}
    if user:
        reactions = db.execute(
            select(PostReaction).where(PostReaction.user_id == user["id"])
        ).scalars().all()
        my_reactions = {str(r.post_id): r.reaction for r in reactions}

    current_id = user["id"] if user else None
    return [_serialize_post(p, current_id, my_reactions.get(str(p.id))) for p in posts]


@router.post("/posts", response_model=PostOut)
def create_post(payload: PostCreate, db: Session = Depends(get_db), user=Depends(require_user)):
    if payload.movie_id and not db.get(Movie, payload.movie_id):
        raise HTTPException(status_code=404, detail="Referenced movie not found")
    if payload.series_id and not db.get(Series, payload.series_id):
        raise HTTPException(status_code=404, detail="Referenced series not found")

    post = CommunityPost(id=uuid.uuid4(), user_id=user["id"], **payload.model_dump())
    db.add(post)
    db.commit()
    db.refresh(post)
    # Reload with relationships for serialization
    post = db.execute(
        select(CommunityPost)
        .options(selectinload(CommunityPost.user), selectinload(CommunityPost.movie), selectinload(CommunityPost.series))
        .where(CommunityPost.id == post.id)
    ).scalar_one()
    return _serialize_post(post, user["id"])


@router.delete("/posts/{post_id}")
def delete_post(post_id: str, db: Session = Depends(get_db), user=Depends(require_user)):
    post = db.get(CommunityPost, post_id)
    if not post or str(post.user_id) != str(user["id"]):
        raise HTTPException(status_code=404, detail="Post not found")
    db.delete(post)
    db.commit()
    return {"message": "deleted"}


# ---------------- Reactions (like / dislike) ----------------
@router.post("/posts/{post_id}/react")
def react_to_post(post_id: str, payload: ReactionIn, db: Session = Depends(get_db), user=Depends(require_user)):
    """
    Sets the current user's reaction on a post. Calling this again with
    the same reaction removes it (toggle-off); calling with a different
    reaction switches it.
    """
    post = db.get(CommunityPost, post_id)
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")

    existing = db.execute(
        select(PostReaction).where(PostReaction.post_id == post_id, PostReaction.user_id == user["id"])
    ).scalar_one_or_none()

    if existing and existing.reaction == payload.reaction:
        db.delete(existing)  # toggle off
        db.commit()
        return {"my_reaction": None}

    if existing:
        existing.reaction = payload.reaction
    else:
        db.add(PostReaction(id=uuid.uuid4(), post_id=post_id, user_id=user["id"], reaction=payload.reaction))
    db.commit()
    return {"my_reaction": payload.reaction}


# ---------------- Comments on a post ----------------
@router.get("/posts/{post_id}/comments", response_model=list[PostCommentOut])
def list_post_comments(post_id: str, db: Session = Depends(get_db), user=Depends(get_current_user_optional)):
    comments = db.execute(
        select(PostComment)
        .options(selectinload(PostComment.user))
        .where(PostComment.post_id == post_id)
        .order_by(PostComment.created_at)
    ).scalars().all()
    current_id = user["id"] if user else None
    return [
        {
            "id": c.id,
            "content": c.content,
            "created_at": c.created_at,
            "user_id": c.user_id,
            "user_display_name": c.user.display_name if c.user else None,
            "user_avatar_url": c.user.avatar_url if c.user else None,
            "is_own": str(c.user_id) == str(current_id) if current_id else False,
        }
        for c in comments
    ]


@router.post("/posts/{post_id}/comments", response_model=PostCommentOut)
def create_post_comment(post_id: str, payload: PostCommentIn, db: Session = Depends(get_db), user=Depends(require_user)):
    post = db.get(CommunityPost, post_id)
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    comment = PostComment(id=uuid.uuid4(), post_id=post_id, user_id=user["id"], content=payload.content)
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return {
        "id": comment.id,
        "content": comment.content,
        "created_at": comment.created_at,
        "user_id": comment.user_id,
        "user_display_name": user.get("display_name"),
        "user_avatar_url": None,
        "is_own": True,
    }


@router.delete("/posts/comments/{comment_id}")
def delete_post_comment(comment_id: str, db: Session = Depends(get_db), user=Depends(require_user)):
    comment = db.get(PostComment, comment_id)
    if not comment or str(comment.user_id) != str(user["id"]):
        raise HTTPException(status_code=404, detail="Comment not found")
    db.delete(comment)
    db.commit()
    return {"message": "deleted"}
