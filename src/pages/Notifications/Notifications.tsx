import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Bell, Trash2, CheckSquare, AlertTriangle } from 'lucide-react';
import apiClient from '../../api/apiClient';
import type { ApiResponse } from '../../types';

interface NotificationItem {
  id: number;
  title: string;
  desc: string;
  time: string;
  read: boolean;
  isRead?: boolean;
}

const Notifications: React.FC = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isClearing, setIsClearing] = useState(false);

  useEffect(() => {
    setIsLoading(true);
    setErrorMsg(null);
    apiClient.get<ApiResponse<NotificationItem[]>>('/notifications')
      .then((res) => {
        if (res.data.success && res.data.data) {
          setNotifications(res.data.data);
        } else {
          setErrorMsg(res.data.message || 'Không tìm thấy danh sách thông báo.');
        }
      })
      .catch((err) => {
        console.error(err);
        setErrorMsg('Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối mạng.');
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  const handleMarkAllRead = async () => {
    setIsClearing(true);
    try {
      const response = await apiClient.post<ApiResponse<any>>('/notifications/read-all');
      if (response.data.success) {
        setNotifications(prev => prev.map(n => ({ ...n, read: true, isRead: true })));
      } else {
        throw new Error(response.data.message || 'API mark read-all failed');
      }
    } catch (err: any) {
      console.error(err);
      alert('Không thể thực hiện tác vụ. Vui lòng kết nối mạng và thử lại.');
    } finally {
      setIsClearing(false);
    }
  };

  const handleClearAll = async () => {
    if (!confirm('Bạn có chắc chắn muốn xóa toàn bộ thông báo?')) return;
    setIsClearing(true);
    
    try {
      const response = await apiClient.delete<ApiResponse<any>>('/notifications/clear-all');
      if (response.data.success) {
        setNotifications([]);
      } else {
        throw new Error(response.data.message || 'API clear-all failed');
      }
    } catch (err: any) {
      console.error(err);
      alert('Không thể thực hiện tác vụ. Vui lòng kết nối mạng và thử lại.');
    } finally {
      setIsClearing(false);
    }
  };

  const isNotifyRead = (n: NotificationItem) => n.read || n.isRead || false;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-950 p-6 md:p-12 relative font-sans">
      <div className="max-w-3xl mx-auto">
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 text-sm text-slate-400 hover:text-slate-200 transition-colors mb-8 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" /> Quay lại Bảng điều khiển
        </button>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-indigo-500/10 text-indigo-400 rounded-2xl border border-indigo-500/20">
              <Bell className="h-8 w-8" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
                Thông Báo Hộp Thư
              </h1>
              <p className="text-slate-400 mt-1">Quản lý các nhật ký, thành tích, tiến độ và cập nhật lớp học thích ứng.</p>
            </div>
          </div>
          
          <div className="flex gap-2">
            <button
              onClick={handleMarkAllRead}
              disabled={isClearing || notifications.length === 0}
              className="px-3.5 py-2.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-350 disabled:opacity-40 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <CheckSquare className="h-4 w-4" /> Đánh dấu tất cả đã đọc
            </button>
            <button
              onClick={handleClearAll}
              disabled={isClearing || notifications.length === 0}
              className="p-3 bg-slate-900 border border-slate-800 text-slate-400 hover:text-red-400 hover:border-red-500/20 rounded-xl transition-all disabled:opacity-40 cursor-pointer"
              title="Xóa toàn bộ thông báo"
            >
              <Trash2 className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2].map(i => (
              <div key={i} className="h-20 bg-slate-900 border border-slate-850 rounded-2xl animate-pulse"></div>
            ))}
          </div>
        ) : errorMsg ? (
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center max-w-md mx-auto">
            <div className="mx-auto w-16 h-16 bg-red-500/10 text-red-400 border border-red-500/20 rounded-2xl flex items-center justify-center mb-6">
              <AlertTriangle className="h-8 w-8" />
            </div>
            <h2 className="text-lg font-bold text-slate-100">Đã xảy ra lỗi</h2>
            <p className="text-slate-450 text-sm mt-2">{errorMsg}</p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="text-center bg-slate-900 border border-slate-800 rounded-3xl py-12 text-slate-450">
            Hộp thư của bạn đang trống.
          </div>
        ) : (
          <div className="space-y-4">
            {notifications.map((notif) => {
              const read = isNotifyRead(notif);
              return (
                <div
                  key={notif.id}
                  className={`border rounded-2xl p-5 flex gap-4 transition-all ${
                    read ? 'bg-slate-900/50 border-slate-850 opacity-75' : 'bg-slate-900 border-indigo-500/20 shadow-md shadow-indigo-550/5'
                  }`}
                >
                  <div className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${read ? 'bg-slate-650' : 'bg-indigo-500'}`}></div>
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <h3 className={`font-semibold ${read ? 'text-slate-300' : 'text-slate-100'}`}>{notif.title}</h3>
                      <span className="text-[10px] text-slate-500 font-semibold">{notif.time}</span>
                    </div>
                    <p className="text-slate-455 text-xs mt-1.5 leading-relaxed">{notif.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Notifications;
