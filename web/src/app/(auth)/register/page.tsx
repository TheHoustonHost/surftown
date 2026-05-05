'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/stores/authStore';

export default function RegisterPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [form, setForm] = useState({ email: '', username: '', displayName: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed');

      setAuth(data.user, data.token);
      router.push('/feed');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const update = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [field]: e.target.value }));

  return (
    <div className="register-container">
      <div className="register-header">
        <h1>Join SurfTown</h1>
        <p>Create your account — it's free</p>
      </div>

      <form onSubmit={handleSubmit} className="register-form">
        {error && <div className="error-message">{error}</div>}

        <div className="form-group">
          <label htmlFor="displayName">Display Name</label>
          <input id="displayName" type="text" className="input" value={form.displayName} onChange={update('displayName')} placeholder="What should we call you?" required />
        </div>

        <div className="form-group">
          <label htmlFor="username">Username</label>
          <input id="username" type="text" className="input" value={form.username} onChange={update('username')} placeholder="yourhandle (letters, numbers, _)" pattern="^[a-zA-Z0-9_]+$" minLength={3} maxLength={20} required />
        </div>

        <div className="form-group">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" className="input" value={form.email} onChange={update('email')} placeholder="you@example.com" required />
        </div>

        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input id="password" type="password" className="input" value={form.password} onChange={update('password')} placeholder="At least 6 characters" minLength={6} required />
        </div>

        <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
          {loading ? 'Creating account...' : 'Create Account'}
        </button>
      </form>

      <div className="register-footer">
        <p>Already have an account? <Link href="/login">Sign in</Link></p>
      </div>

      <style jsx>{`
        .register-container { width: 100%; max-width: 380px; }
        .register-header { text-align: center; margin-bottom: 32px; }
        .register-header h1 { font-size: 28px; color: var(--text-primary); margin-bottom: 8px; }
        .register-header p { color: var(--text-muted); }
        .register-form { display: flex; flex-direction: column; gap: 20px; }
        .form-group { display: flex; flex-direction: column; gap: 6px; }
        .form-group label { font-size: 14px; font-weight: 500; color: var(--text-primary); }
        .error-message { background: #FEF2F2; border: 1px solid #FECACA; color: var(--error); padding: 12px 16px; border-radius: var(--radius-md); font-size: 14px; }
        .btn-full { width: 100%; padding: 14px; font-size: 16px; }
        .register-footer { text-align: center; margin-top: 24px; color: var(--text-muted); font-size: 14px; }
      `}</style>
    </div>
  );
}