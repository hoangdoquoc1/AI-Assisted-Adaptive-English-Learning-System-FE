import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, AlertCircle, Loader, ArrowRight } from 'lucide-react';
import apiClient from '../../api/apiClient';
import type { ApiResponse, LoginResponseData } from '../../types';

const Login: React.FC = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Trạng thái xác thực (Validation States)
  const [errors, setErrors] = useState<{ username?: string; password?: string }>({});

  const validate = () => {
    const tempErrors: { username?: string; password?: string } = {};
    if (!username.trim()) {
      tempErrors.username = 'Tên đăng nhập không được để trống';
    }
    if (!password) {
      tempErrors.password = 'Mật khẩu không được để trống';
    } else if (password.length < 6) {
      tempErrors.password = 'Mật khẩu phải chứa ít nhất 6 ký tự';
    }
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!validate()) return;

    setIsLoading(true);
    try {
      const response = await apiClient.post<ApiResponse<LoginResponseData>>('/auth/login', {
        username,
        password,
      });

      const { success, data, message, errors: apiErrors } = response.data;

      if (success && data) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user_level', data.level || '');
        localStorage.setItem('user', JSON.stringify({
          username: data.username,
          role: data.role,
          userId: data.userId,
          level: data.level,
        }));

        // Điều hướng theo vai trò (Role-based redirect)
        if (data.role === 'Admin') {
          navigate('/admin');
        } else {
          navigate('/dashboard');
        }
      } else {
        setErrorMsg(apiErrors?.[0] || message || 'Tên đăng nhập hoặc mật khẩu không chính xác');
      }
    } catch (err: any) {
      console.error('Lỗi đăng nhập:', err);
      const serverMessage = err.response?.data?.message || err.response?.data?.errors?.[0];
      setErrorMsg(serverMessage || 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra lại kết nối hoặc Backend API.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 sm:p-6 md:p-8 lg:p-12 bg-slate-50 text-slate-900 font-sans antialiased">
      {/* Floating container */}
      <div className="max-w-5xl w-full grid grid-cols-1 md:grid-cols-12 bg-white rounded-3xl shadow-xl shadow-slate-200/50 overflow-hidden border border-slate-100">
        
        {/* Left Presentation Panel */}
        <div className="hidden md:flex md:col-span-5 bg-gradient-to-br from-teal-600 via-emerald-700 to-slate-900 flex-col justify-between p-10 text-white relative overflow-hidden">
          {/* Floating glassmorphic abstract ambient lights */}
          <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-white/10 blur-2xl rounded-full pointer-events-none"></div>
          <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-72 h-72 bg-white/5 blur-2xl rounded-full pointer-events-none"></div>
          
          {/* Clean Logo */}
          <div className="flex items-center gap-3 relative z-10">
            <div className="h-10 w-10 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center font-bold text-white shadow-lg text-lg">
              AE
            </div>
            <span className="font-semibold text-lg tracking-wider bg-gradient-to-r from-white to-slate-200 bg-clip-text text-transparent">
              Adaptive English
            </span>
          </div>

          {/* Smooth copywriting */}
          <div className="my-auto space-y-5 relative z-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-white/10 text-white border border-white/10 backdrop-blur-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-300 animate-pulse"></span>
              Personalized English Learning
            </span>
            <h1 className="text-3xl xl:text-4xl font-extrabold tracking-tight text-white leading-tight">
              Nâng tầm khả năng <br />
              tiếng Anh của bạn
            </h1>
            <p className="text-emerald-100/85 text-sm leading-relaxed">
              Học tập chủ động, bứt phá giới hạn và làm chủ ngôn ngữ theo cách của riêng bạn.
            </p>
          </div>

          {/* Footer info */}
          <div className="flex justify-between items-center text-xs text-emerald-100/50 relative z-10">
            <p>© 2026 Adaptive Learning.</p>
            <div className="flex gap-3">
              <a href="#" className="hover:text-white transition-colors duration-200">Điều khoản</a>
              <a href="#" className="hover:text-white transition-colors duration-200">Bảo mật</a>
            </div>
          </div>
        </div>

        {/* Right Login Form Panel */}
        <div className="col-span-12 md:col-span-7 bg-white p-8 sm:p-12 flex flex-col justify-center relative">
          <div className="w-full max-w-md mx-auto space-y-8">
            {/* Mobile-only Logo Header */}
            <div className="md:hidden flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-teal-650 flex items-center justify-center font-bold text-white shadow-md text-lg">
                AE
              </div>
              <span className="font-semibold text-lg text-slate-900 tracking-wider">
                Adaptive English
              </span>
            </div>

            <div className="space-y-2">
              <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
                Chào Mừng Trở Lại
              </h2>
              <p className="text-sm text-slate-500">
                Đăng nhập để tiếp tục hành trình của bạn.
              </p>
            </div>

            <div className="mt-8">
              <form className="space-y-5" onSubmit={handleLogin}>
                {errorMsg && (
                  <div className="p-4 rounded-xl bg-red-50 border border-red-100 flex items-start gap-3">
                    <AlertCircle className="text-red-500 h-5 w-5 mt-0.5 shrink-0" />
                    <span className="text-xs text-red-800 leading-relaxed font-medium">
                      {errorMsg}
                    </span>
                  </div>
                )}

                {/* Username Input */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="username"
                    className="block text-xs font-semibold text-slate-700 tracking-wide"
                  >
                    Tên đăng nhập
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Mail className="h-4.5 w-4.5" />
                    </div>
                    <input
                      id="username"
                      name="username"
                      type="text"
                      autoComplete="username"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className={`w-full bg-white border border-slate-200 rounded-xl pl-11 pr-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all duration-200 text-sm active:scale-[0.99] ${
                        errors.username ? 'border-red-400' : ''
                      }`}
                      placeholder="Nhập tên đăng nhập..."
                    />
                  </div>
                  {errors.username && (
                    <p className="mt-1 text-xs text-red-500 font-medium">
                      {errors.username}
                    </p>
                  )}
                </div>

                {/* Password Input */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="password"
                      className="block text-xs font-semibold text-slate-700 tracking-wide"
                    >
                      Mật khẩu
                    </label>
                    <a
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        alert('Tính năng quên mật khẩu đang được phát triển.');
                      }}
                      className="text-xs font-semibold text-teal-600 hover:text-teal-700 transition-colors duration-200"
                    >
                      Quên mật khẩu?
                    </a>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock className="h-4.5 w-4.5" />
                    </div>
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`w-full bg-white border border-slate-200 rounded-xl pl-11 pr-10 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all duration-200 text-sm active:scale-[0.99] ${
                        errors.password ? 'border-red-400' : ''
                      }`}
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-650 active:scale-[0.99] transition-all duration-200"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4.5 w-4.5" />
                      ) : (
                        <Eye className="h-4.5 w-4.5" />
                      )}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="mt-1 text-xs text-red-500 font-medium">
                      {errors.password}
                    </p>
                  )}
                </div>

                {/* Remember Me */}
                <div className="flex items-center">
                  <input
                    id="remember-me"
                    name="remember-me"
                    type="checkbox"
                    className="h-4 w-4 text-teal-650 focus:ring-teal-500/20 border-slate-250 rounded cursor-pointer transition-all duration-200 active:scale-[0.99]"
                  />
                  <label
                    htmlFor="remember-me"
                    className="ml-2 text-xs text-slate-500 hover:text-slate-700 cursor-pointer select-none transition-colors duration-200"
                  >
                    Ghi nhớ đăng nhập
                  </label>
                </div>

                {/* Submit Button */}
                <div>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3.5 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm shadow-md shadow-teal-600/10 active:scale-[0.98] transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isLoading ? (
                      <>
                        <Loader className="animate-spin h-4 w-4" />
                        Đang đăng nhập...
                      </>
                    ) : (
                      <>
                        Đăng Nhập
                        <ArrowRight className="h-4.5 w-4.5" />
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* Social Divider */}
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-100"></div>
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white px-3 text-slate-400 font-medium tracking-wider">
                    Hoặc tiếp tục với
                  </span>
                </div>
              </div>

              {/* Social Logins */}
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => alert('Đăng nhập bằng Google đang được tích hợp.')}
                  className="flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors duration-200 shadow-sm active:scale-[0.99]"
                >
                  <svg className="h-4.5 w-4.5" viewBox="0 0 24 24" fill="currentColor">
                    <path
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      fill="#4285F4"
                    />
                    <path
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      fill="#34A853"
                    />
                    <path
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                      fill="#FBBC05"
                    />
                    <path
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      fill="#EA4335"
                    />
                  </svg>
                  Google
                </button>
                <button
                  type="button"
                  onClick={() => alert('Đăng nhập bằng Apple đang được tích hợp.')}
                  className="flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors duration-200 shadow-sm active:scale-[0.99]"
                >
                  <svg
                    className="h-4.5 w-4.5 text-slate-900"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 4.17c.66-.81 1.11-1.93.99-3.06-.96.04-2.13.64-2.82 1.45-.6.69-1.12 1.83-.98 2.94.1.08.2.11.3.11.88 0 1.99-.57 2.51-1.44z" />
                  </svg>
                  Apple
                </button>
              </div>

              <div className="mt-8 text-center text-sm text-slate-500">
                Chưa có tài khoản?{' '}
                <Link
                  to="/register"
                  className="font-semibold text-teal-600 hover:text-teal-700 transition-colors duration-200"
                >
                  Đăng ký ngay
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
