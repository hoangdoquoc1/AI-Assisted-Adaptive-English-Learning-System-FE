import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link, Outlet } from 'react-router-dom';
import {
  Users, BarChart3, Shield, LogOut, Menu, X, ClipboardCheck, MessageSquare, BookOpen
} from 'lucide-react';
import { startSignalRConnection, stopSignalRConnection } from '../services/signalrService';

const AdminLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    startSignalRConnection();
  }, []);

  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : { username: 'Admin', role: 'Admin' };

  const handleLogout = () => {
    stopSignalRConnection();
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('user_level');
    navigate('/login');
  };

  const navItems = [
    { name: 'Thống kê tổng quan', path: '/admin', icon: BarChart3 },
    { name: 'Quản lý bài học', path: '/admin/lessons', icon: BookOpen },
    { name: 'Quản lý tài khoản', path: '/admin/users', icon: Users },
    { name: 'Ngân hàng câu hỏi', path: '/admin/questions', icon: ClipboardCheck },
    { name: 'Duyệt phản hồi', path: '/admin/feedback', icon: MessageSquare },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-slate-200 shrink-0 sticky top-0 h-screen">
        <div className="p-6 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-teal-50 text-teal-600 border border-teal-100 rounded-lg">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <span className="font-bold text-sm text-teal-600">
                Quản Trị AE
              </span>
              <span className="text-[10px] block text-slate-500 font-medium">Bảng điều khiển Admin</span>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item, idx) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={idx}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${isActive
                    ? 'bg-teal-50 text-teal-655 border-l-4 border-teal-600 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
              >
                <Icon className="h-4.5 w-4.5" />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/60">
            <span className="block text-xs font-bold text-slate-700">{user.username}</span>
            <span className="block text-[10px] text-slate-500 mt-0.5">Quyền: Quản trị viên</span>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-500/5 hover:bg-red-500/10 text-red-600 text-xs font-bold transition-all border border-red-200/40 cursor-pointer"
          >
            <LogOut className="h-4 w-4" /> Đăng xuất
          </button>
        </div>
      </aside>

      {/* Sidebar - Mobile Toggle */}
      {isSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsSidebarOpen(false)}></div>
          <aside className="relative flex flex-col w-64 bg-white border-r border-slate-200 h-full p-4 z-10">
            <div className="flex items-center justify-between pb-6 border-b border-slate-200 mb-4">
              <div className="flex items-center gap-3 text-teal-600">
                <Shield className="h-6 w-6" />
                <span className="font-bold text-sm text-slate-900 font-sans">Quản Trị AE</span>
              </div>
              <button onClick={() => setIsSidebarOpen(false)} className="text-slate-500 hover:text-slate-900">
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto">
              {navItems.map((item, idx) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={idx}
                    to={item.path}
                    onClick={() => setIsSidebarOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${isActive
                        ? 'bg-teal-50 text-teal-655 border-l-4 border-teal-650 shadow-sm'
                        : 'text-slate-650 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                  >
                    <Icon className="h-4.5 w-4.5" />
                    {item.name}
                  </Link>
                );
              })}
            </nav>

            <div className="pt-4 border-t border-slate-200 space-y-3">
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-500/5 text-red-600 text-xs font-bold border border-red-200/40 cursor-pointer"
              >
                <LogOut className="h-4 w-4" /> Đăng xuất
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="border-b border-slate-200 bg-white/70 backdrop-blur sticky top-0 z-40 h-16 flex items-center justify-between px-4 sm:px-6 lg:px-8">
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="lg:hidden p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-50 rounded-lg"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold px-2.5 py-1 rounded bg-rose-50 border border-rose-100 text-rose-600 flex items-center gap-1.5 animate-pulse">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-500"></span>
              Chế độ Quản trị viên
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3 pl-4">
              <span className="text-sm font-semibold text-slate-750">{user.username}</span>
              <div className="h-8 w-8 rounded-full bg-teal-600 flex items-center justify-center font-bold text-white text-xs">
                {user.username.charAt(0).toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        {/* Content Outlet */}
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
