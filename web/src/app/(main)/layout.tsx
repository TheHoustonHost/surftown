'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/stores/authStore';
import { Home, Users, MessageCircle, Bell, User } from 'lucide-react';

const navItems = [
  { href: '/feed', icon: Home, label: 'Home' },
  { href: '/buddies', icon: Users, label: 'Buddies' },
  { href: '/messages', icon: MessageCircle, label: 'Messages' },
  { href: '/notifications', icon: Bell, label: 'Alerts' },
  { href: '/profile', icon: User, label: 'Profile' },
];

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, token, fetchMe } = useAuthStore();

  useEffect(() => {
    if (!token) {
      router.replace('/login');
      return;
    }
    if (!user) fetchMe();
  }, [token, user, router, fetchMe]);


  // Poll for unread notifications to update badge
  useEffect(() => {
    if (!token) return;
    const checkNotifications = async () => {
      try {
        const data = await fetch('/api/notifications', {
          headers: { Authorization: `Bearer ${token}` },
        }).then(r => r.json());
        const unread = Array.isArray(data) ? data.filter((n: any) => !n.read).length : 0;
        const badge = document.getElementById('notif-badge');
        if (badge) badge.classList.toggle('visible', unread > 0);
      } catch { /* ignore */ }
    };
    checkNotifications();
    const interval = setInterval(checkNotifications, 30000);
    return () => clearInterval(interval);
  }, [token]);

  if (!token || !user) return null;

  const pathname = typeof window !== 'undefined' ? window.location.pathname : '';

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="top-bar-content">
          <Link href="/feed" className="brand">
            <span className="brand-icon">🌊</span>
            <span className="brand-text">SurfTown</span>
          </Link>
          <div className="top-bar-right">
            <span className="user-greeting">Hi, {user.displayName.split(' ')[0]}</span>
          </div>
        </div>
      </header>

      <main className="main-content">
        {children}
      </main>

      <nav className="bottom-nav">
        {navItems.map(({ href, icon: Icon, label }) => (
          <Link key={href} href={href} className={`nav-item ${pathname.startsWith(href) ? 'active' : ''}`}>
            <div className="nav-icon-wrapper">
              <Icon size={22} />
              {label === 'Alerts' && <span className="badge" id="notif-badge" />}
            </div>
            <span>{label}</span>
          </Link>
        ))}
      </nav>

      <style jsx>{`
        .app-shell {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          max-width: 100vw;
          overflow-x: hidden;
        }
        .top-bar {
          position: sticky;
          top: 0;
          z-index: 100;
          background: var(--surface);
          border-bottom: 1px solid var(--border);
          height: 56px;
        }
        .top-bar-content {
          max-width: 680px;
          margin: 0 auto;
          padding: 0 16px;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .brand {
          display: flex;
          align-items: center;
          gap: 8px;
          text-decoration: none;
        }
        .brand-icon {
          font-size: 28px;
        }
        .brand-text {
          font-family: 'Poppins', sans-serif;
          font-size: 22px;
          font-weight: 700;
          color: var(--primary);
        }
        .top-bar-right {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .user-greeting {
          font-size: 14px;
          color: var(--text-muted);
          font-weight: 500;
        }
        .main-content {
          flex: 1;
          padding-bottom: 72px;
        }
        .bottom-nav {
          position: fixed;
          bottom: 0;
          left: 0;
          right: 0;
          background: var(--surface);
          border-top: 1px solid var(--border);
          display: flex;
          justify-content: space-around;
          padding: 8px 0;
          padding-bottom: max(8px, env(safe-area-inset-bottom));
          z-index: 100;
        }
        .nav-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 3px;
          padding: 6px 12px;
          color: var(--text-muted);
          text-decoration: none;
          font-size: 11px;
          font-weight: 500;
          transition: color var(--transition);
          border-radius: var(--radius-md);
          position: relative;
        }
        .nav-icon-wrapper {
          position: relative;
        }
        .badge {
          position: absolute;
          top: -4px;
          right: -6px;
          width: 8px;
          height: 8px;
          background: var(--error);
          border-radius: 50%;
          border: 2px solid var(--surface);
          display: none;
        }
        .badge.visible {
          display: block;
        }
        .nav-item:hover {
          color: var(--text-primary);
          text-decoration: none;
        }
        .nav-item.active {
          color: var(--primary);
        }
        @media (min-width: 768px) {
          .top-bar-content {
            max-width: 680px;
          }
        }
      `}</style>
    </div>
  );
}