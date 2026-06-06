import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, User, AlertCircle, Loader, CheckCircle2 } from 'lucide-react';
import apiClient from '../../api/apiClient';
import type { ApiResponse } from '../../types';

const Register: React.FC = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Trạng thái xác thực (Validation States)
  const [errors, setErrors] = useState<{
    username?: string;
    fullName?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  const validate = () => {
    const tempErrors: typeof errors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!username.trim()) {
      tempErrors.username = 'Tên đăng nhập không được để trống';
    } else if (username.length < 3) {
      tempErrors.username = 'Tên đăng nhập phải chứa ít nhất 3 ký tự';
    }

    if (!fullName.trim()) {
      tempErrors.fullName = 'Họ và tên không được để trống';
    }

    if (!email.trim()) {
      tempErrors.email = 'Email không được để trống';
    } else if (!emailRegex.test(email)) {
      tempErrors.email = 'Vui lòng nhập địa chỉ email hợp lệ';
    }

    if (!password) {
      tempErrors.password = 'Mật khẩu không được để trống';
    } else if (password.length < 6) {
      tempErrors.password = 'Mật khẩu phải chứa ít nhất 6 ký tự';
    }

    if (!confirmPassword) {
      tempErrors.confirmPassword = 'Xác nhận mật khẩu không được để trống';
    } else if (password !== confirmPassword) {
      tempErrors.confirmPassword = 'Mật khẩu xác nhận không trùng khớp';
    }

    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!validate()) return;

    setIsLoading(true);
    try {
      // Send both camelCase and PascalCase keys to be safe regardless of
      // whether the ASP.NET Core backend has case-sensitive JSON binding.
      const registerPayload = {
        // camelCase (default ASP.NET Core JSON policy)
        username,
        email,
        password,
        fullName,
        // PascalCase (strict JSON policy or legacy DTOs)
        Username: username,
        Email: email,
        Password: password,
        FullName: fullName,
      };

      console.log('[Register] Submitting payload to:', '/auth/register');
      console.log('[Register] Payload:', registerPayload);
      console.log('[Register] Base URL:', import.meta.env.VITE_API_URL || 'https://localhost:7033/api');

      const response = await apiClient.post<ApiResponse<any>>('/auth/register', registerPayload);
      console.log('[Register] Response:', response.status, response.data);

      const { success, message, errors: apiErrors } = response.data;

      if (success) {
        setSuccessMsg(message || 'Đăng ký tài khoản thành công! Đang chuyển hướng đến trang đăng nhập...');
        setTimeout(() => {
          navigate('/login');
        }, 2500);
      } else {
        // Surface the first validation error or the top-level message
        const errText = (Array.isArray(apiErrors) && apiErrors.length > 0)
          ? apiErrors[0]
          : message || 'Đăng ký tài khoản thất bại';
        setErrorMsg(errText);
      }
    } catch (err: any) {
      // ── Full diagnostic dump so we can tell CORS vs 400 vs 500 immediately
      console.error('[Register] Error object:', err);
      console.error('[Register] err.response?.status:', err.response?.status);
      console.error('[Register] err.response?.headers:', err.response?.headers);
      console.error('[Register] err.response?.data:', err.response?.data);
      console.error('[Register] err.message:', err.message);

      // ── Extract the most specific message available
      if (err.response?.data?.errors) {
        // Extract and join all detailed validation field errors from .NET API response
        const errorMsgs = Object.values(err.response.data.errors).flat().join(", ");
        setErrorMsg(errorMsgs);
      } else if (err.response?.data?.message) {
        setErrorMsg(err.response.data.message);
      } else if (err.response?.data?.title) {
        setErrorMsg(err.response.data.title);
      } else {
        setErrorMsg(
          err.response
            ? `Đăng ký thất bại. Vui lòng kiểm tra lại thông tin!`
            : 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Hiệu ứng nền mờ (Decorative ambient gradients) */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-indigo-600/10 blur-3xl"></div>
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-96 h-96 rounded-full bg-purple-600/10 blur-3xl"></div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="flex justify-center">
          <div className="h-14 w-14 rounded-2xl bg-gradient-to-tr from-purple-500 to-indigo-500 flex items-center justify-center font-bold text-white shadow-xl shadow-purple-500/20 text-2xl">
            AE
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
          Đăng Ký Tài Khoản
        </h2>
        <p className="mt-2 text-center text-sm text-slate-400">
          Khởi đầu hành trình học tiếng Anh cá nhân hóa bằng công nghệ thích ứng AI
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4 sm:px-0">
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl backdrop-blur-md bg-opacity-70">
          
          {successMsg ? (
            <div className="p-6 text-center space-y-4">
              <div className="mx-auto w-12 h-12 bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 rounded-2xl flex items-center justify-center">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-100">Đăng Ký Hoàn Tất</h3>
              <p className="text-sm text-slate-400 leading-relaxed font-medium">
                {successMsg}
              </p>
              <div className="flex justify-center">
                <Loader className="animate-spin h-5 w-5 text-purple-400" />
              </div>
            </div>
          ) : (
            <form className="space-y-5" onSubmit={handleRegister}>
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
                <label htmlFor="fullName" className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Họ và tên
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <User className="h-4 w-4" />
                  </div>
                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className={`w-full bg-slate-950 border rounded-xl pl-10 pr-4 py-3 text-slate-100 placeholder-slate-650 focus:outline-none focus:border-purple-500 transition-colors text-sm ${
                      errors.fullName ? 'border-red-500/50' : 'border-slate-800'
                    }`}
                    placeholder="Nhập họ và tên..."
                  />
                </div>
                {errors.fullName && (
                  <p className="mt-1.5 text-xs text-red-400 font-semibold">{errors.fullName}</p>
                )}
              </div>

              <div>
                <label htmlFor="email" className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Địa chỉ email
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <Mail className="h-4 w-4" />
                  </div>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`w-full bg-slate-950 border rounded-xl pl-10 pr-4 py-3 text-slate-100 placeholder-slate-650 focus:outline-none focus:border-purple-500 transition-colors text-sm ${
                      errors.email ? 'border-red-500/50' : 'border-slate-800'
                    }`}
                    placeholder="ban@vidu.com"
                  />
                </div>
                {errors.email && (
                  <p className="mt-1.5 text-xs text-red-400 font-semibold">{errors.email}</p>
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

              <div>
                <label htmlFor="confirmPassword" className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Xác nhận mật khẩu
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={`w-full bg-slate-950 border rounded-xl pl-10 pr-10 py-3 text-slate-100 placeholder-slate-650 focus:outline-none focus:border-purple-500 transition-colors text-sm ${
                      errors.confirmPassword ? 'border-red-500/50' : 'border-slate-800'
                    }`}
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-500 hover:text-slate-300"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="mt-1.5 text-xs text-red-400 font-semibold">{errors.confirmPassword}</p>
                )}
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
                      Đang đăng ký...
                    </>
                  ) : (
                    'Đăng Ký Tài Khoản'
                  )}
                </button>
              </div>
            </form>
          )}

          {!successMsg && (
            <div className="mt-6 border-t border-slate-800 pt-6 text-center text-sm">
              <span className="text-slate-400">Đã có tài khoản? </span>
              <Link to="/login" className="font-semibold text-purple-400 hover:text-purple-300">
                Đăng nhập tại đây
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Register;
