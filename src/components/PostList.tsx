import { useState, useMemo } from 'react';
import { Post } from '../types';
import { Search, Calendar, User, Tag, Clock, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';

interface PostListProps {
  posts: Post[];
  onPostClick: (postId: string) => void;
  selectedTag: string | null;
  onTagSelect: (tag: string | null) => void;
}

export default function PostList({
  posts,
  onPostClick,
  selectedTag,
  onTagSelect
}: PostListProps) {
  const [searchQuery, setSearchQuery] = useState('');

  // Extract all unique tags
  const allTags = useMemo(() => {
    const tags = new Set<string>();
    posts.forEach((post) => {
      if (Array.isArray(post.tags)) {
        post.tags.forEach((tag) => tags.add(tag));
      }
    });
    return Array.from(tags).sort();
  }, [posts]);

  // Compute read time based on word count (avg 200 words/min)
  const calculateReadTime = (content: string) => {
    const words = content.trim().split(/\s+/).length;
    const minutes = Math.max(1, Math.ceil(words / 200));
    return `${minutes} min read`;
  };

  // Filter posts based on search query and selected tag
  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      const matchesSearch =
        post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        post.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
        post.authorName.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesTag = !selectedTag || (post.tags && post.tags.includes(selectedTag));

      return matchesSearch && matchesTag;
    });
  }, [posts, searchQuery, selectedTag]);

  // Format Date
  const formatDate = (isoString: string) => {
    return new Date(isoString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <div className="space-y-8" id="post-list-container">
      {/* Search and Tags Section */}
      <div className="space-y-4">
        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-zinc-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search posts, writers, or topics..."
            className="w-full pl-11 pr-4 py-3 border border-zinc-200 rounded-xl text-zinc-900 placeholder-zinc-400 bg-white focus:outline-none focus:border-zinc-950 shadow-sm transition-all text-sm sm:text-base"
            id="search-posts-input"
          />
        </div>

        {/* Tag Filters */}
        {allTags.length > 0 && (
          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mr-2">
              Topics:
            </span>
            <button
              onClick={() => onTagSelect(null)}
              className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer transition-all ${
                !selectedTag
                  ? 'bg-zinc-900 text-white'
                  : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
              }`}
            >
              All
            </button>
            {allTags.map((tag) => (
              <button
                key={tag}
                onClick={() => onTagSelect(tag === selectedTag ? null : tag)}
                className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer transition-all flex items-center space-x-1 ${
                  tag === selectedTag
                    ? 'bg-zinc-900 text-white'
                    : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                }`}
              >
                <Tag className="h-3 w-3" />
                <span>{tag}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Blog Feed */}
      <div className="space-y-6">
        {filteredPosts.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-16 bg-zinc-50 rounded-2xl border border-dashed border-zinc-200"
          >
            <p className="text-zinc-500 font-medium">No posts found matching your criteria.</p>
            <p className="text-zinc-400 text-sm mt-1">Try resetting filters or searching for something else.</p>
          </motion.div>
        ) : (
          <div className="grid gap-6">
            {filteredPosts.map((post, index) => (
              <motion.article
                key={post.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(index * 0.05, 0.3) }}
                onClick={() => onPostClick(post.id)}
                className="group p-6 bg-white border border-zinc-100 rounded-xl shadow-xs hover:shadow-md hover:border-zinc-200 transition-all duration-300 cursor-pointer flex flex-col justify-between"
              >
                <div>
                  {/* Category/Tags */}
                  <div className="flex flex-wrap gap-2 mb-3">
                    {post.tags &&
                      post.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center text-[11px] font-semibold uppercase tracking-wider text-zinc-500"
                        >
                          #{tag}
                        </span>
                      ))}
                  </div>

                  {/* Title */}
                  <h2 className="text-xl sm:text-2xl font-serif font-semibold tracking-tight text-zinc-900 group-hover:text-zinc-700 transition-colors line-clamp-2">
                    {post.title}
                  </h2>

                  {/* Brief Preview snippet */}
                  <p className="mt-3 text-zinc-600 text-sm sm:text-base leading-relaxed line-clamp-3">
                    {post.content}
                  </p>
                </div>

                {/* Footer metadata */}
                <div className="mt-6 pt-4 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-500">
                  <div className="flex items-center space-x-4">
                    <span className="flex items-center space-x-1">
                      <User className="h-3.5 w-3.5" />
                      <span className="font-medium text-zinc-700">{post.authorName}</span>
                    </span>
                    <span className="flex items-center space-x-1">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>{formatDate(post.createdAt)}</span>
                    </span>
                    <span className="flex items-center space-x-1 hidden sm:flex">
                      <Clock className="h-3.5 w-3.5" />
                      <span>{calculateReadTime(post.content)}</span>
                    </span>
                  </div>

                  <div className="flex items-center space-x-1 text-zinc-900 font-semibold group-hover:translate-x-1 transition-transform">
                    <span>Read Full</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
