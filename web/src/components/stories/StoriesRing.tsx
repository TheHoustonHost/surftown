'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import { Plus } from 'lucide-react';

interface Story {
  id: string;
  author: { id: string; username: string; displayName: string; avatarUrl: string | null };
  mediaUrl: string;
  expiresAt: string;
  createdAt: string;
}

export function StoriesRing() {
  const { token } = useAuthStore();
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    api.get<Story[]>('/stories')
      .then(setStories)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [token]);

  if (loading || stories.length === 0) return null;

  return (
    <div className="stories-ring">
      <div className="story-add">
        <div className="avatar avatar-story add">
          <Plus size={24} />
        </div>
        <span>Add</span>
      </div>
      {stories.map(story => (
        <div key={story.id} className="story-item">
          <div className={`avatar avatar-story ${new Date(story.expiresAt) < new Date() ? 'expired' : ''}`}>
            {story.author.avatarUrl ? (
              <img src={story.author.avatarUrl} alt={story.author.displayName} />
            ) : (
              story.author.displayName.charAt(0).toUpperCase()
            )}
          </div>
          <span>{story.author.displayName.split(' ')[0]}</span>
        </div>
      ))}

      <style jsx>{`
        .stories-ring {
          display: flex;
          gap: 12px;
          overflow-x: auto;
          padding: 16px 0 8px;
          -webkit-overflow-scrolling: touch;
          scrollbar-width: none;
        }
        .stories-ring::-webkit-scrollbar { display: none; }
        .story-item, .story-add {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          flex-shrink: 0;
        }
        .story-item span, .story-add span {
          font-size: 12px;
          color: var(--text-muted);
          max-width: 60px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .avatar-story {
          width: 64px;
          height: 64px;
          border-radius: 50%;
          background: linear-gradient(135deg, var(--primary), var(--primary-light));
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: 700;
          font-size: 24px;
          border: 3px solid transparent;
          background-clip: padding-box;
          position: relative;
        }
        .avatar-story::after {
          content: '';
          position: absolute;
          inset: -3px;
          border-radius: 50%;
          background: linear-gradient(135deg, var(--primary), var(--secondary));
          z-index: -1;
        }
        .avatar-story img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          border-radius: 50%;
        }
        .avatar-story.expired { opacity: 0.5; }
        .add {
          background: var(--background);
          border: 2px dashed var(--border);
          color: var(--text-muted);
        }
        .add::after { display: none; }
      `}</style>
    </div>
  );
}