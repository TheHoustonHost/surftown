'use client';

import { useState, useEffect } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { api } from '@/lib/api';
import { Settings, Edit2, UserPlus, LogOut } from 'lucide-react';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';

interface ProfileUser {
  id: string;
  username: string;
  displayName: string;
  email: string;
  avatarUrl: string | null;
  bio: string | null;
  status: string;
  createdAt: string;
  postsCount: number;
  buddiesCount: number;
}

function ProfileContent() {
  const { user: currentUser, token, logout } = useAuthStore();
  const [profile, setProfile] = useState<ProfileUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!token) return;
    api.get<ProfileUser>('/users/me')
      .then(p => { setProfile(p); setDisplayName(p.displayName); setBio(p.bio || ''); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [token]);

  const handleSave = async () => {
    if (!displayName.trim()) return;
    setSaving(true);
    try {
      const updated = await api.patch<ProfileUser>('/users/me', { displayName, bio });
      setProfile(prev => prev ? { ...prev, displayName: updated.displayName, bio: updated.bio } : prev);
      setEditing(false);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => logout();

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  if (loading) {
    return (
      <div className="profile-page">
        <div className="loading-state">
          <LoadingSkeleton variant="circle" width="100px" height="100px" />
          <LoadingSkeleton variant="text" width="200px" height="32px" />
          <LoadingSkeleton variant="text" width="300px" height="60px" />
        </div>
        <style jsx>{`.loading-state { padding: 40px 20px; display: flex; flex-direction: column; align-items: center; gap: 16px; }`}</style>
      </div>
    );
  }

  if (!profile) return null;

  return (
    <div className="profile-page">
      <div className="profile-header">
        <div className="profile-cover">
          <div className="profile-avatar-wrapper">
            <div className="profile-avatar">
              {profile.avatarUrl ? (
                <img src={profile.avatarUrl} alt={profile.displayName} />
              ) : (
                profile.displayName.charAt(0).toUpperCase()
              )}
            </div>
          </div>
        </div>

        <div className="profile-info">
          <div className="profile-actions">
            <button className="btn btn-outline" onClick={() => { setDisplayName(profile.displayName); setBio(profile.bio || ''); setEditing(true); }}>
              <Edit2 size={16} /> Edit Profile
            </button>
            <button className="btn btn-ghost" onClick={handleLogout}>
              <LogOut size={16} />
            </button>
          </div>

          <h1 className="profile-name">{profile.displayName}</h1>
          <p className="profile-username">@{profile.username}</p>
          {profile.bio && <p className="profile-bio">{profile.bio}</p>}

          <div className="profile-meta">
            <span>🎂 Joined {formatDate(profile.createdAt)}</span>
          </div>

          <div className="profile-stats">
            <div className="stat">
              <span className="stat-value">{profile.postsCount || 0}</span>
              <span className="stat-label">Posts</span>
            </div>
            <div className="stat">
              <span className="stat-value">{profile.buddiesCount || 0}</span>
              <span className="stat-label">Buddies</span>
            </div>
          </div>
        </div>
      </div>

      {editing && (
        <div className="edit-modal-overlay" onClick={() => setEditing(false)}>
          <div className="edit-modal" onClick={e => e.stopPropagation()}>
            <h3>Edit Profile</h3>
            <div className="form-group">
              <label>Display Name</label>
              <input className="input" value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="Your display name" />
            </div>
            <div className="form-group">
              <label>Bio</label>
              <textarea className="input" value={bio} onChange={e => setBio(e.target.value)} placeholder="Tell us about yourself" rows={3} />
            </div>
            <div className="edit-actions">
              <button className="btn btn-ghost" onClick={() => setEditing(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving || !displayName.trim()}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .profile-page { padding-bottom: 20px; }
        .profile-header { position: relative; }
        .profile-cover {
          height: 160px;
          background: linear-gradient(135deg, var(--primary), var(--primary-light), var(--secondary));
          border-radius: 0 0 24px 24px;
        }
        .profile-avatar-wrapper {
          position: absolute;
          bottom: -50px;
          left: 24px;
        }
        .profile-avatar {
          width: 100px;
          height: 100px;
          border-radius: 50%;
          background: var(--primary);
          color: white;
          font-size: 40px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 4px solid var(--surface);
          overflow: hidden;
        }
        .profile-avatar img { width: 100%; height: 100%; object-fit: cover; }
        .profile-info { padding: 60px 24px 20px; }
        .profile-actions {
          display: flex;
          gap: 8px;
          justify-content: flex-end;
          margin-bottom: 12px;
        }
        .profile-name { font-size: 24px; font-weight: 700; margin-bottom: 4px; }
        .profile-username { color: var(--text-muted); margin-bottom: 12px; }
        .profile-bio {
          font-size: 15px;
          line-height: 1.5;
          margin-bottom: 12px;
          color: var(--text-primary);
        }
        .profile-meta { font-size: 13px; color: var(--text-muted); margin-bottom: 20px; }
        .profile-stats { display: flex; gap: 32px; }
        .stat { text-align: center; }
        .stat-value { display: block; font-size: 22px; font-weight: 700; }
        .stat-label { font-size: 13px; color: var(--text-muted); }
        .edit-modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0,0,0,0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 200;
          padding: 20px;
        }
        .edit-modal {
          background: var(--surface);
          border-radius: var(--radius-lg);
          padding: 24px;
          width: 100%;
          max-width: 400px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .edit-modal h3 { font-size: 20px; margin-bottom: 4px; }
        .form-group { display: flex; flex-direction: column; gap: 6px; }
        .form-group label { font-size: 13px; font-weight: 600; color: var(--text-muted); }
        .edit-actions { display: flex; gap: 8px; justify-content: flex-end; margin-top: 8px; }
      `}</style>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <ErrorBoundary>
      <ProfileContent />
    </ErrorBoundary>
  );
}
