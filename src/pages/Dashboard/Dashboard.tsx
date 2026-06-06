import React from 'react';
import { BookOpen, Award, Trophy, LogOut, Bell, LineChart, MessageSquare, ClipboardCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : { username: 'Học viên', role: 'Learner' };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('user_level');
    navigate('/login');
  };

  const stats = [
    { label: 'Chuỗi liên tục', value: '5 ngày', icon: Trophy, color: 'text-amber-500 bg-amber-500/10' },
    { label: 'Tổng số XP', value: '1,250 XP', icon: Award, color: 'text-purple-500 bg-purple-500/10' },
  ];

  const modules = [
    { name: 'Đánh Giá Đầu Vào', path: '/placement', desc: 'Kiểm tra và xác định trình độ tiếng Anh ban đầu', icon: ClipboardCheck, color: 'from-blue-500 to-indigo-600' },
    { name: 'Bài Học Thích Ứng', path: '/lessons', desc: 'Các bài học ngữ pháp & từ vựng ngắn cá nhân hóa theo năng lực', icon: BookOpen, color: 'from-purple-500 to-pink-600' },
    { name: 'Lộ Trình Học Tập', path: '/learning-paths', desc: 'Bản đồ lộ trình học tập cá nhân hóa do AI xây dựng', icon: LineChart, color: 'from-amber-500 to-orange-600' },
    { name: 'Danh Hiệu Đạt Được', path: '/badges', desc: 'Bộ sưu tập các huy hiệu thành tích bạn đã mở khóa', icon: Award, color: 'from-violet-500 to-fuchsia-600' },
    { name: 'Theo Dõi Tiến Độ', path: '/progress', desc: 'Phân tích thống kê chi tiết lịch sử học tập của bản thân', icon: LineChart, color: 'from-cyan-500 to-blue-600' },
    { name: 'Góp Ý & Hỗ Trợ', path: '/feedback', desc: 'Gửi yêu cầu hỗ trợ hoặc đóng góp ý kiến phát triển hệ thống', icon: MessageSquare, color: 'from-teal-500 to-emerald-600' },
    { name: 'Hộp Thư Thông Báo', path: '/notifications', desc: 'Các tin nhắn cập nhật hệ thống và nhắc nhở học tập', icon: Bell, color: 'from-indigo-500 to-purple-600' },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Thanh điều hướng (Navbar) */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-purple-500 to-indigo-500 flex items-center justify-center font-bold text-white shadow-lg shadow-purple-500/20">
              AE
            </div>
            <div>
              <span className="font-bold text-lg bg-gradient-to-r from-purple-400 to-indigo-400 bg-clip-text text-transparent">
                Adaptive English
              </span>
              <span className="text-xs block text-slate-400 font-medium">Học tiếng Anh thích ứng</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button 
              onClick={() => navigate('/notifications')} 
              className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors relative"
            >
              <Bell className="h-5 w-5" />
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-red-500"></span>
            </button>
            
            <div className="flex items-center gap-3 border-l border-slate-800 pl-4">
              <div className="text-right">
                <span className="block text-sm font-semibold text-slate-200">{user.username}</span>
                <span className="block text-xs text-slate-400">{user.role === 'Admin' ? 'Quản trị viên' : 'Học viên'}</span>
              </div>
              <button
                onClick={handleLogout}
                className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
                title="Đăng xuất"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Thân trang (Main Body) */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Phần chào mừng (Welcome Section) */}
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
            Chào mừng trở lại, {user.username}!
          </h1>
          <p className="text-slate-400 mt-2">
            Hôm nay bạn sẵn sàng rèn luyện tiếng Anh chứ? Lộ trình học cá nhân hóa của bạn đang chờ.
          </p>
        </div>

        {/* Các số liệu thống kê (Stats Grid) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {stats.map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <div key={idx} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex items-center justify-between hover:border-slate-700 transition-all">
                <div>
                  <p className="text-sm font-medium text-slate-400">{stat.label}</p>
                  <p className="text-2xl font-bold mt-1 text-slate-100">{stat.value}</p>
                </div>
                <div className={`p-4 rounded-xl ${stat.color}`}>
                  <Icon className="h-6 w-6" />
                </div>
              </div>
            );
          })}
        </div>

        {/* Danh sách phân hệ (Modules Grid) */}
        <h2 className="text-xl font-bold mb-6 text-slate-200 flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-purple-400" />
          Không Gian Học Tập
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {modules.map((mod, idx) => {
            const Icon = mod.icon;
            return (
              <div
                key={idx}
                onClick={() => navigate(mod.path)}
                className="group relative bg-slate-900 border border-slate-800 rounded-2xl p-6 hover:border-slate-700 transition-all cursor-pointer overflow-hidden flex flex-col justify-between"
              >
                <div className="absolute top-0 left-0 h-1 w-full bg-gradient-to-r opacity-80 group-hover:opacity-100 transition-opacity" style={{ backgroundImage: `linear-gradient(to right, var(--tw-gradient-stops))` }}>
                  <div className={`h-full w-full bg-gradient-to-r ${mod.color}`}></div>
                </div>
                
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-3 rounded-xl bg-slate-800 text-slate-300 group-hover:text-purple-400 group-hover:bg-slate-850 transition-colors">
                      <Icon className="h-6 w-6" />
                    </div>
                  </div>
                  <h3 className="font-bold text-lg text-slate-200 group-hover:text-purple-300 transition-colors">
                    {mod.name}
                  </h3>
                  <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                    {mod.desc}
                  </p>
                </div>
                
                <div className="mt-6 flex items-center text-xs font-semibold text-purple-400 group-hover:text-purple-350 gap-1.5 transition-colors">
                  Khám phá ngay &rarr;
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* Chân trang (Footer) */}
      <footer className="border-t border-slate-800 bg-slate-950 py-6 text-center text-slate-500 text-xs">
        <p>&copy; {new Date().getFullYear()} Hệ thống học tiếng Anh thích ứng thông minh FE. Đồ án tốt nghiệp.</p>
      </footer>
    </div>
  );
};

export default Dashboard;
