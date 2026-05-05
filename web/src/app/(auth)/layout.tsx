'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, token } = useAuthStore();

  useEffect(() => {
    if (user && token) {
      router.replace('/feed');
    }
  }, [user, token, router]);

  if (user && token) return null;

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div className="auth-logo">
          <span className="logo-icon">🌊</span>
          <span className="logo-text">SurfTown</span>
        </div>
        <p className="auth-tagline">The Great Internet Place</p>
        <div className="auth-features">
          <div className="auth-feature">
            <span className="feature-icon">👥</span>
            <span>Buddy lists & presence</span>
          </div>
          <div className="auth-feature">
            <span className="feature-icon">📰</span>
            <span>Unified social feed</span>
          </div>
          <div className="auth-feature">
            <span className="feature-icon">💬</span>
            <span>Stories & messaging</span>
          </div>
          <div className="auth-feature">
            <span className="feature-icon">⚡</span>
            <span>Real-time notifications</span>
          </div>
        </div>
      </div>
      <div className="auth-form-area">
        {children}
      </div>

      <style jsx>{`
        .auth-page {
          min-height: 100vh;
          display: flex;
          background: linear-gradient(135deg, #1E88E5 0%, #1565C0 50%, #0D47A1 100%);
        }
        .auth-hero {
          flex: 1;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          padding: 60px 40px;
          color: white;
          text-align: center;
        }
        .auth-logo {
          display: flex;
          align-items: center;
          gap: 16px;
          margin-bottom: 16px;
        }
        .logo-icon {
          font-size: 64px;
          animation: wave 2s ease-in-out infinite;
        }
        @keyframes wave {
          0%, 100% { transform: rotate(-5deg); }
          50% { transform: rotate(5deg); }
        }
        .logo-text {
          font-family: 'Poppins', sans-serif;
          font-size: 56px;
          font-weight: 700;
          letter-spacing: -1px;
        }
        .auth-tagline {
          font-size: 22px;
          opacity: 0.9;
          margin-bottom: 48px;
        }
        .auth-features {
          display: grid;
          gap: 20px;
          text-align: left;
          max-width: 300px;
        }
        .auth-feature {
          display: flex;
          align-items: center;
          gap: 16px;
          font-size: 17px;
        }
        .feature-icon {
          font-size: 24px;
          width: 40px;
          text-align: center;
        }
        .auth-form-area {
          width: 100%;
          max-width: 440px;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 40px 20px;
          background: var(--background);
        }
        @media (max-width: 768px) {
          .auth-hero {
            display: none;
          }
          .auth-form-area {
            max-width: 100%;
          }
        }
      `}</style>
    </div>
  );
}