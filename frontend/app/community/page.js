// ============================================================
// "The Screening Room" — the community feed. Signed-in users
// can post (with optional image), like/dislike, comment, and
// share posts. Guests can read everything but see prompts to
// sign in wherever they'd need to interact.
// ============================================================
"use client";
import { useEffect, useState } from "react";
import { Clapperboard } from "lucide-react";
import CreatePostForm from "../../components/CreatePostForm";
import PostCard from "../../components/PostCard";
import { supabase } from "../../lib/supabaseClient";
import { getCommunityPosts } from "../../lib/api";

export default function CommunityPage() {
  const [user, setUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data?.session?.user ?? null));
  }, []);

  const loadPosts = () => {
    getCommunityPosts().then(setPosts).catch(() => setPosts([])).finally(() => setLoading(false));
  };

  useEffect(() => { loadPosts(); }, []);

  const handlePosted = (newPost) => {
    setPosts((prev) => [newPost, ...prev]);
  };

  const handleDeleted = (postId) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  };

  return (
    <div className="max-w-2xl mx-auto px-4 md:px-8 py-8">
      <div className="flex items-center gap-3 mb-2">
        <Clapperboard className="text-gold" size={28} />
        <h1 className="text-2xl md:text-3xl font-bold">The Screening Room</h1>
      </div>
      <p className="text-slateui text-sm mb-6">
        Share your thoughts, recommend movies & series, and see what the community is watching.
      </p>

      {user ? (
        <CreatePostForm onPosted={handlePosted} />
      ) : (
        <div className="bg-obsidian-light rounded-xl p-5 mb-6 text-center">
          <p className="text-slateui text-sm">
            <a href="/login" className="text-gold font-semibold hover:underline">Sign in</a> to post, like, and comment. Everyone can read the feed below.
          </p>
        </div>
      )}

      {loading ? (
        <p className="text-slateui text-sm text-center py-8">Loading posts...</p>
      ) : posts.length === 0 ? (
        <p className="text-slateui text-sm text-center py-8">
          No posts yet. {user ? "Be the first to share something!" : "Check back soon."}
        </p>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <div key={post.id} id={`post-${post.id}`}>
              <PostCard post={post} isLoggedIn={!!user} onDeleted={handleDeleted} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
