import { useState, useEffect } from 'react';
import { Post, User, Comment } from '../types';
import { ArrowLeft, Edit2, Trash2, Calendar, User as UserIcon, Clock, Tag } from 'lucide-react';
import CommentSection from './CommentSection';
import { motion } from 'motion/react';

interface PostDetailProps {
  postId: string;
  currentUser: User | null;
  onBackClick: () => void;
  onEditClick: (post: Post) => void;
  onDeleteSuccess: () => void;
}

export default function PostDetail({
  postId,
  currentUser,
  onBackClick,
  onEditClick,
  onDeleteSuccess
}: PostDetailProps) {
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    const fetchPost = async () => {
      try {
        const response = await fetch(`/api/posts/${postId}`);
        if (!response.ok) {
          throw new Error('Failed to load post');
        }
        const data = await response.json();
        setPost(data);
      } catch (err: any) {
        setError(err.message || 'Could not fetch post');
      } finally {
        setLoading(false);
      }
    };

    fetchPost();
  }, [postId]);

  const handleDelete = async () => {
    if (!window.confirm('Are you absolutely sure you want to delete this blog post? This action cannot be undone.')) {
      return;
    }

    setDeleteLoading(true);
    const token = localStorage.getItem('blog_auth_token');

    try {
      const response = await fetch(`/api/posts/${postId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to delete post');
      }

      onDeleteSuccess();
    } catch (err: any) {
      alert(err.message || 'Error deleting post');
    } finally {
      setDeleteLoading(false);
    }
  };

  const calculateReadTime = (content: string) => {
    const words = content.trim().split(/\s+/).length;
    const minutes = Math.max(1, Math.ceil(words / 200));
    return `${minutes} min read`;
  };

  const formatDate = (isoString: string) => {
    return new Date(isoString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="h-8 w-8 border-4 border-zinc-200 border-t-zinc-900 rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500 font-medium">Error: {error || 'Post not found'}</p>
        <button
          onClick={onBackClick}
          className="mt-4 px-4 py-2 border border-zinc-200 rounded-lg text-sm text-zinc-600 hover:text-zinc-900 transition-colors"
        >
          Return to Feed
        </button>
      </div>
    );
  }

  const isAuthor = currentUser && currentUser.uid === post.authorId;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="max-w-3xl mx-auto space-y-8 pb-16"
      id="post-detail-container"
    >
      {/* Back Navigation & Controls */}
      <div className="flex justify-between items-center">
        <button
          onClick={onBackClick}
          className="flex items-center space-x-1 px-3 py-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-sm text-zinc-600 hover:text-zinc-950 transition-colors cursor-pointer"
          id="btn-back-to-feed"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to feed</span>
        </button>

        {isAuthor && (
          <div className="flex items-center space-x-2">
            <button
              onClick={() => onEditClick(post)}
              disabled={deleteLoading}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 hover:border-zinc-950 text-sm text-zinc-600 hover:text-zinc-950 transition-colors cursor-pointer"
              id="btn-edit-post"
            >
              <Edit2 className="h-4 w-4" />
              <span>Edit</span>
            </button>
            <button
              onClick={handleDelete}
              disabled={deleteLoading}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-sm text-red-600 hover:text-red-700 transition-colors cursor-pointer"
              id="btn-delete-post"
            >
              <Trash2 className="h-4 w-4" />
              <span>Delete</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Post Header */}
      <header className="space-y-4">
        {post.tags && post.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {post.tags.map(tag => (
              <span key={tag} className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-md bg-zinc-100 text-zinc-600 text-xs font-medium">
                <Tag className="h-3 w-3" />
                <span>{tag}</span>
              </span>
            ))}
          </div>
        )}

        <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold tracking-tight text-zinc-950 leading-tight">
          {post.title}
        </h1>

        <div className="flex flex-wrap items-center gap-4 text-sm text-zinc-500 pt-2 border-b border-zinc-100 pb-4">
          <span className="flex items-center space-x-1.5">
            <UserIcon className="h-4 w-4 text-zinc-400" />
            <span className="font-semibold text-zinc-800">{post.authorName}</span>
          </span>
          <span className="flex items-center space-x-1.5">
            <Calendar className="h-4 w-4 text-zinc-400" />
            <span>{formatDate(post.createdAt)}</span>
          </span>
          <span className="flex items-center space-x-1.5">
            <Clock className="h-4 w-4 text-zinc-400" />
            <span>{calculateReadTime(post.content)}</span>
          </span>
        </div>
      </header>

      {/* Main Post Content */}
      <article className="prose prose-zinc max-w-none text-zinc-800 leading-relaxed text-base sm:text-lg space-y-6">
        {post.content.split('\n\n').map((paragraph, index) => {
          if (!paragraph.trim()) return null;
          return <p key={index}>{paragraph}</p>;
        })}
      </article>

      {/* Comment Section Divider */}
      <div className="border-t border-zinc-200 my-12" />

      {/* Comment Section Component */}
      <CommentSection postId={postId} currentUser={currentUser} />
    </motion.div>
  );
}
