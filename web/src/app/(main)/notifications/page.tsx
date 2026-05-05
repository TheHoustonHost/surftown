'use client';

import { useState, useEffect } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { api } from '@/lib/api';
import { Heart, MessageCircle, UserPlus, Bell, Trash2 } from 'lucide-react';

interface Notification {
  id: string;
  type: string;
  read: boolean;
  createdAt: string;
  data: {
    actorUsername?: string;
    actorDisplayName?: string;
    actorAvatarUrl?: string;
    postId?: string;
    postContent?: string;
    commentContent?: string;
  };
}

const typeConfig = {
  like: { icon: Heart, label: 'liked', color: '#EF5350' },
  comment: { icon: MessageCircle, label: 'commented on', color: '#1E88E5' },
  follow: { icon: UserPlus, label: 'started following you', color: '#4CAF50' },
  mention: { icon: Bell, label: 'mentioned you in', color: '#FFB300' },
};

export default function NotificationsPage() {
  const { token } = useAuthStore();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    api.get<Notification[]>('/notifications')
      .then(data => setNotifications(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [token]);

  const handleMarkAllRead = async () => {
    try {
      await api.post('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/notifications/${id}`);
      setNotifications(prev => prev.filter(n => n.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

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

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="notifications-page">
      <div className="page-header">
        <div>
          <h1>🔔 Notifications</h1>
          <p>{unreadCount > 0 ? `${unreadCount} unread` : 'All caught up!'}</p>
        </div>
        {unreadCount > 0 && (
          <button className="btn btn-ghost btn-sm" onClick={handleMarkAllRead}>
            Mark all read
          </button>
        )}
      </div>

      {loading ? (
        <div className="loading">Loading notifications...</div>
      ) : notifications.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">🔔</span>
          <h4>No notifications yet</h4>
          <p>When someone likes your post or follows you, you'll see it here.</p>
        </div>
      ) : (
        <div className="notifications-list">
          {notifications.map(notification => {
            const config = typeConfig[notification.type as keyof typeof typeConfig] || typeConfig.like;
            const Icon = config.icon;
            return (
              <div key={notification.id} className={`notification-item ${!notification.read ? 'unread' : ''}`}>
                <div className="notification-icon" style={{ background: config.color }}>
                  <Icon size={16} />
                </div>
                <div className="notification-content">
                  <p>
                    <strong>{notification.data.actorDisplayName || notification.data.actorUsername}</strong>
                    {' '}{config.label}
                    {notification.type === 'comment' && notification.data.postContent && (
                      <span className="post-preview"> "{notification.data.postContent.slice(0, 50)}..."</span>
                    )}
                    {notification.type === 'like' && notification.data.postContent && (
                      <span className="post-preview"> your post</span>
                    )}
                  </p>
                  <span className="notification-time">{formatTime(notification.createdAt)}</span>
                </div>
                <button
                  className="btn btn-ghost btn-icon"
                  onClick={() => handleDelete(notification.id)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <style jsx>{`
        .notifications-page {
          max-width: 680px;
          margin: 0 auto;
          padding: 0 16px;
        }
        .page-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 24px 0 16px;
        }
        .page-header h1 {
          font-size: 28px;
          margin-bottom: 4px;
        }
        .page-header p {
          color: var(--text-muted);
          font-size: 14px;
        }
        .loading {
          text-align: center;
          padding: 60px 20px;
          color: var(--text-muted);
        }
        .empty-state {
          text-align: center;
          padding: 60px 20px;
          background: var(--surface);
          border-radius: var(--radius-lg);
        }
        .empty-icon {
          font-size: 64px;
          display: block;
          margin-bottom: 16px;
        }
        .empty-state h4 {
          margin-bottom: 8px;
        }
        .empty-state p {
          color: var(--text-muted);
          max-width: 300px;
          margin: 0 auto;
        }
        .notifications-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .notification-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px;
          background: var(--surface);
          border-radius: var(--radius-md);
          border-left: 3px solid transparent;
        }
        .notification-item.unread {
          border-left-color: var(--primary);
          background: linear-gradient(90deg, rgba(30, 136, 229, 0.05) 0%, var(--surface) 100%);
        }
        .notification-icon {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          flex-shrink: 0;
        }
        .notification-content {
          flex: 1;
        }
        .notification-content p {
          font-size: 14px;
          line-height: 1.4;
          margin-bottom: 4px;
        }
        .notification-content strong {
          font-weight: 600;
        }
        .post-preview {
          color: var(--text-muted);
          font-style: italic;
        }
        .notification-time {
          font-size: 12px;
          color: var(--text-muted);
        }
        .btn-icon {
          padding: 8px;
          border-radius: var(--radius-md);
        }
        .btn-sm {
          padding: 6px 12px;
          font-size: 13px;
        }
      `}</style>
    </div>
  );
}
