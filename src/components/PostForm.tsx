import { useState, useEffect, FormEvent, KeyboardEvent } from 'react';
import { Post } from '../types';
import { Tag, Plus, X, ArrowLeft, Save } from 'lucide-react';
import { motion } from 'motion/react';

interface PostFormProps {
  postToEdit?: Post | null;
  onCancel: () => void;
  onSubmitSuccess: () => void;
}

export default function PostForm({
  postToEdit,
  onCancel,
  onSubmitSuccess
}: PostFormProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (postToEdit) {
      setTitle(postToEdit.title);
      setContent(postToEdit.content);
      setTags(postToEdit.tags || []);
    }
  }, [postToEdit]);

  const handleAddTag = (e?: FormEvent) => {
    if (e) e.preventDefault();
    const cleanTag = tagInput.trim().toLowerCase().replace(/[^a-zA-Z0-9]/g, '');
    if (cleanTag && !tags.includes(cleanTag)) {
      setTags([...tags, cleanTag]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === ' ' || e.key === ',') {
      e.preventDefault();
      handleAddTag();
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!title.trim() || !content.trim()) {
      setError('Title and content cannot be blank.');
      return;
    }

    setLoading(true);
    const token = localStorage.getItem('blog_auth_token');
    const url = postToEdit ? `/api/posts/${postToEdit.id}` : '/api/posts';
    const method = postToEdit ? 'PUT' : 'POST';

    try {
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ title, content, tags })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to save post');
      }

      onSubmitSuccess();
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred while saving.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 15 }}
      className="max-w-3xl mx-auto space-y-8 pb-16"
      id="post-form-container"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={onCancel}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 hover:border-zinc-950 text-sm text-zinc-600 hover:text-zinc-950 transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Cancel</span>
        </button>
        <h2 className="text-xl sm:text-2xl font-serif font-bold text-zinc-950">
          {postToEdit ? 'Edit Blog Post' : 'Write a New Post'}
        </h2>
        <div className="w-20 hidden sm:block" /> {/* spacer for visual symmetry */}
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-600 rounded-xl text-sm font-medium">
          {error}
        </div>
      )}

      {/* Main Edit Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500">
            Post Title
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="An elegant, captivating title..."
            className="w-full px-4 py-3 border border-zinc-200 rounded-xl text-zinc-900 placeholder-zinc-400 bg-white focus:outline-none focus:border-zinc-950 shadow-sm text-base sm:text-xl font-serif"
            id="post-title-input"
          />
        </div>

        {/* Topics/Tags Section */}
        <div className="space-y-3">
          <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500">
            Topics & Tags (Press space or comma to add)
          </label>
          <div className="flex space-x-2">
            <div className="relative flex-1">
              <Tag className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="tech, travel, thoughts..."
                className="w-full pl-10 pr-4 py-2 border border-zinc-200 rounded-xl text-zinc-900 placeholder-zinc-400 bg-white focus:outline-none focus:border-zinc-950 text-sm"
              />
            </div>
            <button
              type="button"
              onClick={() => handleAddTag()}
              className="px-3.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 rounded-xl transition-all cursor-pointer flex items-center justify-center border border-zinc-200"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          {/* Active Tags list */}
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center space-x-1 pl-2.5 pr-1.5 py-1 rounded-full bg-zinc-900 text-white text-xs font-medium"
                >
                  <span>#{tag}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    className="p-0.5 hover:bg-zinc-800 rounded-full transition-colors cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500">
            Story Content
          </label>
          <textarea
            required
            rows={15}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Tell your story. Write with clear thoughts, double spaces for paragraphs..."
            className="w-full p-4 border border-zinc-200 rounded-xl text-zinc-900 placeholder-zinc-400 bg-white focus:outline-none focus:border-zinc-950 shadow-sm text-sm sm:text-base leading-relaxed resize-y min-h-[300px]"
            id="post-content-input"
          />
        </div>

        <div className="flex justify-end pt-4">
          <button
            type="submit"
            disabled={loading}
            className="flex items-center space-x-2 px-6 py-3 bg-zinc-950 hover:bg-zinc-900 disabled:bg-zinc-300 text-white rounded-xl text-sm font-semibold transition-colors shadow-md cursor-pointer"
            id="btn-save-post"
          >
            {loading ? (
              <span className="inline-block h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <Save className="h-4 w-4" />
                <span>{postToEdit ? 'Save Changes' : 'Publish Story'}</span>
              </>
            )}
          </button>
        </div>
      </form>
    </motion.div>
  );
}
