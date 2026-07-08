import { useState, useEffect, FormEvent } from 'react';
import { Comment, User } from '../types';
import { MessageSquare, Send, Trash2, Calendar } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CommentSectionProps {
  postId: string;
  currentUser: User | null;
}

export default function CommentSection({ postId, currentUser }: CommentSectionProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [newCommentText, setNewCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Fetch comments
  useEffect(() => {
    const fetchComments = async () => {
      try {
        const response = await fetch(`/api/posts/${postId}/comments`);
        if (!response.ok) {
          throw new Error('Failed to load comments');
        }
        const data = await response.json();
        setComments(data);
      } catch (err: any) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchComments();
  }, [postId]);

  // Submit new comment
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCommentText.trim()) return;

    setSubmitting(true);
    setError('');
    const token = localStorage.getItem('blog_auth_token');

    try {
      const response = await fetch(`/api/posts/${postId}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ content: newCommentText })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit comment');
      }

      setComments((prev) => [...prev, data]);
      setNewCommentText('');
    } catch (err: any) {
      setError(err.message || 'Error submitting comment');
    } finally {
      setSubmitting(false);
    }
  };

  // Delete a comment
  const handleDelete = async (commentId: string) => {
    if (!window.confirm('Delete this comment?')) return;

    const token = localStorage.getItem('blog_auth_token');

    try {
      const response = await fetch(`/api/posts/${postId}/comments/${commentId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to delete comment');
      }

      setComments((prev) => prev.filter((comment) => comment.id !== commentId));
    } catch (err: any) {
      alert(err.message || 'Error deleting comment');
    }
  };

  // Formatting date
  const formatDate = (isoString: string) => {
    return new Date(isoString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Get User Initials for Avatar
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  return (
    <div className="space-y-6" id="comments-section">
      <div className="flex items-center space-x-2 text-zinc-900">
        <MessageSquare className="h-5 w-5" />
        <h3 className="font-serif font-semibold text-lg sm:text-xl">
          Comments ({comments.length})
        </h3>
      </div>

      {/* Comment Submission Form */}
      {currentUser ? (
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0 h-9 w-9 rounded-full bg-zinc-900 text-white font-semibold flex items-center justify-center text-sm shadow-inner">
              {getInitials(currentUser.displayName)}
            </div>
            <div className="flex-1">
              <textarea
                rows={3}
                value={newCommentText}
                onChange={(e) => setNewCommentText(e.target.value)}
                placeholder="Share your thoughts on this post..."
                className="w-full p-3 border border-zinc-200 rounded-xl text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-zinc-950 shadow-xs text-sm sm:text-base resize-none"
                id="comment-text-input"
              />
            </div>
          </div>
          {error && <p className="text-xs text-red-500 text-right">{error}</p>}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || !newCommentText.trim()}
              className="flex items-center space-x-1.5 px-4 py-2 bg-zinc-950 text-white rounded-lg hover:bg-zinc-900 disabled:bg-zinc-200 disabled:text-zinc-400 text-sm font-semibold transition-colors cursor-pointer"
              id="btn-submit-comment"
            >
              <span>{submitting ? 'Posting...' : 'Comment'}</span>
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
        </form>
      ) : (
        <div className="bg-zinc-50 border border-zinc-150 rounded-xl p-4 text-center">
          <p className="text-sm text-zinc-500">
            Please log in or register above to join the discussion.
          </p>
        </div>
      )}

      {/* Comment List */}
      <div className="space-y-4">
        {loading ? (
          <div className="text-center py-4">
            <span className="inline-block h-5 w-5 border-2 border-zinc-300 border-t-zinc-900 rounded-full animate-spin" />
          </div>
        ) : comments.length === 0 ? (
          <p className="text-zinc-400 text-sm italic py-4">No comments yet. Be the first to reply!</p>
        ) : (
          <div className="divide-y divide-zinc-100">
            <AnimatePresence initial={false}>
              {comments.map((comment, index) => {
                const canDelete = currentUser && currentUser.uid === comment.authorId;
                return (
                  <motion.div
                    key={comment.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    className="py-4 flex items-start space-x-3 first:pt-0 group"
                  >
                    <div className="flex-shrink-0 h-8 w-8 rounded-full bg-zinc-100 text-zinc-700 border border-zinc-200 font-semibold flex items-center justify-center text-xs">
                      {getInitials(comment.authorName)}
                    </div>
                    
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <span className="text-sm font-semibold text-zinc-900">
                            {comment.authorName}
                          </span>
                          <span className="text-[11px] text-zinc-400 flex items-center space-x-1">
                            <Calendar className="h-3 w-3" />
                            <span>{formatDate(comment.createdAt)}</span>
                          </span>
                        </div>

                        {canDelete && (
                          <button
                            onClick={() => handleDelete(comment.id)}
                            className="p-1 rounded text-zinc-400 hover:text-red-600 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                            title="Delete comment"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      
                      <p className="text-zinc-700 text-sm leading-relaxed whitespace-pre-wrap">
                        {comment.content}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
