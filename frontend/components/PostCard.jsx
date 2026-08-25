"use client";
// ============================================================
// A single community post card — content, optional image,
// like/dislike, comment toggle (reuses CommentSection), and
// share buttons for Facebook / X / native share (mobile) /
// copy-link (for Instagram & TikTok, which have no web share
// URL scheme — see note in ShareButtons below).
// ============================================================
import { useState } from "react";
import { ThumbsUp, ThumbsDown, MessageCircle, Trash2, Share2, Facebook, Link as LinkIcon } from "lucide-react";
import CommentSection from "./CommentSection";
import { reactToPost, deleteCommunityPost, getPostComments, postPostComment, deletePostComment } from "../lib/api";

export default function PostCard({ post, isLoggedIn, onDeleted }) {
  const [reaction, setReaction] = useState(post.my_reaction);
  const [likeCount, setLikeCount] = useState(post.like_count);
  const [dislikeCount, setDislikeCount] = useState(post.dislike_count);
  const [showComments, setShowComments] = useState(false);
  const [showShare, setShowShare] = useState(false);

  const handleReact = async (type) => {
    if (!isLoggedIn) return;
    const prevReaction = reaction;
    // Optimistic update
    if (prevReaction === type) {
      setReaction(null);
      if (type === "like") setLikeCount((c) => c - 1);
      else setDislikeCount((c) => c - 1);
    } else {
      if (prevReaction === "like") setLikeCount((c) => c - 1);
      if (prevReaction === "dislike") setDislikeCount((c) => c - 1);
      if (type === "like") setLikeCount((c) => c + 1);
      else setDislikeCount((c) => c + 1);
      setReaction(type);
    }
    try {
      await reactToPost(post.id, type);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Delete this post?")) return;
    try {
      await deleteCommunityPost(post.id);
      onDeleted?.(post.id);
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="bg-obsidian-light rounded-xl p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          {post.user_avatar_url ? (
            <img src={post.user_avatar_url} alt="" className="w-10 h-10 rounded-full" />
          ) : (
            <div className="w-10 h-10 rounded-full bg-obsidian-lighter" />
          )}
          <div>
            <p className="text-sm font-medium">{post.user_display_name || "Anonymous"}</p>
            <p className="text-xs text-slateui">{new Date(post.created_at).toLocaleString()}</p>
          </div>
        </div>
        {post.is_own && (
          <button onClick={handleDelete} className="text-crimson hover:text-crimson-light">
            <Trash2 size={16} />
          </button>
        )}
      </div>

      {/* Linked title chip, if this post recommends a specific movie/series */}
      {post.linked_title && (
        <div className="inline-block bg-gold/10 text-gold text-xs px-3 py-1 rounded-full mb-3">
          🎬 About: {post.linked_title}
        </div>
      )}

      {/* Content */}
      <p className="text-sm text-slate-200 whitespace-pre-wrap mb-3">{post.content}</p>
      {post.image_url && (
        <img src={post.image_url} alt="" className="w-full max-h-96 object-cover rounded-lg mb-3" />
      )}

      {/* Actions */}
      <div className="flex items-center gap-4 pt-3 border-t border-obsidian-lighter">
        <button
          onClick={() => handleReact("like")}
          disabled={!isLoggedIn}
          className={`flex items-center gap-1.5 text-sm disabled:opacity-40 ${
            reaction === "like" ? "text-gold" : "text-slateui hover:text-slateui-light"
          }`}
        >
          <ThumbsUp size={16} /> {likeCount}
        </button>
        <button
          onClick={() => handleReact("dislike")}
          disabled={!isLoggedIn}
          className={`flex items-center gap-1.5 text-sm disabled:opacity-40 ${
            reaction === "dislike" ? "text-crimson" : "text-slateui hover:text-slateui-light"
          }`}
        >
          <ThumbsDown size={16} /> {dislikeCount}
        </button>
        <button
          onClick={() => setShowComments(!showComments)}
          className="flex items-center gap-1.5 text-sm text-slateui hover:text-slateui-light"
        >
          <MessageCircle size={16} /> {post.comment_count}
        </button>
        <div className="relative ml-auto">
          <button
            onClick={() => setShowShare(!showShare)}
            className="flex items-center gap-1.5 text-sm text-slateui hover:text-slateui-light"
          >
            <Share2 size={16} /> Share
          </button>
          {showShare && <ShareMenu post={post} onClose={() => setShowShare(false)} />}
        </div>
      </div>

      {showComments && (
        <div className="mt-4 pt-4 border-t border-obsidian-lighter">
          <CommentSection
            isLoggedIn={isLoggedIn}
            fetchComments={() => getPostComments(post.id)}
            postComment={(content) => postPostComment(post.id, content)}
            deleteComment={(commentId) => deletePostComment(commentId)}
          />
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------
// Share menu.
//
// HONEST NOTE: Facebook and X (Twitter) both support direct "share
// this URL" links, so those work as one-click buttons. Instagram and
// TikTok do NOT offer any public web URL scheme for posting shared
// content — they only allow sharing via their native mobile apps.
// So for those two, and as a universal fallback, we use the
// browser's native Web Share API (navigator.share) where available
// (mainly mobile), which opens the OS share sheet — including
// Instagram/TikTok if installed. On desktop we fall back to a
// "Copy Link" button, since there's no web equivalent.
// ------------------------------------------------------------------
function ShareMenu({ post, onClose }) {
  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/community#post-${post.id}` : "";
  const shareText = `Check out this post on Cineto: "${post.content.slice(0, 80)}${post.content.length > 80 ? "..." : ""}"`;

  const canNativeShare = typeof navigator !== "undefined" && !!navigator.share;

  const handleNativeShare = async () => {
    try {
      await navigator.share({ title: "Cineto", text: shareText, url: shareUrl });
    } catch {
      // user cancelled — no-op
    }
    onClose();
  };

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(shareUrl);
    alert("Link copied! You can paste it into Instagram, TikTok, or anywhere else.");
    onClose();
  };

  return (
    <div className="absolute right-0 bottom-full mb-2 bg-obsidian border border-obsidian-lighter rounded-lg shadow-xl p-2 z-20 w-48">
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onClose}
        className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-obsidian-light rounded-lg"
      >
        <Facebook size={16} /> Facebook
      </a>
      <a
        href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onClose}
        className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-obsidian-light rounded-lg"
      >
        𝕏 X (Twitter)
      </a>
      {canNativeShare && (
        <button
          onClick={handleNativeShare}
          className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-obsidian-light rounded-lg text-left"
        >
          <Share2 size={16} /> More apps (Instagram, TikTok...)
        </button>
      )}
      <button
        onClick={handleCopyLink}
        className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-obsidian-light rounded-lg text-left"
      >
        <LinkIcon size={16} /> Copy Link
      </button>
    </div>
  );
}
