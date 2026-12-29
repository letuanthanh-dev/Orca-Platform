'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { OrcaApi } from '@/lib/api-client';

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await OrcaApi.login({ identifier: identifier.trim(), password });
      window.localStorage.setItem('orca_access_token', res.accessToken);
      window.localStorage.setItem('orca_user', JSON.stringify(res.user));
      router.push('/');
    } catch (err: any) {
      setError(err.message || 'Đăng nhập thất bại.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="liquid-popover rounded-3xl max-w-md w-full p-7 sm:p-8 space-y-5">
        <div className="flex items-center gap-3">
          <Image
            width={48}
            height={48}
            src="/orca-logo.jpg"
            alt="ORCA TECHNOLOGY GROUP"
            className="h-12 w-12 rounded-2xl object-cover border border-sky-400/50 shadow-md"
          />
          <div>
            <div className="font-extrabold tracking-wide text-base">ORCA TECHNOLOGY GROUP</div>
            <p className="text-xs text-sky-400 font-medium">Xác thực Tài khoản Thành viên &amp; Admin</p>
          </div>
        </div>

        {error && (
          <div role="alert" className="rounded-2xl bg-rose-500/20 border border-rose-400/40 px-4 py-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          <div>
            <label className="block text-xs font-bold mb-1.5">Tên đăng nhập hoặc Email</label>
            <input
              data-testid="login-identifier"
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full liquid-input rounded-2xl px-4 py-3"
              placeholder="Tên đăng nhập hoặc Email"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5">Mật khẩu</label>
            <div className="relative">
              <input
                data-testid="login-password"
                type={showPw ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu"
                className="w-full liquid-input rounded-2xl pl-4 pr-16 py-3"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-xl text-xs font-bold text-slate-400 hover:text-sky-300"
              >
                {showPw ? 'Ẩn' : 'Hiện'}
              </button>
            </div>
          </div>
          <button
            data-testid="login-submit"
            type="submit"
            disabled={loading}
            className="w-full glass-btn-primary py-3.5 rounded-2xl font-bold text-sm"
          >
            {loading ? 'Đang xác thực JWT...' : 'Đăng nhập vào ORCA'}
          </button>
        </form>

        <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
          <Link href="/" className="hover:text-sky-300 font-semibold">
            ← Về trang chủ
          </Link>
          <span>
            Chưa có tài khoản?{' '}
            <Link href="/register" className="text-sky-300 font-bold underline">
              Đăng ký mới
            </Link>
          </span>
        </div>
      </div>
    </main>
  );
}
