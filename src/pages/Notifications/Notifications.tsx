import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Bell, Trash2, CheckSquare, 
  AlertTriangle, Award, Sparkles, Check, Loader2 
} from 'lucide-react';
import apiClient from '../../api/apiClient';
import type { ApiResponse } from '../../types';
import Swal from 'sweetalert2';

interface NotificationItem {
  id: number;
  userId: number;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

const Notifications: React.FC = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isActionLoading, setIsActionLoading] = useState(false);

  const fetchNotifications = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiClient.get<ApiResponse<NotificationItem[]>>('/notifications');
      if (res.data.success && res.data.data) {
        setNotifications(res.data.data);
      } else {
        setErrorMsg(res.data.message || 'Không tìm thấy danh sách thông báo.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Không thể kết nối đến máy chủ để tải thông báo.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  useEffect(() => {
    const handleNotification = () => {
      fetchNotifications();
    };
    window.addEventListener('notification:received', handleNotification);
    return () => window.removeEventListener('notification:received', handleNotification);
  }, []);

  const handleMarkRead = async (id: number) => {
    try {
      const res = await apiClient.put<ApiResponse<any>>(`/notifications/${id}/read`);
      if (res.data.success) {
        setNotifications(prev => prev.map(n => {
          if (n.id === id) {
            return { ...n, isRead: true };
          }
          return n;
        }));
      }
    } catch (err) {
      console.error('Lỗi khi đọc thông báo:', err);
    }
  };

  const handleMarkAllRead = async () => {
    setIsActionLoading(true);
    try {
      const res = await apiClient.post<ApiResponse<any>>('/notifications/read-all');
      if (res.data.success) {
        setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
        Swal.fire({
          title: 'Đã đọc tất cả!',
          icon: 'success',
          background: '#ffffff',
          color: '#0f172a',
          confirmButtonColor: '#0d9488'
        });
      }
    } catch (err) {
      console.error(err);
      Swal.fire({
        title: 'Thất bại',
        text: 'Không thể đánh dấu đã đọc toàn bộ.',
        icon: 'error',
        background: '#ffffff',
        color: '#0f172a',
        confirmButtonColor: '#0d9488'
      });
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleClearAll = async () => {
    const result = await Swal.fire({
      title: 'Xóa toàn bộ?',
      text: 'Bạn có chắc chắn muốn xóa toàn bộ thông báo trong hộp thư?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Đồng ý',
      cancelButtonText: 'Hủy',
      background: '#ffffff',
      color: '#0f172a',
      confirmButtonColor: '#EF4444',
      cancelButtonColor: '#f1f5f9'
    });

    if (!result.isConfirmed) return;

    setIsActionLoading(true);
    try {
      const res = await apiClient.delete<ApiResponse<any>>('/notifications/clear-all');
      if (res.data.success) {
        setNotifications([]);
        Swal.fire({
          title: 'Đã xóa sạch!',
          icon: 'success',
          background: '#ffffff',
          color: '#0f172a',
          confirmButtonColor: '#0d9488'
        });
      }
    } catch (err) {
      console.error(err);
      Swal.fire({
        title: 'Thất bại',
        text: 'Không thể xóa sạch hộp thư thông báo.',
        icon: 'error',
        background: '#ffffff',
        color: '#0f172a',
        confirmButtonColor: '#0d9488'
      });
    } finally {
      setIsActionLoading(false);
    }
  };

  return (
    <div className="p-6 md:p-10 max-w-4xl mx-auto space-y-8">
      {/* Back Button & Title */}
      <div className="flex flex-col gap-4">
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 transition-colors cursor-pointer w-fit"
        >
          <ArrowLeft className="h-4 w-4" /> Quay lại Bảng điều khiển
        </button>
        
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 pb-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-teal-55 bg-teal-55 bg-teal-50 text-teal-650 rounded-2xl border border-teal-100">
              <Bell className="h-8 w-8 text-teal-650" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Hộp Thư Thông Báo</h1>
              <p className="text-slate-555 text-slate-500 text-sm mt-1">Cập nhật nhắc nhở học tập, danh hiệu đạt được và báo cáo phân tích tuần.</p>
            </div>
          </div>
          
          <div className="flex gap-2 shrink-0">
            <button
              onClick={handleMarkAllRead}
              disabled={isActionLoading || notifications.length === 0}
              className="px-4 py-2.5 bg-white border border-slate-205 border-slate-200 hover:bg-slate-50 hover:border-slate-300 text-slate-700 disabled:opacity-40 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer active:scale-[0.99]"
            >
              <CheckSquare className="h-4 w-4" /> Đọc tất cả
            </button>
            <button
              onClick={handleClearAll}
              disabled={isActionLoading || notifications.length === 0}
              className="p-2.5 bg-red-50 border border-red-100 text-red-600 hover:bg-red-100 hover:text-red-750 disabled:opacity-40 rounded-xl transition-all cursor-pointer"
              title="Xóa toàn bộ thông báo"
            >
              <Trash2 className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-4">
          <Loader2 className="h-8 w-8 text-teal-605 animate-spin" />
          <span className="text-slate-555 text-slate-500 text-sm">Đang tải hộp thư...</span>
        </div>
      ) : errorMsg ? (
        <div className="bg-white border border-slate-100 p-8 rounded-3xl text-center shadow-xl shadow-slate-200/50">
          <AlertTriangle className="h-10 w-10 text-red-500 mx-auto mb-4" />
          <p className="text-slate-900 font-bold">Lỗi tải dữ liệu</p>
          <p className="text-slate-500 text-sm mt-1">{errorMsg}</p>
        </div>
      ) : notifications.length === 0 ? (
        <div className="py-20 text-center text-slate-500 border border-dashed border-slate-205 border-slate-200 rounded-3xl bg-white shadow-xl shadow-slate-200/50">
          Hộp thư của bạn trống. Không có thông báo nào.
        </div>
      ) : (
        <div className="space-y-4">
          {notifications.map((notif) => {
            const isBadge = notif.title.includes('Huy hiệu') || notif.title.includes('danh hiệu');
            const isWeekly = notif.title.includes('Báo cáo') || notif.title.includes('tuần');
            
            return (
              <div 
                key={notif.id}
                onClick={() => !notif.isRead && handleMarkRead(notif.id)}
                className={`border rounded-2xl p-5 flex gap-4 transition-all relative overflow-hidden ${
                  notif.isRead 
                    ? 'bg-slate-50/50 border-slate-150 opacity-70' 
                    : 'bg-white border-slate-100 hover:border-teal-500/30 hover:shadow-xl shadow-sm hover:shadow-slate-200/50 cursor-pointer'
                }`}
              >
                {/* Visual state vertical line */}
                {!notif.isRead && (
                  <div className="absolute top-0 left-0 w-[3px] h-full bg-teal-500"></div>
                )}

                {/* Left Icon decoration based on content */}
                <div className="shrink-0 mt-0.5">
                  {isBadge ? (
                    <div className="p-2.5 bg-amber-50 text-amber-600 border border-amber-100 rounded-xl">
                      <Award className="h-5 w-5" />
                    </div>
                  ) : isWeekly ? (
                    <div className="p-2.5 bg-teal-55 bg-teal-50 text-teal-650 border border-teal-100 rounded-xl">
                      <Sparkles className="h-5 w-5" />
                    </div>
                  ) : (
                    <div className="p-2.5 bg-slate-50 border border-slate-200 text-slate-400 rounded-xl">
                      <Bell className="h-5 w-5" />
                    </div>
                  )}
                </div>

                <div className="flex-1 space-y-1">
                  <div className="flex justify-between items-start gap-4">
                    <h3 className={`font-bold text-sm ${notif.isRead ? 'text-slate-400' : 'text-slate-900 font-bold'}`}>
                      {notif.title}
                    </h3>
                    <span className="text-[10px] text-slate-400 font-semibold font-mono shrink-0">
                      {new Date(notif.createdAt).toLocaleDateString('vi-VN')} {new Date(notif.createdAt).toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'})}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {notif.message}
                  </p>
                  
                  {!notif.isRead && (
                    <div className="pt-2 flex items-center gap-1 text-[10px] text-teal-650 text-teal-600 font-bold uppercase tracking-wider">
                      <Check className="h-3 w-3" /> Bấm để đánh dấu đã đọc
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Notifications;
