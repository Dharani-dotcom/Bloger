/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { User, Post } from './types';
import Navbar from './components/Navbar';
import PostList from './components/PostList';
import PostDetail from './components/PostDetail';
import PostForm from './components/PostForm';
import { BookOpen, PenTool, Sparkles, Feather, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [view, setView] = useState<'feed' | 'detail' | 'create' | 'edit'>('feed');
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [postToEdit, setPostToEdit] = useState<Post | null>(null);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  // Restore session from localStorage on initial load
  useEffect(() => {
    const checkSession = async () => {
      const token = localStorage.getItem('blog_auth_token');
      if (!token) {
        setUser(null);
        return;
      }

      try {
        const response = await fetch('/api/auth/me', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (response.ok) {
          const data = await response.json();
          setUser(data.user);
        } else {
          // Token expired or invalid
          localStorage.removeItem('blog_auth_token');
          setUser(null);
        }
      } catch (err) {
        console.error('Session verification failed:', err);
      }
    };

    checkSession();
  }, []);

  // Fetch all blog posts
  const fetchPosts = async () => {
    setLoadingPosts(true);
    try {
      const response = await fetch('/api/posts');
      if (!response.ok) {
        throw new Error('Could not fetch posts');
      }
      const data = await response.json();
      setPosts(data);
    } catch (err) {
      console.error('Error fetching posts:', err);
    } finally {
      setLoadingPosts(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  // Login Handler
  const handleLoginSuccess = (loggedInUser: User, token: string) => {
    localStorage.setItem('blog_auth_token', token);
    setUser(loggedInUser);
  };

  // Logout Handler
  const handleLogout = async () => {
    const token = localStorage.getItem('blog_auth_token');
    if (token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
      } catch (err) {
        console.error('Logout error:', err);
      }
    }
    localStorage.removeItem('blog_auth_token');
    setUser(null);
    setView('feed');
  };

  // View Navigation Handlers
  const handlePostClick = (postId: string) => {
    setSelectedPostId(postId);
    setView('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditClick = (post: Post) => {
    setPostToEdit(post);
    setView('edit');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeletePostSuccess = () => {
    setView('feed');
    fetchPosts();
  };

  const handleFormCancel = () => {
    setView(view === 'edit' ? 'detail' : 'feed');
    setPostToEdit(null);
  };

  const handleFormSubmitSuccess = () => {
    setView('feed');
    setPostToEdit(null);
    fetchPosts();
  };

  const handleHomeClick = () => {
    setView('feed');
    setSelectedPostId(null);
    setSelectedTag(null);
  };

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col antialiased selection:bg-zinc-900 selection:text-white" id="main-app">
      {/* Top Banner Navigation */}
      <Navbar
        user={user}
        onLogout={handleLogout}
        onLoginSuccess={handleLoginSuccess}
        onCreatePostClick={() => setView('create')}
        onHomeClick={handleHomeClick}
      />

      {/* Main Content Area */}
      <main className="flex-grow max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <AnimatePresence mode="wait">
          {/* VIEW: FEED */}
          {view === 'feed' && (
            <motion.div
              key="feed"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
              className="space-y-12"
            >
              {/* Hero Header */}
              <div className="text-center space-y-4 max-w-2xl mx-auto py-4">
                <motion.div
                  initial={{ scale: 0.95, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.1 }}
                  className="inline-flex items-center space-x-1 px-3 py-1 rounded-full bg-zinc-100 text-zinc-800 text-xs font-semibold uppercase tracking-wider"
                >
                  <Sparkles className="h-3.5 w-3.5 text-zinc-900" />
                  <span>The Written Word</span>
                </motion.div>
                <h1 className="text-4xl sm:text-5xl font-serif font-bold tracking-tight text-zinc-950">
                  Where great minds share their stories.
                </h1>
                <p className="text-zinc-600 text-sm sm:text-base leading-relaxed">
                  Join our community of deep-thinkers, storytellers, and designers. Write blog posts, comment on your favorite articles, and spark conversations.
                </p>
                
                {!user && (
                  <p className="text-xs text-zinc-400 font-medium">
                    * Authenticate using the "Join" or "Login" button to start publishing.
                  </p>
                )}
              </div>

              {/* Feed Content */}
              {loadingPosts ? (
                <div className="flex flex-col justify-center items-center py-24 space-y-4">
                  <div className="h-10 w-10 border-4 border-zinc-200 border-t-zinc-900 rounded-full animate-spin" />
                  <p className="text-zinc-400 text-sm font-medium">Loading stories...</p>
                </div>
              ) : (
                <PostList
                  posts={posts}
                  onPostClick={handlePostClick}
                  selectedTag={selectedTag}
                  onTagSelect={setSelectedTag}
                />
              )}
            </motion.div>
          )}

          {/* VIEW: DETAIL */}
          {view === 'detail' && selectedPostId && (
            <motion.div
              key="detail"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
            >
              <PostDetail
                postId={selectedPostId}
                currentUser={user}
                onBackClick={() => setView('feed')}
                onEditClick={handleEditClick}
                onDeleteSuccess={handleDeletePostSuccess}
              />
            </motion.div>
          )}

          {/* VIEW: CREATE */}
          {view === 'create' && (
            <motion.div
              key="create"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
            >
              <PostForm
                onCancel={handleFormCancel}
                onSubmitSuccess={handleFormSubmitSuccess}
              />
            </motion.div>
          )}

          {/* VIEW: EDIT */}
          {view === 'edit' && postToEdit && (
            <motion.div
              key="edit"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
            >
              <PostForm
                postToEdit={postToEdit}
                onCancel={handleFormCancel}
                onSubmitSuccess={handleFormSubmitSuccess}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Elegant minimalist Footer */}
      <footer className="border-t border-zinc-200 bg-white py-8 mt-auto">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <div className="flex items-center space-x-2">
            <Feather className="h-4 w-4 text-zinc-400" />
            <span className="font-medium text-zinc-700">The Blog Platform</span>
            <span>&bull;</span>
            <span>Crafted for high-fidelity storytelling</span>
          </div>
          <div>
            <span>&copy; {new Date().getFullYear()} Blog Platform. All rights reserved.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
