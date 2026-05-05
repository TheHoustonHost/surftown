'use client';

import { useState } from 'react';
import Link from 'next/link';
import { MoreHorizontal, Trash2, MessageCircle, Heart } from 'lucide-react';

const REACTIONS = [
  { type: 'like', emoji: '👍' },
  { type: 'love', emoji: '❤️' },
  { type: 'laugh', emoji: '😂' },
  { type: 'wow', emoji: '😮' },
  { type: 'sad', emoji: '😢' },
  { type: 'angry', emoji: '😡' },
];

export function PostCard({ post, onReact, onDelete }: { post: any; onReact: (id: string, type: string) => void; onDelete?: (id: string) => void }) {
  const [showMenu, setShowMenu] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<any[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [newComment, setNewComment] = useState('');

  const formatTime = (date: string) => {
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h`;
    return d.toLocaleDateString();
  };

  const loadComments = async () => {
    if (showComments) { setShowComments(false); return; }
    setShowComments(true);
    if (comments.length > 0) return;
    setLoadingComments(true);
    try {
      const data = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'}/posts/${post.id}/comments`).then(r => r.json());
      setComments(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingComments(false);
    }
  };

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      const comment = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'}/posts/${post.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('surftown-auth')}` },
        body: JSON.stringify({ content: newComment }),
      }).then(r => r.json());
      setComments(prev => [comment, ...prev]);
      setNewComment('');
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <article className="post-card card">
      <div className="post-header">
        <Link href={`/profile/${post.author.username}`} className="post-author">
          <div className="avatar">
            {post.author.avatarUrl ? (
              <img src={post.author.avatarUrl} alt={post.author.displayName} />
            ) : (
              post.author.displayName?.charAt(0).toUpperCase()
            )}
          </div>
          <div>
            <span className="author-name">{post.author.displayName}</span>
            <span className="author-username">@{post.author.username} · {formatTime(post.createdAt)}</span>
          </div>
        </Link>
        {onDelete && (
          <div className="menu-wrapper">
            <button className="icon-btn" onClick={() => setShowMenu(!showMenu)}>
              <MoreHorizontal size={18} />
            </button>
            {showMenu && (
              <div className="dropdown-menu">
                <button onClick={() => { onDelete(post.id); setShowMenu(false); }}>
                  <Trash2 size={16} /> Delete
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="post-content">
        <p>{post.content}</p>
        {post.mediaUrl && (
          <div className="post-media">
            {post.mediaType === 'video' ? (
              <video src={post.mediaUrl} controls />
            ) : (
              <img src={post.mediaUrl} alt="Post media" />
            )}
          </div>
        )}
      </div>

      <div className="post-reactions">
        {post.reactions.length > 0 && (
          <div className="reaction-summary">
            {post.reactions.slice(0, 3).map((r: { type: string; count: number }) => {
              const emoji = REACTIONS.find(e => e.type === r.type)?.emoji;
              return <span key={r.type}>{emoji} {r.count}</span>;
            })}
          </div>
        )}
      </div>

      <div className="post-actions">
        <div className="reaction-picker">
          <button className={`action-btn ${post.userReaction ? 'active' : ''}`}>
            <Heart size={18} />
          </button>
          {showComments && (
            <div className="reaction-dropdown">
              {REACTIONS.map(r => (
                <button key={r.type} onClick={() => onReact(post.id, r.type)}>
                  {r.emoji}
                </button>
              ))}
            </div>
          )}
        </div>
        <button className="action-btn" onClick={loadComments}>
          <MessageCircle size={18} />
          {post.commentsCount > 0 && <span>{post.commentsCount}</span>}
        </button>
      </div>

      {showComments && (
        <div className="comments-section">
          <form onSubmit={submitComment} className="comment-form">
            <input
              className="input"
              value={newComment}
              onChange={e => setNewComment(e.target.value)}
              placeholder="Write a comment..."
            />
            <button type="submit" className="btn btn-primary btn-sm">Send</button>
          </form>
          {loadingComments ? (
            <p className="comments-loading">Loading comments...</p>
          ) : (
            <div className="comments-list">
              {comments.map(c => (
                <div key={c.id} className="comment">
                  <div className="avatar avatar-sm">
                    {c.author.avatarUrl ? <img src={c.author.avatarUrl} alt="" /> : c.author.displayName?.charAt(0)}
                  </div>
                  <div className="comment-body">
                    <span className="comment-author">{c.author.displayName}</span>
                    <p className="comment-text">{c.content}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <style jsx>{`
        .post-card { padding: 0; overflow: hidden; }
        .post-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px;
        }
        .post-author {
          display: flex;
          align-items: center;
          gap: 12px;
          text-decoration: none;
          color: inherit;
        }
        .author-name { font-weight: 600; display: block; }
        .author-username { font-size: 13px; color: var(--text-muted); }
        .menu-wrapper { position: relative; }
        .icon-btn {
          background: none; border: none; padding: 8px; border-radius: var(--radius-md);
          color: var(--text-muted); cursor: pointer;
        }
        .icon-btn:hover { background: var(--background); }
        .dropdown-menu {
          position: absolute; right: 0; top: 100%; background: var(--surface);
          border: 1px solid var(--border); border-radius: var(--radius-md);
          box-shadow: var(--shadow-lg); z-index: 10; min-width: 150px;
        }
        .dropdown-menu button {
          display: flex; align-items: center; gap: 8px; width: 100%;
          padding: 12px 16px; background: none; border: none; font-size: 14px;
          cursor: pointer; color: var(--error);
        }
        .dropdown-menu button:hover { background: var(--background); }
        .post-content { padding: 0 16px 16px; }
        .post-content p { white-space: pre-wrap; }
        .post-media { margin-top: 12px; border-radius: var(--radius-md); overflow: hidden; }
        .post-media img, .post-media video { width: 100%; display: block; }
        .post-reactions { padding: 0 16px 8px; font-size: 13px; color: var(--text-muted); }
        .reaction-summary { display: flex; gap: 12px; }
        .post-actions {
          display: flex; gap: 4px; padding: 8px 16px;
          border-top: 1px solid var(--border);
        }
        .reaction-picker { position: relative; }
        .reaction-dropdown {
          position: absolute; bottom: 100%; left: 0; background: var(--surface);
          border: 1px solid var(--border); border-radius: var(--radius-lg);
          padding: 6px 8px; display: flex; gap: 2px; box-shadow: var(--shadow-lg);
        }
        .reaction-dropdown button {
          background: none; border: none; font-size: 20px; padding: 4px 6px;
          cursor: pointer; border-radius: var(--radius-sm);
        }
        .reaction-dropdown button:hover { background: var(--background); }
        .action-btn {
          display: flex; align-items: center; gap: 6px; background: none; border: none;
          padding: 8px 12px; border-radius: var(--radius-md); color: var(--text-muted);
          cursor: pointer; font-size: 14px;
        }
        .action-btn:hover { background: var(--background); }
        .action-btn.active { color: var(--primary); }
        .comments-section { padding: 12px 16px; border-top: 1px solid var(--border); background: var(--background); }
        .comment-form { display: flex; gap: 8px; margin-bottom: 16px; }
        .comment-form .input { flex: 1; }
        .comment-form .btn-sm { padding: 8px 16px; }
        .comments-loading { text-align: center; color: var(--text-muted); padding: 16px; }
        .comments-list { display: flex; flex-direction: column; gap: 12px; }
        .comment { display: flex; gap: 10px; }
        .comment-body { flex: 1; }
        .comment-author { font-weight: 600; font-size: 13px; margin-right: 6px; }
        .comment-text { font-size: 14px; margin-top: 2px; }
      `}</style>
    </article>
  );
}