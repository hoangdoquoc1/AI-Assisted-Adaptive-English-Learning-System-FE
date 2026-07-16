import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation, Link, Outlet } from 'react-router-dom';
import {
  BookOpen, Target, LogOut, Bell,
  LineChart, MessageSquare, ClipboardCheck, LayoutDashboard, Menu, X, TrendingUp
} from 'lucide-react';
import apiClient from '../api/apiClient';
import type { ApiResponse } from '../types';
import { startSignalRConnection, stopSignalRConnection } from '../services/signalrService';

const LearnerLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const [hasCompletedPlacement, setHasCompletedPlacement] = useState(false);

  // Reactive user state — updated whenever placement:completed fires
  const [user, setUser] = useState(() => {
    const s = localStorage.getItem('user');
    return s ? JSON.parse(s) : { username: 'Học viên', role: 'Learner' };
  });

  // Listen for placement completion to refresh the level badge instantly
  useEffect(() => {
    const handler = () => {
      const s = localStorage.getItem('user');
      if (s) setUser(JSON.parse(s));
    };
    window.addEventListener('placement:completed', handler);
    return () => window.removeEventListener('placement:completed', handler);
  }, []);

  useEffect(() => {
    startSignalRConnection();

    const handleNotificationReceived = () => {
      apiClient.get('/notifications')
        .then((res) => {
          const data = res.data?.data || res.data || [];
          const unread = Array.isArray(data) ? data.filter((n: any) => !n.isRead).length : 0;
          setNotificationCount(unread);
        })
        .catch(() => {});
    };

    window.addEventListener('notification:received', handleNotificationReceived);
    return () => {
      window.removeEventListener('notification:received', handleNotificationReceived);
    };
  }, []);

  const getLevelLabel = (lvl?: string) => {
    switch (lvl?.toUpperCase()) {
      case 'CHƯA CÓ CẤP ĐỘ': return 'Chưa có cấp độ';
      case 'A1': return 'A1 Starter';
      case 'A2': return 'A2 Elementary';
      case 'B1': return 'B1 Intermediate';
      case 'B2': return 'B2 Upper-Intermediate';
      case 'C1': return 'C1 Advanced';
      case 'C2': return 'C2 Proficient';
      default: return lvl ? `${lvl} Intermediate` : 'A1 Starter';
    }
  };

  useEffect(() => {
    apiClient.get('/notifications')
      .then((res) => {
        const data = res.data?.data || res.data || [];
        // Count unread notifications if isRead field exists
        const unread = Array.isArray(data) ? data.filter((n: any) => !n.isRead).length : 0;
        setNotificationCount(unread);
      })
      .catch(() => {
        // Silent catch since it's just the badge count in layout
      });

    apiClient.get('/quizzes/placement/check')
      .then((res) => {
        const data = res.data?.data || res.data;
        setHasCompletedPlacement(data?.hasCompleted || false);
      })
      .catch(() => { });
  }, [location.pathname]);

  const handleLogout = () => {
    stopSignalRConnection();
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('user_level');
    navigate('/login');
  };

  const navItems = [
    { name: 'Bảng điều khiển', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Kiểm tra đầu vào', path: '/placement', icon: ClipboardCheck },
    { name: 'Lộ trình học tập', path: '/learning-paths', icon: TrendingUp },
    { name: 'Bài học thích ứng', path: '/lessons', icon: BookOpen },
    { name: 'Tiến độ', path: '/progress', icon: LineChart },
    { name: 'Góp ý & Hỗ trợ', path: '/feedback', icon: MessageSquare },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-slate-200 shrink-0 sticky top-0 h-screen">
        <div className="p-6 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-teal-500 to-emerald-600 flex items-center justify-center font-bold text-white shadow-md">
              AE
            </div>
            <div>
              <span className="font-bold text-sm text-teal-600">
                Adaptive English
              </span>
              <span className="text-[10px] block text-slate-500 font-medium">Học viên Portal</span>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item, idx) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path || (item.path !== '/dashboard' && location.pathname.startsWith(item.path));
            return (
              <Link
                key={idx}
                to={item.path}
                className={`flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${isActive
                    ? 'bg-teal-50 text-teal-600 border-l-4 border-teal-600 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className="h-4.5 w-4.5" />
                  {item.name}
                </div>
                {item.path === '/placement' && hasCompletedPlacement && (
                  <span className="text-[10px] text-teal-600 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-100">
                    🔒 Đã xong
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/50">
            <span className="block text-xs font-bold text-slate-700">{user?.username ?? 'Học viên'}</span>
            <span className="block text-[10px] text-slate-500 mt-0.5">Vai trò: Học viên</span>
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
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-teal-500 to-emerald-600 flex items-center justify-center font-bold text-white text-sm">
                  AE
                </div>
                <span className="font-bold text-sm text-slate-900">Adaptive English</span>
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
                    className={`flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold transition-all ${isActive
                        ? 'bg-teal-50 text-teal-600 border-l-4 border-teal-600 shadow-sm'
                        : 'text-slate-650 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="h-4.5 w-4.5" />
                      {item.name}
                    </div>
                    {item.path === '/placement' && hasCompletedPlacement && (
                      <span className="text-[10px] text-teal-600 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-100">
                        🔒 Đã xong
                      </span>
                    )}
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
            {(() => {
              const activeLevel = localStorage.getItem('user_level') || user?.level;
              const isUnranked = !activeLevel ||
                activeLevel === 'Chưa làm bài đánh giá' ||
                activeLevel === 'Chưa có cấp độ' ||
                activeLevel.toString().toUpperCase() === 'CHƯA CÓ CẤP ĐỘ' ||
                activeLevel.toString().toUpperCase() === 'NONE' ||
                activeLevel.toString().toUpperCase() === 'UNASSIGNED' ||
                activeLevel === '0' || activeLevel === 0;

              return isUnranked ? (
                <span className="hidden sm:inline-block text-xs font-semibold px-2.5 py-1 rounded bg-yellow-500/10 border border-yellow-500/20 text-yellow-600 animate-pulse">
                  Trình độ: Chưa làm bài đánh giá
                </span>
              ) : (
                <span className="hidden sm:inline-block text-xs font-semibold px-2.5 py-1 rounded bg-slate-100 border border-slate-200 text-slate-700">
                  Trình độ: {getLevelLabel(activeLevel)}
                </span>
              );
            })()}
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                setNotificationCount(0);
                navigate('/notifications');
              }}
              className="p-2 text-slate-550 hover:text-slate-900 hover:bg-slate-50 rounded-lg transition-colors relative"
            >
              <Bell className="h-5 w-5" />
              {notificationCount > 0 && (
                <span className="absolute top-1.5 right-1.5 h-4 w-4 rounded-full bg-red-500 text-[9px] font-bold text-white flex items-center justify-center font-mono">
                  {notificationCount}
                </span>
              )}
            </button>

            <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
              <span className="text-sm font-semibold text-slate-750">{user?.username ?? 'Học viên'}</span>
              <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-teal-500 to-emerald-600 flex items-center justify-center font-bold text-white text-xs">
                {(user?.username ?? 'H').charAt(0).toUpperCase()}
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

export default LearnerLayout;
