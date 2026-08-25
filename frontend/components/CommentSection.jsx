"use client";
// ============================================================
// Generic comment section — used on movie/series detail pages
// (and reusable for community post comments). Everyone
// (including guests) can read comments; only signed-in users
// can post or delete (their own) comments.
//
// Props:
//   isLoggedIn: boolean
//   fetchComments: () => Promise<Comment[]>
//   postComment: (content: string) => Promise<Comment>
//   deleteComment: (commentId: string) => Promise<void>
// ============================================================
import { useEffect, useState } from "react";
import { Trash2, MessageCircle } from "lucide-react";

export default function CommentSection({ isLoggedIn, fetchComments, postComment, deleteComment }) {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = () => {
    fetchComments().then(setComments).catch(() => setComments([])).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = newComment.trim();
    if (!trimmed) return;
    setSubmitting(true);
    try {
      await postComment(trimmed);
      setNewComment("");
      load();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId) => {
    if (!confirm("Delete this comment?")) return;
    try {
      await deleteComment(commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <section className="py-8">
      <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
        <MessageCircle size={20} className="text-gold" /> Comments {comments.length > 0 && `(${comments.length})`}
      </h2>

      {isLoggedIn ? (
        <form onSubmit={handleSubmit} className="mb-6">
          <textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Share your thoughts..."
            rows={3}
            className="w-full bg-obsidian-light rounded-lg px-4 py-3 text-sm border border-obsidian-lighter focus:border-gold outline-none resize-none"
          />
          <button
            type="submit"
            disabled={submitting || !newComment.trim()}
            className="mt-2 bg-gold hover:bg-gold-light text-obsidian font-semibold px-5 py-2 rounded-full text-sm disabled:opacity-50"
          >
            {submitting ? "Posting..." : "Post Comment"}
          </button>
        </form>
      ) : (
        <p className="text-slateui text-sm bg-obsidian-light rounded-lg px-4 py-3 mb-6">
          <a href="/login" className="text-gold hover:underline">Sign in</a> to leave a comment.
        </p>
      )}

      {loading ? (
        <p className="text-slateui text-sm">Loading comments...</p>
      ) : comments.length === 0 ? (
        <p className="text-slateui text-sm">No comments yet. Be the first to share your thoughts.</p>
      ) : (
        <div className="space-y-4">
          {comments.map((c) => (
            <div key={c.id} className="flex gap-3">
              {c.user_avatar_url ? (
                <img src={c.user_avatar_url} alt="" className="w-9 h-9 rounded-full shrink-0" />
              ) : (
                <div className="w-9 h-9 rounded-full bg-obsidian-lighter shrink-0" />
              )}
              <div className="flex-1 bg-obsidian-light rounded-lg px-4 py-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">{c.user_display_name || "Anonymous"}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slateui">
                      {new Date(c.created_at).toLocaleDateString()}
                    </span>
                    {c.is_own && (
                      <button onClick={() => handleDelete(c.id)} className="text-crimson hover:text-crimson-light">
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-sm text-slate-200 mt-1 whitespace-pre-wrap">{c.content}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
