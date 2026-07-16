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
      const registerPayload = {
        username,
        email,
        password,
        fullName,
        Username: username,
        Email: email,
        Password: password,
        FullName: fullName,
      };

      console.log('[Register] Submitting payload to:', '/auth/register');
      const response = await apiClient.post<ApiResponse<any>>('/auth/register', registerPayload);

      const { success, message, errors: apiErrors } = response.data;

      if (success) {
        setSuccessMsg(message || 'Đăng ký tài khoản thành công! Đang chuyển hướng đến trang đăng nhập...');
        setTimeout(() => {
          navigate('/login');
        }, 2500);
      } else {
        const errText = (Array.isArray(apiErrors) && apiErrors.length > 0)
          ? apiErrors[0]
          : message || 'Đăng ký tài khoản thất bại';
        setErrorMsg(errText);
      }
    } catch (err: any) {
      console.error('[Register] Error object:', err);
      if (err.response?.data?.errors) {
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
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden text-slate-900">
      {/* Ambient gradients */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-teal-600/5 blur-3xl"></div>
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-96 h-96 rounded-full bg-emerald-600/5 blur-3xl"></div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="flex justify-center">
          <div className="h-14 w-14 rounded-2xl bg-gradient-to-tr from-teal-500 to-emerald-600 flex items-center justify-center font-bold text-white shadow-md text-2xl">
            AE
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-slate-900 tracking-tight">
          Đăng Ký Tài Khoản
        </h2>
        <p className="mt-2 text-center text-sm text-slate-500">
          Khởi đầu hành trình học tiếng Anh cá nhân hóa bằng công nghệ thích ứng
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4 sm:px-0">
        <div className="bg-white border border-slate-100 rounded-3xl p-8 shadow-xl shadow-slate-200/50">

          {successMsg ? (
            <div className="p-6 text-center space-y-4">
              <div className="mx-auto w-12 h-12 bg-emerald-500/10 text-emerald-650 border border-emerald-500/20 rounded-2xl flex items-center justify-center">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Đăng Ký Hoàn Tất</h3>
              <p className="text-sm text-slate-500 leading-relaxed font-medium">
                {successMsg}
              </p>
              <div className="flex justify-center">
                <Loader className="animate-spin h-5 w-5 text-teal-600" />
              </div>
            </div>
          ) : (
            <form className="space-y-5" onSubmit={handleRegister}>
              {errorMsg && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-100 flex items-start gap-3">
                  <AlertCircle className="text-red-500 h-5 w-5 mt-0.5 shrink-0" />
                  <span className="text-xs text-red-800 leading-relaxed font-medium">{errorMsg}</span>
                </div>
              )}

              {/* Username field */}
              <div className="space-y-1.5">
                <label htmlFor="username" className="block text-xs font-semibold text-slate-700 tracking-wide">
                  Tên đăng nhập
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <User className="h-4.5 w-4.5" />
                  </div>
                  <input
                    id="username"
                    name="username"
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className={`w-full bg-white border rounded-xl pl-11 pr-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all duration-200 text-sm active:scale-[0.99] ${
                      errors.username ? 'border-red-400' : 'border-slate-200'
                    }`}
                    placeholder="Nhập tên đăng nhập..."
                  />
                </div>
                {errors.username && (
                  <p className="mt-1 text-xs text-red-500 font-medium">{errors.username}</p>
                )}
              </div>

              {/* FullName field */}
              <div className="space-y-1.5">
                <label htmlFor="fullName" className="block text-xs font-semibold text-slate-700 tracking-wide">
                  Họ và tên
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <User className="h-4.5 w-4.5" />
                  </div>
                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className={`w-full bg-white border rounded-xl pl-11 pr-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all duration-200 text-sm active:scale-[0.99] ${
                      errors.fullName ? 'border-red-400' : 'border-slate-200'
                    }`}
                    placeholder="Nhập họ và tên..."
                  />
                </div>
                {errors.fullName && (
                  <p className="mt-1 text-xs text-red-500 font-medium">{errors.fullName}</p>
                )}
              </div>

              {/* Email field */}
              <div className="space-y-1.5">
                <label htmlFor="email" className="block text-xs font-semibold text-slate-700 tracking-wide">
                  Địa chỉ email
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Mail className="h-4.5 w-4.5" />
                  </div>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`w-full bg-white border rounded-xl pl-11 pr-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all duration-200 text-sm active:scale-[0.99] ${
                      errors.email ? 'border-red-400' : 'border-slate-200'
                    }`}
                    placeholder="ban@vidu.com"
                  />
                </div>
                {errors.email && (
                  <p className="mt-1 text-xs text-red-500 font-medium">{errors.email}</p>
                )}
              </div>

              {/* Password field */}
              <div className="space-y-1.5">
                <label htmlFor="password" className="block text-xs font-semibold text-slate-700 tracking-wide">
                  Mật khẩu
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="h-4.5 w-4.5" />
                  </div>
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`w-full bg-white border rounded-xl pl-11 pr-10 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all duration-200 text-sm active:scale-[0.99] ${
                      errors.password ? 'border-red-400' : 'border-slate-200'
                    }`}
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-650 active:scale-[0.99] transition-all duration-200"
                  >
                    {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs text-red-500 font-medium">{errors.password}</p>
                )}
              </div>

              {/* ConfirmPassword field */}
              <div className="space-y-1.5">
                <label htmlFor="confirmPassword" className="block text-xs font-semibold text-slate-700 tracking-wide">
                  Xác nhận mật khẩu
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="h-4.5 w-4.5" />
                  </div>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={`w-full bg-white border rounded-xl pl-11 pr-10 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all duration-200 text-sm active:scale-[0.99] ${
                      errors.confirmPassword ? 'border-red-400' : 'border-slate-200'
                    }`}
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-650 active:scale-[0.99] transition-all duration-200"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="mt-1 text-xs text-red-500 font-medium">{errors.confirmPassword}</p>
                )}
              </div>

              {/* Submit btn */}
              <div>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm transition-all duration-200 hover:shadow-lg hover:shadow-teal-600/10 active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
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
            <div className="mt-6 border-t border-slate-100 pt-6 text-center text-sm">
              <span className="text-slate-500">Đã có tài khoản? </span>
              <Link to="/login" className="font-semibold text-teal-600 hover:text-teal-750 transition-colors duration-200">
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
