import React, { useState, useEffect } from 'react';
import { 
  MessageSquare, Search, CheckCircle, Trash2, 
  Filter, User, AlertTriangle
} from 'lucide-react';
import apiClient from '../../api/apiClient';
import type { ApiResponse } from '../../types';

interface FeedbackItem {
  id: number;
  username: string;
  subject: string;
  content: string;
  status: 'Pending' | 'Resolved';
  submittedAt: string;
}

const FeedbackList: React.FC = () => {
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('All');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    setErrorMsg(null);
    apiClient.get<ApiResponse<FeedbackItem[]>>('/feedback')
      .then((res) => {
        if (res.data.success && res.data.data) {
          setFeedbacks(res.data.data);
        } else {
          setErrorMsg(res.data.message || 'Không tìm thấy danh sách phản hồi.');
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

  const handleResolveFeedback = async (id: number) => {
    try {
      const response = await apiClient.put<ApiResponse<any>>(`/feedback/${id}/resolve`);
      if (response.data.success) {
        setFeedbacks(prev => prev.map(f => f.id === id ? { ...f, status: 'Resolved' } : f));
      } else {
        throw new Error(response.data.message || 'API resolve action failed');
      }
    } catch (err: any) {
      console.error(err);
      alert('Không thể xác nhận xử lý phản hồi. Vui lòng kết nối mạng và thử lại.');
    }
  };

  const handleDeleteFeedback = async (id: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa phản hồi này khỏi cơ sở dữ liệu quản trị?')) return;

    try {
      const response = await apiClient.delete<ApiResponse<any>>(`/feedback/${id}`);
      if (response.data.success) {
        setFeedbacks(prev => prev.filter(f => f.id !== id));
      } else {
        throw new Error(response.data.message || 'API delete action failed');
      }
    } catch (err: any) {
      console.error(err);
      alert('Xóa phản hồi thất bại. Vui lòng kết nối mạng và thử lại.');
    }
  };

  const filteredFeedbacks = feedbacks.filter((f) => {
    const matchesSearch = f.subject.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          f.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          f.username.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = selectedStatus === 'All' || f.status === selectedStatus;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-950 p-6 md:p-12 relative font-sans">
      <div className="max-w-5xl mx-auto">
        {/* Header Title */}
        <div className="flex items-center gap-4 mb-8">
          <div className="p-4 bg-red-500/10 text-red-400 rounded-2xl border border-red-500/20">
            <MessageSquare className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
              Duyệt Phản Hồi Học Viên
            </h1>
            <p className="text-slate-400 mt-1">Xem xét, xử lý các phản hồi kỹ thuật, báo cáo lỗi và đóng góp từ học viên.</p>
          </div>
        </div>

        {/* Toolbar */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 mb-6 flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-550" />
            <input
              type="text"
              placeholder="Tìm kiếm tài khoản, tiêu đề..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-955 border border-slate-850 rounded-xl pl-10 pr-4 py-2 text-sm text-slate-100 placeholder-slate-550 focus:outline-none focus:border-red-500 transition-colors"
            />
          </div>

          <div className="flex items-center gap-2 bg-slate-950 border border-slate-855 px-3 py-1.5 rounded-xl text-xs">
            <Filter className="h-3.5 w-3.5 text-slate-500" />
            <span className="font-semibold text-slate-455">Trạng thái:</span>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="bg-transparent border-none text-slate-200 focus:outline-none font-bold cursor-pointer"
            >
              <option value="All" className="bg-slate-950">Tất cả</option>
              <option value="Pending" className="bg-slate-950">Chờ duyệt (Pending)</option>
              <option value="Resolved" className="bg-slate-950">Đã xử lý (Resolved)</option>
            </select>
          </div>
        </div>

        {/* Content list */}
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2].map(i => (
              <div key={i} className="h-36 bg-slate-900 border border-slate-855 rounded-2xl animate-pulse"></div>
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
        ) : filteredFeedbacks.length === 0 ? (
          <div className="text-center bg-slate-900 border border-slate-805 rounded-3xl py-12 text-slate-450">
            Không tìm thấy ý kiến đóng góp/phản hồi nào.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredFeedbacks.map((item) => {
              const isPending = item.status === 'Pending';
              
              return (
                <div 
                  key={item.id}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-6 relative hover:border-slate-750 transition-colors"
                >
                  <div className="flex flex-wrap justify-between items-start gap-3 mb-4">
                    <div>
                      <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-bold border uppercase mb-2.5 ${
                        isPending 
                          ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' 
                          : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      }`}>
                        {isPending ? 'Chờ duyệt' : 'Đã xử lý'}
                      </span>
                      
                      <h3 className="text-base font-bold text-slate-200">{item.subject}</h3>
                    </div>
                    
                    <span className="text-[10px] text-slate-500 font-mono font-semibold bg-slate-950 px-2 py-1 border border-slate-855 rounded-lg">
                      Gửi ngày: {item.submittedAt}
                    </span>
                  </div>

                  <p className="text-xs text-slate-350 bg-slate-950/60 p-4 border border-slate-850 rounded-xl leading-relaxed mb-6 font-medium">
                    {item.content}
                  </p>

                  <div className="flex justify-between items-center border-t border-slate-850 pt-4 text-xs font-semibold text-slate-550">
                    <span className="flex items-center gap-1">
                      <User className="h-3.5 w-3.5 text-slate-500" /> Học viên: <strong className="text-slate-400">{item.username}</strong>
                    </span>

                    <div className="flex gap-2">
                      {isPending && (
                        <button
                          onClick={() => handleResolveFeedback(item.id)}
                          className="px-3.5 py-1.5 bg-emerald-650 hover:bg-emerald-600 border border-emerald-500/20 text-white rounded-lg text-[10px] font-bold transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle className="h-3 w-3" /> Xác nhận xử lý
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteFeedback(item.id)}
                        className="px-3.5 py-1.5 bg-red-655/15 hover:bg-red-650/30 border border-red-550/10 text-red-400 rounded-lg text-[10px] font-bold transition-colors flex items-center gap-1 cursor-pointer"
                        title="Xóa phản hồi"
                      >
                        <Trash2 className="h-3 w-3" /> Xóa
                      </button>
                    </div>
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

export default FeedbackList;
