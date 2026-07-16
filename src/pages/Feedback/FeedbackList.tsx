import React, { useState, useEffect, useCallback } from 'react';
import { 
  MessageSquare, Search, CheckCircle, 
  Filter, User, AlertTriangle, Star, BookOpen, Clock, Loader2 
} from 'lucide-react';
import apiClient from '../../api/apiClient';
import type { ApiResponse } from '../../types';
import Swal from 'sweetalert2';

interface FeedbackItem {
  id: number;
  userId: number;
  subject: string;
  content: string;
  rating: number;
  isResolved: boolean;
  resolvedAt: string | null;
  adminNotes?: string | null;
}

const FeedbackList: React.FC = () => {
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);
  const [selectedFeedback, setSelectedFeedback] = useState<FeedbackItem | null>(null);
  
  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<'All' | 'Pending' | 'Resolved'>('All');
  
  // Loading & Action states
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [adminNotesText, setAdminNotesText] = useState('');

  const fetchFeedbacks = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiClient.get<ApiResponse<FeedbackItem[]>>('/feedback');
      if (res.data.success && res.data.data) {
        setFeedbacks(res.data.data);
        if (res.data.data.length > 0) {
          setSelectedFeedback(prev => {
            if (prev) {
              const matched = res.data.data!.find(f => f.id === prev.id);
              if (matched) {
                setAdminNotesText(matched.adminNotes || '');
                return matched;
              }
            }
            setAdminNotesText(res.data.data![0].adminNotes || '');
            return res.data.data![0];
          });
        }
      } else {
        setErrorMsg(res.data.message || 'Không tìm thấy danh sách phản hồi.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Không thể kết nối đến máy chủ để tải danh sách phản hồi.');
    } finally {
      if (showLoading) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFeedbacks(true);
  }, [fetchFeedbacks]);

  useEffect(() => {
    const handleCrudUpdate = (e: Event) => {
      const customEvent = e as CustomEvent;
      const { entity } = customEvent.detail || {};
      if (entity === 'Feedback') {
        fetchFeedbacks(false);
      }
    };
    window.addEventListener('crud:update', handleCrudUpdate);
    return () => window.removeEventListener('crud:update', handleCrudUpdate);
  }, [fetchFeedbacks]);

  const handleSelectFeedback = (item: FeedbackItem) => {
    setSelectedFeedback(item);
    setAdminNotesText(item.adminNotes || '');
  };

  const handleReviewFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFeedback) return;
    if (!adminNotesText.trim()) {
      Swal.fire({
        title: 'Thiếu thông tin!',
        text: 'Vui lòng điền ghi chú đánh giá trước khi lưu.',
        icon: 'warning',
        background: '#ffffff',
        color: '#0f172a',
        confirmButtonColor: '#0d9488'
      });
      return;
    }

    setIsActionLoading(true);
    try {
      const payload = {
        feedbackId: selectedFeedback.id,
        adminNotes: adminNotesText
      };
      
      const res = await apiClient.post<ApiResponse<any>>(`/feedback/${selectedFeedback.id}/review`, payload);
      
      if (res.data.success) {
        setFeedbacks(prev => prev.map(f => {
          if (f.id === selectedFeedback.id) {
            return { ...f, adminNotes: adminNotesText };
          }
          return f;
        }));
        setSelectedFeedback(prev => prev ? { ...prev, adminNotes: adminNotesText } : null);
        
        Swal.fire({
          title: 'Đã lưu ghi chú!',
          text: 'Phản hồi đã được ghi nhận đánh giá của quản trị viên.',
          icon: 'success',
          background: '#ffffff',
          color: '#0f172a',
          confirmButtonColor: '#0d9488'
        });
      } else {
        throw new Error(res.data.message || 'Gửi ghi chú phê duyệt thất bại');
      }
    } catch (err: any) {
      console.error(err);
      Swal.fire({
        title: 'Thất bại',
        text: err.message || 'Lỗi khi gửi ghi chú phê duyệt.',
        icon: 'error',
        background: '#ffffff',
        color: '#0f172a',
        confirmButtonColor: '#ef4444'
      });
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleResolveFeedback = async () => {
    if (!selectedFeedback) return;
    
    setIsActionLoading(true);
    try {
      const res = await apiClient.put<ApiResponse<any>>(`/feedback/${selectedFeedback.id}/resolve`);
      if (res.data.success) {
        setFeedbacks(prev => prev.map(f => {
          if (f.id === selectedFeedback.id) {
            return { ...f, isResolved: true, resolvedAt: new Date().toISOString() };
          }
          return f;
        }));
        setSelectedFeedback(prev => prev ? { ...prev, isResolved: true, resolvedAt: new Date().toISOString() } : null);
        
        Swal.fire({
          title: 'Đã giải quyết!',
          text: 'Góp ý của học viên đã chuyển sang trạng thái Resolved.',
          icon: 'success',
          background: '#ffffff',
          color: '#0f172a',
          confirmButtonColor: '#0d9488'
        });
      } else {
        throw new Error(res.data.message || 'Lỗi khi duyệt hoàn thành.');
      }
    } catch (err: any) {
      console.error(err);
      Swal.fire({
        title: 'Thất bại',
        text: err.message || 'Lỗi khi thay đổi trạng thái giải quyết.',
        icon: 'error',
        background: '#ffffff',
        color: '#0f172a',
        confirmButtonColor: '#ef4444'
      });
    } finally {
      setIsActionLoading(false);
    }
  };

  // Filter & Search logic
  const filteredFeedbacks = feedbacks.filter(f => {
    const matchesSearch = f.subject.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          f.content.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesFilter = selectedFilter === 'All' || 
                          (selectedFilter === 'Pending' && !f.isResolved) || 
                          (selectedFilter === 'Resolved' && f.isResolved);
                          
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="p-6 md:p-10 space-y-8 max-w-7xl mx-auto h-[calc(100vh-4rem)] flex flex-col font-sans">
      {/* Page Title Header */}
      <div className="flex items-center gap-3 border-b border-slate-100 pb-6 shrink-0">
        <div className="p-3 bg-teal-50 text-teal-600 border border-teal-100 rounded-2xl">
          <MessageSquare className="h-8 w-8" />
        </div>
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Duyệt Phản Hồi Học Viên</h1>
          <p className="text-slate-500 text-sm mt-1">Hệ thống phân tích mức độ hài lòng, quản lý góp ý và tối ưu lộ trình thích ứng.</p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex-1 flex flex-col items-center justify-center space-y-4">
          <Loader2 className="h-8 w-8 text-teal-600 animate-spin" />
          <span className="text-slate-450 text-sm">Đang tải danh sách phản hồi học viên...</span>
        </div>
      ) : errorMsg ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="bg-white border border-slate-100 p-8 rounded-3xl text-center shadow-xl shadow-slate-200/50 max-w-md w-full">
            <AlertTriangle className="h-10 w-10 text-red-600 mx-auto mb-4" />
            <p className="text-slate-900 font-bold">Lỗi tải dữ liệu</p>
            <p className="text-slate-500 text-sm mt-1">{errorMsg}</p>
          </div>
        </div>
      ) : (
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-5 gap-8 overflow-hidden min-h-0">
          
          {/* Left Columns (3/5 width) - Feedback List & Toolbar */}
          <div className="lg:col-span-3 flex flex-col space-y-4 min-h-0">
            {/* Toolbar Filters */}
            <div className="bg-white border border-slate-100 shadow-xl shadow-slate-200/50 p-4 rounded-2xl flex flex-col sm:flex-row gap-4 items-center justify-between shrink-0">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Tìm kiếm chủ đề, nội dung..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all duration-200"
                />
              </div>

              <div className="flex items-center gap-2 bg-white border border-slate-205 px-3 py-1.5 rounded-xl text-xs shrink-0">
                <Filter className="h-3.5 w-3.5 text-slate-450" />
                <span className="font-semibold text-slate-500">Trạng thái:</span>
                <select
                  value={selectedFilter}
                  onChange={(e) => setSelectedFilter(e.target.value as any)}
                  className="bg-transparent border-none text-slate-700 focus:outline-none font-bold cursor-pointer"
                >
                  <option value="All">Tất cả</option>
                  <option value="Pending">Chờ duyệt</option>
                  <option value="Resolved">Đã giải quyết</option>
                </select>
              </div>
            </div>

            {/* Scrollable list */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-thin">
              {filteredFeedbacks.length === 0 ? (
                <div className="py-20 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl bg-white shadow-sm">
                  Không tìm thấy phản hồi phù hợp.
                </div>
              ) : (
                filteredFeedbacks.map((item) => {
                  const isActive = selectedFeedback?.id === item.id;
                  return (
                    <div 
                      key={item.id}
                      onClick={() => handleSelectFeedback(item)}
                      className={`p-5 rounded-2xl border transition-all duration-200 cursor-pointer relative overflow-hidden ${
                        isActive 
                          ? 'bg-teal-50/20 border-teal-650 shadow-md ring-1 ring-teal-600/10' 
                          : 'bg-white border-slate-200/70 hover:border-slate-350 hover:bg-slate-50/30 shadow-sm shadow-slate-100'
                      }`}
                    >
                      {item.isResolved && (
                        <div className="absolute top-0 right-0 h-0.5 w-12 bg-emerald-500"></div>
                      )}
                      
                      <div className="space-y-2">
                        <div className="flex justify-between items-start gap-4">
                          <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${
                            item.isResolved 
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}>
                            {item.isResolved ? 'Resolved' : 'Pending'}
                          </span>
                          <span className="text-[9px] font-mono text-slate-400 font-semibold">
                            ID: #{item.id} • User: #{item.userId}
                          </span>
                        </div>
                        
                        <h3 className="font-bold text-sm text-slate-900 truncate">{item.subject}</h3>
                        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{item.content}</p>
                        
                        {/* Render stars representation */}
                        <div className="flex items-center gap-1 pt-1">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star 
                              key={i} 
                              className={`h-3 w-3 ${i < item.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-200'}`} 
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column (2/5 width) - Details, Review, Resolve Form */}
          <div className="lg:col-span-2 bg-white border border-slate-100 p-6 rounded-3xl shadow-xl shadow-slate-200/50 flex flex-col justify-between min-h-0 overflow-y-auto">
            {selectedFeedback ? (
              <div className="space-y-6 flex-1 flex flex-col justify-between">
                <div className="space-y-5">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-4">
                    <h2 className="font-bold text-base text-slate-900">Chi Tiết Phản Hồi</h2>
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded border ${
                      selectedFeedback.isResolved 
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}>
                      {selectedFeedback.isResolved ? 'Đã xử lý' : 'Chờ duyệt'}
                    </span>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <User className="h-3.5 w-3.5 text-slate-400" /> Mã học viên: <strong className="text-slate-800">#{selectedFeedback.userId}</strong>
                      </span>
                      {selectedFeedback.resolvedAt && (
                        <span className="flex items-center gap-1 font-mono text-slate-400">
                          <Clock className="h-3 w-3" /> {new Date(selectedFeedback.resolvedAt).toLocaleDateString('vi-VN')}
                        </span>
                      )}
                    </div>
                    
                    <div>
                      <h4 className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">Tiêu đề ý kiến</h4>
                      <p className="font-bold text-sm text-slate-900 mt-0.5">{selectedFeedback.subject}</p>
                    </div>

                    <div className="flex items-center gap-1 pt-1">
                      <span className="text-[10px] font-bold text-slate-450 uppercase tracking-wider mr-2">Đánh giá:</span>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star 
                          key={i} 
                          className={`h-4.5 w-4.5 ${i < selectedFeedback.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-200'}`} 
                        />
                      ))}
                    </div>

                    <div className="pt-2">
                      <h4 className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">Nội dung đóng góp</h4>
                      <p className="text-xs text-slate-700 bg-slate-50 p-4 border border-slate-100 rounded-xl leading-relaxed mt-1 font-medium whitespace-pre-line shadow-sm">
                        {selectedFeedback.content}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-5 mt-6 space-y-4 shrink-0">
                  <form onSubmit={handleReviewFeedback} className="space-y-3">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Ghi chú phân tích của Admin
                    </label>
                    <textarea
                      rows={3}
                      value={adminNotesText}
                      onChange={(e) => setAdminNotesText(e.target.value)}
                      placeholder="Nhập ghi chú kỹ thuật, hướng xử lý..."
                      className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all duration-200"
                      disabled={selectedFeedback.isResolved}
                    ></textarea>
                    
                    {!selectedFeedback.isResolved && (
                      <button
                        type="submit"
                        disabled={isActionLoading}
                        className="w-full py-2.5 bg-teal-50 border border-teal-100 text-teal-600 text-xs font-bold rounded-xl flex items-center justify-center gap-1 hover:bg-teal-100 active:scale-[0.98] transition-all cursor-pointer shadow-sm"
                      >
                        Lưu Ghi Chú Phân Tích
                      </button>
                    )}
                  </form>

                  {!selectedFeedback.isResolved && (
                    <button
                      onClick={handleResolveFeedback}
                      disabled={isActionLoading || !selectedFeedback.adminNotes && !adminNotesText.trim()}
                      className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold rounded-xl flex items-center justify-center gap-1.5 active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none transition-all cursor-pointer shadow-md shadow-teal-600/10"
                    >
                      <CheckCircle className="h-4 w-4" /> Xác nhận đã giải quyết
                    </button>
                  )}
                  
                  {!selectedFeedback.isResolved && !selectedFeedback.adminNotes && !adminNotesText.trim() && (
                    <span className="block text-center text-[10px] text-red-600 font-semibold mt-1">
                      ⚠️ Hãy lưu ghi chú của Admin trước khi xác nhận giải quyết.
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-400 text-xs py-20 text-center">
                <BookOpen className="h-8 w-8 mb-2 text-slate-300" />
                Hãy chọn một phản hồi ở cột trái để xem chi tiết và phê duyệt.
              </div>
            )}
          </div>

        </div>
      )}
    </div>
  );
};

export default FeedbackList;
