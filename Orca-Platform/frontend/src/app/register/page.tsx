'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { OrcaApi } from '@/lib/api-client';

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [headline, setHeadline] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      setError('Mật khẩu phải có tối thiểu 8 ký tự.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Mật khẩu nhập lại không khớp.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await OrcaApi.register({
        username: username.trim(), email: email.trim(), password, fullName: fullName.trim(), headline,
      });
      window.localStorage.setItem('orca_access_token', res.accessToken);
      window.localStorage.setItem('orca_user', JSON.stringify(res.user));
      router.push('/');
    } catch (err: any) {
      setError(err.message || 'Đăng ký thất bại.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="liquid-popover rounded-3xl max-w-lg w-full p-7 sm:p-8 space-y-5">
        <div className="flex items-center gap-3">
          <Image
            width={48}
            height={48}
            src="/orca-logo.jpg"
            alt="ORCA TECHNOLOGY GROUP"
            className="h-12 w-12 rounded-2xl object-cover border border-sky-400/50 shadow-md"
          />
          <div>
            <div className="text-xs font-mono font-bold tracking-widest text-sky-400">ORCA TECHNOLOGY GROUP</div>
            <h1 className="text-base sm:text-lg font-extrabold">Đăng ký Tài khoản Thành viên Chính thức</h1>
          </div>
        </div>

        {error && (
          <div role="alert" className="rounded-2xl bg-rose-500/20 border border-rose-400/40 px-4 py-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-3.5 text-sm">
          <div>
            <label className="block text-xs font-bold mb-1">Họ và tên hiển thị</label>
            <input
              data-testid="reg-fullname"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="VD: Nguyễn Minh Quân"
              className="w-full liquid-input rounded-2xl px-4 py-2.5"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Tên đăng nhập</label>
              <input
                data-testid="reg-username"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Tên đăng nhập"
                className="w-full liquid-input rounded-2xl px-3.5 py-2.5"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Email</label>
              <input
                data-testid="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@domain.com"
                className="w-full liquid-input rounded-2xl px-3.5 py-2.5"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Chuyên môn / Vai trò</label>
            <input
              data-testid="reg-headline"
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="VD: Software Engineer · Sinh viên CNPM"
              className="w-full liquid-input rounded-2xl px-4 py-2.5"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Mật khẩu (tối thiểu 8 ký tự, mã hóa BCrypt)</label>
            <div className="relative">
              <input
                data-testid="reg-password"
                type={showPw ? 'text' : 'password'}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu"
                className="w-full liquid-input rounded-2xl pl-4 pr-16 py-2.5"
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
          <div>
            <label className="block text-xs font-bold mb-1">Nhập lại mật khẩu</label>
            <div className="relative">
              <input
                data-testid="reg-confirm-password"
                required
                type={showConfirmPw ? 'text' : 'password'}
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu xác nhận"
                className="w-full liquid-input rounded-2xl pl-4 pr-16 py-2.5"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPw((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-xl text-xs font-bold text-slate-400 hover:text-sky-300"
              >
                {showConfirmPw ? 'Ẩn' : 'Hiện'}
              </button>
            </div>
          </div>
          <button
            data-testid="reg-submit"
            type="submit"
            disabled={loading}
            className="w-full glass-btn-primary py-3.5 rounded-2xl font-bold text-sm"
          >
            {loading ? 'Đang khởi tạo tài khoản...' : 'Tạo Tài khoản Thành viên'}
          </button>
        </form>

        <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
          <Link href="/" className="hover:text-sky-300 font-semibold">
            ← Về trang chủ
          </Link>
          <span>
            Đã có tài khoản?{' '}
            <Link href="/login" className="text-sky-300 font-bold underline">
              Đăng nhập ngay
            </Link>
          </span>
        </div>
      </div>
    </main>
  );
}
