import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, Lock, User, AlertCircle, Loader } from 'lucide-react';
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
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Hiệu ứng nền mờ (Decorative ambient gradients) */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-purple-600/10 blur-3xl"></div>
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-96 h-96 rounded-full bg-indigo-600/10 blur-3xl"></div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="flex justify-center">
          <div className="h-14 w-14 rounded-2xl bg-gradient-to-tr from-purple-500 to-indigo-500 flex items-center justify-center font-bold text-white shadow-xl shadow-purple-500/20 text-2xl">
            AE
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
          Chào Mừng Trở Lại
        </h2>
        <p className="mt-2 text-center text-sm text-slate-400">
          Đăng nhập vào hệ thống học tiếng Anh thích ứng
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4 sm:px-0">
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl backdrop-blur-md bg-opacity-70">
          <form className="space-y-6" onSubmit={handleLogin}>
            {errorMsg && (
              <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/25 flex items-start gap-3">
                <AlertCircle className="text-red-400 h-5 w-5 mt-0.5 shrink-0" />
                <span className="text-xs text-red-300 leading-relaxed font-medium">{errorMsg}</span>
              </div>
            )}

            <div>
              <label htmlFor="username" className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Tên đăng nhập
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <User className="h-4 w-4" />
                </div>
                <input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className={`w-full bg-slate-950 border rounded-xl pl-10 pr-4 py-3 text-slate-100 placeholder-slate-650 focus:outline-none focus:border-purple-500 transition-colors text-sm ${
                    errors.username ? 'border-red-500/50' : 'border-slate-800'
                  }`}
                  placeholder="Nhập tên đăng nhập..."
                />
              </div>
              {errors.username && (
                <p className="mt-1.5 text-xs text-red-400 font-semibold">{errors.username}</p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Mật khẩu
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`w-full bg-slate-950 border rounded-xl pl-10 pr-10 py-3 text-slate-100 placeholder-slate-650 focus:outline-none focus:border-purple-500 transition-colors text-sm ${
                    errors.password ? 'border-red-500/50' : 'border-slate-800'
                  }`}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-500 hover:text-slate-300"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1.5 text-xs text-red-400 font-semibold">{errors.password}</p>
              )}
            </div>

            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  className="h-4 w-4 text-purple-650 focus:ring-purple-500 border-slate-800 bg-slate-950 rounded cursor-pointer"
                />
                <label htmlFor="remember-me" className="ml-2 text-slate-400 cursor-pointer">
                  Ghi nhớ đăng nhập
                </label>
              </div>

              <div className="font-semibold">
                <a href="#" className="text-purple-400 hover:text-purple-300" onClick={(e) => { e.preventDefault(); alert('Tính năng quên mật khẩu đang được phát triển.'); }}>
                  Quên mật khẩu?
                </a>
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm transition-all focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-slate-900 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-purple-600/20 flex items-center justify-center gap-2 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader className="animate-spin h-4 w-4" />
                    Đang đăng nhập...
                  </>
                ) : (
                  'Đăng Nhập'
                )}
              </button>
            </div>
          </form>

          <div className="mt-6 border-t border-slate-800 pt-6 text-center text-sm">
            <span className="text-slate-400">Chưa có tài khoản? </span>
            <Link to="/register" className="font-semibold text-purple-400 hover:text-purple-300">
              Đăng ký ngay
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
