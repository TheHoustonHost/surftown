'use client';

import { useState, useEffect } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { api } from '@/lib/api';
import { UserPlus, Search, UserCheck } from 'lucide-react';

interface Buddy {
  id: string;
  status: string;
  lastSeen: string;
  user: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string | null;
    status: string;
  };
}

interface SearchResult {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

export default function BuddiesPage() {
  const { user, token } = useAuthStore();
  const [buddies, setBuddies] = useState<Buddy[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);

  const fetchBuddies = async () => {
    try {
      const data = await api.get<Buddy[]>('/buddies');
      setBuddies(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchBuddies();
  }, [token]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!search.trim()) return;
    setSearching(true);
    try {
      const data = await api.get<SearchResult[]>(`/users/search?q=${encodeURIComponent(search)}`);
      setSearchResults(data.filter(u => u.id !== user?.id));
    } catch (err) {
      console.error(err);
    } finally {
      setSearching(false);
    }
  };

  const handleAddBuddy = async (userId: string) => {
    setAddingId(userId);
    try {
      await api.post('/buddies/request', { buddyId: userId });
      await fetchBuddies();
      setSearchResults(prev => prev.filter(u => u.id !== userId));
    } catch (err) {
      console.error(err);
    } finally {
      setAddingId(null);
    }
  };

  const formatLastSeen = (date: string) => {
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Online';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return d.toLocaleDateString();
  };

  const onlineBuddies = buddies.filter(b => b.user.status === 'online');
  const offlineBuddies = buddies.filter(b => b.user.status !== 'online');

  return (
    <div className="buddies-page">
      <div className="page-header">
        <h1>👥 Buddies</h1>
        <p>Your friends on SurfTown</p>
      </div>

      <form className="search-form" onSubmit={handleSearch}>
        <div className="search-input-wrapper">
          <Search size={18} className="search-icon" />
          <input
            className="input search-input"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search for people..."
          />
        </div>
        <button type="submit" className="btn btn-primary" disabled={searching || !search.trim()}>
          {searching ? 'Searching...' : 'Search'}
        </button>
      </form>

      {searchResults.length > 0 && (
        <div className="search-results">
          <h3>Search Results</h3>
          {searchResults.map(result => (
            <div key={result.id} className="search-result-item">
              <div className="avatar">
                {result.avatarUrl ? (
                  <img src={result.avatarUrl} alt={result.displayName} />
                ) : (
                  result.displayName.charAt(0).toUpperCase()
                )}
              </div>
              <div className="result-info">
                <span className="result-name">{result.displayName}</span>
                <span className="result-username">@{result.username}</span>
              </div>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => handleAddBuddy(result.id)}
                disabled={addingId === result.id}
              >
                <UserPlus size={16} /> {addingId === result.id ? 'Adding...' : 'Add'}
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="buddies-section">
        <h3>Online — {onlineBuddies.length}</h3>
        {loading ? (
          <div className="loading">Loading buddies...</div>
        ) : onlineBuddies.length === 0 && offlineBuddies.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">👥</span>
            <h4>No buddies yet</h4>
            <p>Search for people above to add them!</p>
          </div>
        ) : (
          onlineBuddies.map(buddy => (
            <div key={buddy.id} className="buddy-item">
              <div className="avatar-wrapper">
                <div className="avatar">
                  {buddy.user.avatarUrl ? (
                    <img src={buddy.user.avatarUrl} alt={buddy.user.displayName} />
                  ) : (
                    buddy.user.displayName.charAt(0).toUpperCase()
                  )}
                </div>
                <div className="online-indicator" />
              </div>
              <div className="buddy-info">
                <span className="buddy-name">{buddy.user.displayName}</span>
                <span className="buddy-username">@{buddy.user.username}</span>
              </div>
            </div>
          ))
        )}
      </div>

      {offlineBuddies.length > 0 && (
        <div className="buddies-section">
          <h3>Offline — {offlineBuddies.length}</h3>
          {offlineBuddies.map(buddy => (
            <div key={buddy.id} className="buddy-item">
              <div className="avatar-wrapper">
                <div className="avatar offline">
                  {buddy.user.avatarUrl ? (
                    <img src={buddy.user.avatarUrl} alt={buddy.user.displayName} />
                  ) : (
                    buddy.user.displayName.charAt(0).toUpperCase()
                  )}
                </div>
              </div>
              <div className="buddy-info">
                <span className="buddy-name">{buddy.user.displayName}</span>
                <span className="buddy-username">Last seen {formatLastSeen(buddy.lastSeen)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <style jsx>{`
        .buddies-page {
          max-width: 680px;
          margin: 0 auto;
          padding: 0 16px;
        }
        .page-header {
          padding: 24px 0 16px;
        }
        .page-header h1 {
          font-size: 28px;
          margin-bottom: 4px;
        }
        .page-header p {
          color: var(--text-muted);
        }
        .search-form {
          display: flex;
          gap: 8px;
          margin-bottom: 20px;
        }
        .search-input-wrapper {
          flex: 1;
          position: relative;
        }
        .search-icon {
          position: absolute;
          left: 14px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--text-muted);
        }
        .search-input {
          padding-left: 42px;
        }
        .search-results {
          background: var(--surface);
          border-radius: var(--radius-lg);
          padding: 16px;
          margin-bottom: 24px;
        }
        .search-results h3 {
          font-size: 14px;
          color: var(--text-muted);
          margin-bottom: 12px;
        }
        .search-result-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 0;
          border-bottom: 1px solid var(--border);
        }
        .search-result-item:last-child {
          border-bottom: none;
        }
        .result-info {
          flex: 1;
        }
        .result-name {
          font-weight: 600;
          display: block;
        }
        .result-username {
          font-size: 13px;
          color: var(--text-muted);
        }
        .buddies-section {
          margin-bottom: 24px;
        }
        .buddies-section h3 {
          font-size: 13px;
          color: var(--text-muted);
          margin-bottom: 12px;
        }
        .buddy-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px;
          background: var(--surface);
          border-radius: var(--radius-md);
          margin-bottom: 8px;
        }
        .avatar-wrapper {
          position: relative;
        }
        .avatar-wrapper .online-indicator {
          position: absolute;
          bottom: 0;
          right: 0;
          width: 12px;
          height: 12px;
          background: var(--success);
          border-radius: 50%;
          border: 2px solid var(--surface);
        }
        .avatar.offline {
          opacity: 0.6;
        }
        .buddy-info {
          flex: 1;
        }
        .buddy-name {
          font-weight: 600;
          display: block;
        }
        .buddy-username {
          font-size: 13px;
          color: var(--text-muted);
        }
        .empty-state {
          text-align: center;
          padding: 40px 20px;
          background: var(--surface);
          border-radius: var(--radius-lg);
        }
        .empty-icon {
          font-size: 48px;
          display: block;
          margin-bottom: 12px;
        }
        .empty-state h4 {
          margin-bottom: 8px;
        }
        .empty-state p {
          color: var(--text-muted);
        }
        .loading {
          text-align: center;
          padding: 40px;
          color: var(--text-muted);
        }
      `}</style>
    </div>
  );
}
