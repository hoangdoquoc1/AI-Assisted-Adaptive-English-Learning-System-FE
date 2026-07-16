import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, MessageSquare, Send, Star, Clock,
  CheckCircle, AlertTriangle, RefreshCw, BookOpen, Brain,
  HelpCircle, MessageCircle
} from 'lucide-react';
import apiClient from '../../api/apiClient';
import type { ApiResponse } from '../../types';

interface Lesson {
  id: number;
  title: string;
  level: string;
}

interface Quiz {
  id: number;
  title: string;
  level: string;
}

interface FeedbackHistoryItem {
  id: number;
  subject: string;
  content: string;
  rating: number;
  status: 'Pending' | 'Resolved';
  submittedAt: string;
  reviewComment?: string;
  reviewedAt?: string;
}

const Feedback: React.FC = () => {
  const navigate = useNavigate();

  // Form states
  const [feedbackType, setFeedbackType] = useState<string>('LessonRating');
  const [selectedTargetId, setSelectedTargetId] = useState<string>('');
  const [rating, setRating] = useState<number>(5);
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const [content, setContent] = useState<string>('');

  // Data lists
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [history, setHistory] = useState<FeedbackHistoryItem[]>([]);

  // Loading & Error states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Load lessons, quizzes and feedback history
  const fetchHistory = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoadingHistory(true);
    try {
      const response = await apiClient.get<ApiResponse<FeedbackHistoryItem[]>>('/feedback/my');
      if (response.data.success && response.data.data) {
        setHistory(response.data.data);
      }
    } catch (err) {
      console.error('Failed to load feedback history', err);
    } finally {
      if (showLoading) setIsLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    const loadTargetLists = async () => {
      try {
        const [lessonsRes, quizzesRes] = await Promise.all([
          apiClient.get<ApiResponse<Lesson[]>>('/lessons'),
          apiClient.get<ApiResponse<Quiz[]>>('/quizzes')
        ]);

        const lessonData = lessonsRes.data.data || lessonsRes.data || [];
        const quizData = quizzesRes.data.data || quizzesRes.data || [];

        setLessons(Array.isArray(lessonData) ? lessonData : []);
        setQuizzes(Array.isArray(quizData) ? quizData : []);
      } catch (err) {
        console.error('Failed to load lessons/quizzes list', err);
      }
    };

    loadTargetLists();
    fetchHistory(true);
  }, [fetchHistory]);

  useEffect(() => {
    const handleCrudUpdate = (e: Event) => {
      const customEvent = e as CustomEvent;
      const { entity } = customEvent.detail || {};
      if (entity === 'Feedback') {
        fetchHistory(false);
      }
    };
    window.addEventListener('crud:update', handleCrudUpdate);
    return () => window.removeEventListener('crud:update', handleCrudUpdate);
  }, [fetchHistory]);

  // Update target selection when feedback type changes
  useEffect(() => {
    setSelectedTargetId('');
  }, [feedbackType]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);
    setSubmitSuccess(false);

    // Build subject and content details based on selection
    let subject = '';
    let detailedContent = content;

    if (feedbackType === 'LessonRating') {
      const matched = lessons.find(l => l.id.toString() === selectedTargetId);
      subject = `Đánh giá bài học: ${matched ? matched.title : 'Không xác định'}`;
      detailedContent = `[Mã bài học: ${selectedTargetId}] ${content}`;
    } else if (feedbackType === 'QuizRating') {
      const matched = quizzes.find(q => q.id.toString() === selectedTargetId);
      subject = `Đánh giá quiz: ${matched ? matched.title : 'Không xác định'}`;
      detailedContent = `[Mã bài thi: ${selectedTargetId}] ${content}`;
    } else if (feedbackType === 'PathRating') {
      subject = 'Đánh giá gợi ý học tập (AI Roadmap)';
    } else if (feedbackType === 'ConfusingContent') {
      subject = 'Báo cáo nội dung khó hiểu';
    } else {
      subject = 'Góp ý chung hệ thống';
    }

    try {
      const response = await apiClient.post<ApiResponse<any>>('/feedback', {
        subject,
        content: detailedContent,
        rating
      });

      if (response.data.success) {
        setSubmitSuccess(true);
        setContent('');
        setSelectedTargetId('');
        setRating(5);
        fetchHistory(); // Refresh history
        setTimeout(() => setSubmitSuccess(false), 5000);
      } else {
        setErrorMsg(response.data.message || 'Gửi phản hồi thất bại.');
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg('Không thể gửi phản hồi. Vui lòng kết nối mạng và thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getFeedbackTypeIcon = (type: string) => {
    switch (type) {
      case 'LessonRating': return <BookOpen className="h-5 w-5 text-indigo-500" />;
      case 'QuizRating': return <Brain className="h-5 w-5 text-pink-500" />;
      case 'PathRating': return <RefreshCw className="h-5 w-5 text-amber-500" />;
      case 'ConfusingContent': return <HelpCircle className="h-5 w-5 text-rose-500" />;
      default: return <MessageCircle className="h-5 w-5 text-teal-500" />;
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 text-slate-900 p-6 md:p-12 relative font-sans">
      <div className="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Left Column: Submission Form (Spans 2 columns on large screens) */}
        <div className="lg:col-span-2 space-y-6">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 transition-colors mb-4 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" /> Quay lại Bảng điều khiển
          </button>

          <div className="flex items-center gap-4 mb-4">
            <div className="p-4 bg-teal-50 text-teal-600 rounded-2xl border border-teal-100">
              <MessageSquare className="h-8 w-8" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold text-slate-900">
                Góp Ý & Hỗ Trợ
              </h1>
              <p className="text-slate-500 mt-1">Đánh giá chất lượng và gửi báo cáo nội dung bài học để chúng tôi phục vụ tốt hơn.</p>
            </div>
          </div>

          {submitSuccess && (
            <div className="bg-teal-50 border border-teal-100 text-teal-700 rounded-2xl p-4 text-xs font-semibold flex items-center gap-2">
              <CheckCircle className="h-4 w-4 shrink-0" />
              Gửi ý kiến phản hồi thành công! Cảm ơn bạn đã đóng góp để hoàn thiện hệ thống.
            </div>
          )}

          {errorMsg && (
            <div className="bg-red-50 border border-red-100 text-red-700 rounded-2xl p-4 text-xs font-semibold flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 animate-pulse text-red-500" />
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="bg-white border border-slate-100 rounded-3xl p-6 md:p-8 space-y-6 shadow-xl shadow-slate-200/50">
            {/* Feedback Type Selection */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                Bạn muốn phản hồi về mục nào?
              </label>
              <select
                value={feedbackType}
                onChange={(e) => setFeedbackType(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 text-sm font-semibold focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all cursor-pointer"
              >
                <option value="LessonRating" className="bg-white text-slate-800">Đánh giá chất lượng bài học</option>
                <option value="QuizRating" className="bg-white text-slate-800">Đánh giá chất lượng bài thi (Quiz)</option>
                <option value="PathRating" className="bg-white text-slate-800">Đánh giá gợi ý lộ trình học tập từ AI</option>
                <option value="ConfusingContent" className="bg-white text-slate-800">Báo cáo nội dung bài học/đáp án khó hiểu</option>
                <option value="GeneralSupport" className="bg-white text-slate-800">Đóng góp ý kiến chung khác</option>
              </select>
            </div>

            {/* Dynamic target list selection */}
            {feedbackType === 'LessonRating' && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                  Chọn bài học cần đánh giá
                </label>
                <select
                  required
                  value={selectedTargetId}
                  onChange={(e) => setSelectedTargetId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 text-sm font-semibold focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all cursor-pointer"
                >
                  <option value="" className="bg-white text-slate-800">-- Vui lòng chọn bài học từ danh sách --</option>
                  {lessons.map(l => (
                    <option key={l.id} value={l.id} className="bg-white text-slate-800">[{l.level}] - {l.title}</option>
                  ))}
                </select>
              </div>
            )}

            {feedbackType === 'QuizRating' && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                  Chọn bài Quiz cần đánh giá
                </label>
                <select
                  required
                  value={selectedTargetId}
                  onChange={(e) => setSelectedTargetId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 text-sm font-semibold focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all cursor-pointer"
                >
                  <option value="" className="bg-white text-slate-800">-- Vui lòng chọn bài Quiz từ danh sách --</option>
                  {quizzes.map(q => (
                    <option key={q.id} value={q.id} className="bg-white text-slate-800">[{q.level}] - {q.title}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Star Rating selection */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                Mức độ hài lòng (Đánh giá sao)
              </label>
              <div className="flex gap-2.5 mt-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoveredRating(star)}
                    onMouseLeave={() => setHoveredRating(null)}
                    className="p-1 hover:scale-110 transition-transform cursor-pointer focus:outline-none"
                  >
                    <Star
                      className={`h-8 w-8 ${star <= (hoveredRating ?? rating)
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-300'
                        } transition-colors`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Feedback Content */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                Nội dung ý kiến phản hồi
              </label>
              <textarea
                required
                rows={5}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Cung cấp thông tin chi tiết về thắc mắc hoặc góp ý của bạn để đội ngũ quản trị cải thiện nội dung..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 text-sm focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all resize-none leading-relaxed placeholder-slate-400"
              ></textarea>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-semibold text-sm transition-all shadow-md shadow-teal-600/10 flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
            >
              <Send className="h-4 w-4" /> {isSubmitting ? 'Đang gửi phản hồi...' : 'Gửi phản hồi'}
            </button>
          </form>
        </div>

        {/* Right Column: Feedback History */}
        <div className="space-y-6">
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2 mb-2">
            <Clock className="h-5 w-5 text-teal-600" /> Lịch Sử Phản Hồi
          </h2>

          {isLoadingHistory ? (
            <div className="space-y-4">
              {[1, 2].map(i => (
                <div key={i} className="h-28 bg-white border border-slate-100 rounded-2xl animate-pulse"></div>
              ))}
            </div>
          ) : history.length === 0 ? (
            <div className="bg-white border border-slate-100 shadow-xl shadow-slate-200/50 rounded-3xl p-6 text-center text-xs text-slate-500 leading-relaxed">
              Bạn chưa gửi phản hồi nào lên hệ thống. Lịch sử phản hồi sẽ được lưu trữ tại đây sau khi gửi.
            </div>
          ) : (
            <div className="space-y-4 max-h-[calc(100vh-14rem)] overflow-y-auto pr-1">
              {history.map((item) => {
                const isPending = item.status === 'Pending';

                return (
                  <div
                    key={item.id}
                    className="bg-white border border-slate-100 rounded-2xl p-4 hover:border-slate-200 shadow-md transition-colors space-y-3"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${isPending
                          ? 'bg-amber-50 text-amber-600 border border-amber-100'
                          : 'bg-teal-50 text-teal-600 border border-teal-100'
                        }`}>
                        {isPending ? 'Chờ duyệt' : 'Đã duyệt'}
                      </span>
                      <span className="text-[9px] text-slate-400 font-semibold">
                        {new Date(item.submittedAt).toLocaleDateString('vi-VN')}
                      </span>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <div className="shrink-0 mt-0.5">
                        {getFeedbackTypeIcon(
                          item.subject.startsWith("Đánh giá bài học") ? "LessonRating" :
                            item.subject.startsWith("Đánh giá quiz") ? "QuizRating" :
                              item.subject.startsWith("Đánh giá gợi ý") ? "PathRating" :
                                item.subject.startsWith("Báo cáo nội dung") ? "ConfusingContent" : "GeneralSupport"
                        )}
                      </div>
                      <div className="flex-1">
                        <h4 className="text-xs font-bold text-slate-900 leading-snug">
                          {item.subject}
                        </h4>
                        <div className="flex gap-0.5 mt-1">
                          {[1, 2, 3, 4, 5].map(star => (
                            <Star
                              key={star}
                              className={`h-3 w-3 ${star <= item.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                                }`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100 leading-relaxed">
                      {item.content}
                    </p>

                    {/* Admin response comment */}
                    {!isPending && item.reviewComment && (
                      <div className="bg-teal-50 border border-teal-100 rounded-xl p-3 text-[11px]">
                        <span className="block font-bold text-teal-700">Phản hồi từ Admin:</span>
                        <p className="text-slate-600 mt-1 leading-relaxed">{item.reviewComment}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default Feedback;
