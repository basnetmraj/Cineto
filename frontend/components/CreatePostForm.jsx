"use client";
// ============================================================
// Form for creating a new community post — text + optional image.
// Only rendered for signed-in users (Community page hides this
// for guests and shows a sign-in prompt instead).
// ============================================================
import { useState } from "react";
import { Image as ImageIcon, X } from "lucide-react";
import { uploadImage } from "../lib/supabaseClient";
import { createCommunityPost } from "../lib/api";

export default function CreatePostForm({ onPosted }) {
  const [content, setContent] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) return;
    setError("");
    setSubmitting(true);
    try {
      let imageUrl = null;
      if (imageFile) imageUrl = await uploadImage(imageFile, "community");
      const post = await createCommunityPost({ content: trimmed, image_url: imageUrl });
      onPosted(post);
      setContent("");
      setImageFile(null);
      setImagePreview(null);
    } catch (err) {
      setError(err.message || "Failed to create post.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-obsidian-light rounded-xl p-5 mb-6">
      {error && <p className="text-crimson text-sm mb-3">{error}</p>}
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="What's on your mind? Recommend a movie, share a thought..."
        rows={3}
        className="w-full bg-obsidian rounded-lg px-4 py-3 text-sm border border-obsidian-lighter focus:border-gold outline-none resize-none"
      />

      {imagePreview && (
        <div className="relative mt-3 inline-block">
          <img src={imagePreview} alt="Preview" className="max-h-48 rounded-lg" />
          <button
            type="button"
            onClick={() => { setImageFile(null); setImagePreview(null); }}
            className="absolute -top-2 -right-2 bg-crimson text-white rounded-full p-1"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <div className="flex items-center justify-between mt-3">
        <label className="flex items-center gap-2 text-sm text-slateui hover:text-gold cursor-pointer">
          <ImageIcon size={18} />
          <span>Add photo</span>
          <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
        </label>
        <button
          type="submit"
          disabled={submitting || !content.trim()}
          className="bg-gold hover:bg-gold-light text-obsidian font-semibold px-5 py-2 rounded-full text-sm disabled:opacity-50"
        >
          {submitting ? "Posting..." : "Post"}
        </button>
      </div>
    </form>
  );
}
