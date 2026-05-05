'use client';

import { useState } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { api } from '@/lib/api';
import { Smile, Image as ImageIcon, X } from 'lucide-react';

const REACTION_TYPES = [
  { type: 'like', emoji: '👍', label: 'Like' },
  { type: 'love', emoji: '❤️', label: 'Love' },
  { type: 'laugh', emoji: '😂', label: 'Laugh' },
  { type: 'wow', emoji: '😮', label: 'Wow' },
  { type: 'sad', emoji: '😢', label: 'Sad' },
  { type: 'angry', emoji: '😡', label: 'Angry' },
];

export function PostComposer({ onPost }: { onPost: (post: any) => void }) {
  const { user, token } = useAuthStore();
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || loading) return;
    setLoading(true);

    try {
      const post = await api.post('/posts', { content });
      onPost(post);
      setContent('');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="composer">
      <form onSubmit={handleSubmit}>
        <div className="composer-header">
          <div className="avatar" style={{ background: 'linear-gradient(135deg, var(--primary), var(--primary-light))' }}>
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.displayName} />
            ) : (
              user?.displayName?.charAt(0).toUpperCase()
            )}
          </div>
          <span className="composer-label">What's new?</span>
        </div>

        <textarea
          className="composer-input"
          value={content}
          onChange={e => setContent(e.target.value)}
          placeholder="Share your moment with SurfTown..."
          rows={3}
          maxLength={5000}
        />

        <div className="composer-footer">
          <div className="composer-actions">
            <button type="button" className="icon-btn" title="Add feeling">
              <Smile size={20} />
            </button>
            <button type="button" className="icon-btn" title="Add photo">
              <ImageIcon size={20} />
            </button>
          </div>
          <button
            type="submit"
            className="btn btn-primary btn-sm"
            disabled={!content.trim() || loading}
          >
            {loading ? 'Posting...' : 'Post'}
          </button>
        </div>
      </form>

      <style jsx>{`
        .composer {
          background: var(--surface);
          border-radius: var(--radius-lg);
          box-shadow: var(--shadow-sm);
          padding: 16px;
          margin-top: 16px;
        }
        .composer-header {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 12px;
        }
        .composer-label {
          font-weight: 600;
          color: var(--text-muted);
          font-size: 15px;
        }
        .composer-input {
          width: 100%;
          border: none;
          resize: none;
          font-size: 16px;
          line-height: 1.5;
          color: var(--text-primary);
          background: transparent;
          outline: none;
          min-height: 80px;
        }
        .composer-input::placeholder {
          color: var(--text-light);
        }
        .composer-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding-top: 12px;
          border-top: 1px solid var(--border);
        }
        .composer-actions {
          display: flex;
          gap: 4px;
        }
        .icon-btn {
          background: none;
          border: none;
          padding: 8px;
          border-radius: var(--radius-md);
          color: var(--text-muted);
          cursor: pointer;
          transition: all var(--transition);
        }
        .icon-btn:hover {
          background: var(--background);
          color: var(--primary);
        }
        .btn-sm {
          padding: 8px 20px;
          font-size: 14px;
        }
      `}</style>
    </div>
  );
}