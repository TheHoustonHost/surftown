'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { api } from '@/lib/api';
import { PostCard } from '@/components/feed/PostCard';
import { StoriesRing } from '@/components/stories/StoriesRing';
import { PostComposer } from '@/components/feed/PostComposer';
import { Loader } from 'lucide-react';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { PostSkeleton } from '@/components/ui/LoadingSkeleton';

interface Post {
  id: string;
  author: { id: string; username: string; displayName: string; avatarUrl: string | null };
  content: string;
  mediaUrl: string | null;
  mediaType: string | null;
  createdAt: string;
  reactions: { type: string; count: number }[];
  commentsCount: number;
  userReaction?: string;
}

function FeedContent() {
  const { user, token } = useAuthStore();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const fetchPosts = useCallback(async (append = false) => {
    if (!token) return;
    try {
      const cursorParam = append && cursor ? `&cursor=${cursor}` : '';
      const data = await api.get<{ posts: Post[]; nextCursor: string | null }>(`/posts?limit=20${cursorParam}`);
      setPosts(prev => append ? [...prev, ...data.posts] : data.posts);
      setCursor(data.nextCursor);
      setHasMore(!!data.nextCursor);
    } catch (err) {
      console.error('Failed to load posts:', err);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [token, cursor]);

  useEffect(() => {
    fetchPosts();
  }, []);

  // Infinite scroll with Intersection Observer
  useEffect(() => {
    if (!hasMore || !cursor) return;
    if (observerRef.current) observerRef.current.disconnect();

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          setLoadingMore(true);
          fetchPosts(true);
        }
      },
      { threshold: 0.1 }
    );

    if (loadMoreRef.current) observerRef.current.observe(loadMoreRef.current);
    return () => observerRef.current?.disconnect();
  }, [hasMore, cursor, loadingMore, fetchPosts]);

  const handleNewPost = (post: Post) => {
    setPosts(prev => [post, ...prev]);
  };

  const handleReaction = async (postId: string, type: string) => {
    try {
      const res = await api.post<{ reactions: { type: string; count: number }[] }>(`/posts/${postId}/react`, { type });
      setPosts(prev => prev.map(p =>
        p.id === postId
          ? { ...p, reactions: res.reactions, userReaction: p.userReaction === type ? undefined : type }
          : p
      ));
    } catch (err) {
      console.error('Failed to react:', err);
    }
  };

  const handleDelete = async (postId: string) => {
    try {
      await api.delete(`/posts/${postId}`);
      setPosts(prev => prev.filter(p => p.id !== postId));
    } catch (err) {
      console.error('Failed to delete:', err);
    }
  };

  const handleRefresh = () => {
    setLoading(true);
    setCursor(null);
    setHasMore(true);
    fetchPosts(false);
  };

  return (
    <div className="feed-page">
      <StoriesRing />
      <PostComposer onPost={handleNewPost} />

      <div className="refresh-bar">
        <button className="btn btn-ghost btn-sm" onClick={handleRefresh}>
          🔄 Refresh
        </button>
      </div>

      <div className="feed">
        {loading ? (
          <div className="loading">
            <PostSkeleton />
            <PostSkeleton />
            <PostSkeleton />
          </div>
        ) : posts.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">🌊</span>
            <h3>The waves are quiet</h3>
            <p>Be the first to share something!</p>
          </div>
        ) : (
          posts.map(post => (
            <PostCard
              key={post.id}
              post={post}
              onReact={handleReaction}
              onDelete={post.author.id === user?.id ? handleDelete : undefined}
            />
          ))
        )}

        {loadingMore && (
          <div className="loading-more">
            <Loader size={24} className="spin" />
            <span>Loading more...</span>
          </div>
        )}

        <div ref={loadMoreRef} className="load-more-trigger" />

        {!loading && hasMore && !loadingMore && posts.length > 0 && (
          <button
            className="btn btn-outline load-more-btn"
            onClick={() => { setLoadingMore(true); fetchPosts(true); }}
          >
            Load more
          </button>
        )}
      </div>

      <style jsx>{`
        .feed-page {
          max-width: 680px;
          margin: 0 auto;
          padding: 0 16px;
        }
        .refresh-bar {
          display: flex;
          justify-content: flex-end;
          padding: 8px 0;
        }
        .feed {
          margin-top: 4px;
          display: flex;
          flex-direction: column;
          gap: 16px;
          padding-bottom: 20px;
        }
        .loading {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .loading-more {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 20px;
          color: var(--text-muted);
          font-size: 14px;
        }
        :global(.spin) {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .empty-state {
          text-align: center;
          padding: 60px 20px;
        }
        .empty-icon {
          font-size: 64px;
          display: block;
          margin-bottom: 16px;
        }
        .empty-state h3 {
          font-size: 20px;
          margin-bottom: 8px;
        }
        .empty-state p {
          color: var(--text-muted);
        }
        .load-more-btn {
          align-self: center;
          margin: 8px 0 20px;
        }
        .load-more-trigger {
          height: 1px;
        }
      `}</style>
    </div>
  );
}

export default function FeedPage() {
  return (
    <ErrorBoundary>
      <FeedContent />
    </ErrorBoundary>
  );
}
