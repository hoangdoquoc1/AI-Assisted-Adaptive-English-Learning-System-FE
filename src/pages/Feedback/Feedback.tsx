import React, { useState, useEffect } from 'react';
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
  const fetchHistory = async () => {
    setIsLoadingHistory(true);
    try {
      const response = await apiClient.get<ApiResponse<FeedbackHistoryItem[]>>('/feedback/my');
      if (response.data.success && response.data.data) {
        setHistory(response.data.data);
      }
    } catch (err) {
      console.error('Failed to load feedback history', err);
    } finally {
      setIsLoadingHistory(false);
    }
  };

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
    fetchHistory();
  }, []);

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
      case 'LessonRating': return <BookOpen className="h-5 w-5 text-indigo-400" />;
      case 'QuizRating': return <Brain className="h-5 w-5 text-pink-400" />;
      case 'PathRating': return <RefreshCw className="h-5 w-5 text-amber-400" />;
      case 'ConfusingContent': return <HelpCircle className="h-5 w-5 text-rose-400" />;
      default: return <MessageCircle className="h-5 w-5 text-teal-400" />;
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-950 text-slate-100 p-6 md:p-12 relative font-sans">
      <div className="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Submission Form (Spans 2 columns on large screens) */}
        <div className="lg:col-span-2 space-y-6">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2 text-sm text-slate-400 hover:text-slate-200 transition-colors mb-4 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" /> Quay lại Bảng điều khiển
          </button>

          <div className="flex items-center gap-4 mb-4">
            <div className="p-4 bg-teal-500/10 text-teal-400 rounded-2xl border border-teal-500/20">
              <MessageSquare className="h-8 w-8" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
                Góp Ý & Hỗ Trợ
              </h1>
              <p className="text-slate-400 mt-1">Đánh giá chất lượng và gửi báo cáo nội dung bài học để chúng tôi phục vụ tốt hơn.</p>
            </div>
          </div>

          {submitSuccess && (
            <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-2xl p-4 text-xs font-semibold flex items-center gap-2">
              <CheckCircle className="h-4 w-4 shrink-0" />
              Gửi ý kiến phản hồi thành công! Cảm ơn bạn đã đóng góp để hoàn thiện hệ thống.
            </div>
          )}

          {errorMsg && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 rounded-2xl p-4 text-xs font-semibold flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="bg-slate-900 border border-slate-850 rounded-3xl p-6 md:p-8 space-y-6 shadow-xl">
            {/* Feedback Type Selection */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                Bạn muốn phản hồi về mục nào?
              </label>
              <select
                value={feedbackType}
                onChange={(e) => setFeedbackType(e.target.value)}
                className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-3 text-slate-200 text-sm font-semibold focus:outline-none focus:border-teal-500 transition-colors cursor-pointer"
              >
                <option value="LessonRating">Đánh giá chất lượng bài học</option>
                <option value="QuizRating">Đánh giá chất lượng bài thi (Quiz)</option>
                <option value="PathRating">Đánh giá gợi ý lộ trình học tập từ AI</option>
                <option value="ConfusingContent">Báo cáo nội dung bài học/đáp án khó hiểu</option>
                <option value="GeneralSupport">Đóng góp ý kiến chung khác</option>
              </select>
            </div>

            {/* Dynamic target list selection */}
            {feedbackType === 'LessonRating' && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                  Chọn bài học cần đánh giá
                </label>
                <select
                  required
                  value={selectedTargetId}
                  onChange={(e) => setSelectedTargetId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-3 text-slate-200 text-sm font-semibold focus:outline-none focus:border-teal-500 transition-colors cursor-pointer"
                >
                  <option value="">-- Vui lòng chọn bài học từ danh sách --</option>
                  {lessons.map(l => (
                    <option key={l.id} value={l.id}>[{l.level}] - {l.title}</option>
                  ))}
                </select>
              </div>
            )}

            {feedbackType === 'QuizRating' && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                  Chọn bài Quiz cần đánh giá
                </label>
                <select
                  required
                  value={selectedTargetId}
                  onChange={(e) => setSelectedTargetId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-3 text-slate-200 text-sm font-semibold focus:outline-none focus:border-teal-500 transition-colors cursor-pointer"
                >
                  <option value="">-- Vui lòng chọn bài Quiz từ danh sách --</option>
                  {quizzes.map(q => (
                    <option key={q.id} value={q.id}>[{q.level}] - {q.title}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Star Rating selection */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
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
                      className={`h-8 w-8 ${
                        star <= (hoveredRating ?? rating) 
                          ? 'fill-amber-400 text-amber-400' 
                          : 'text-slate-600'
                      } transition-colors`} 
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Feedback Content */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                Nội dung ý kiến phản hồi
              </label>
              <textarea
                required
                rows={5}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Cung cấp thông tin chi tiết về thắc mắc hoặc góp ý của bạn để đội ngũ quản trị cải thiện nội dung..."
                className="w-full bg-slate-950 border border-slate-850 rounded-xl px-4 py-3 text-slate-100 text-sm focus:outline-none focus:border-teal-500 transition-colors resize-none leading-relaxed"
              ></textarea>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white font-bold text-sm transition-all shadow-lg shadow-teal-600/10 flex items-center justify-center gap-2 cursor-pointer border border-teal-500/20"
            >
              <Send className="h-4 w-4" /> {isSubmitting ? 'Đang gửi phản hồi...' : 'Gửi phản hồi'}
            </button>
          </form>
        </div>

        {/* Right Column: Feedback History */}
        <div className="space-y-6">
          <h2 className="text-xl font-bold text-slate-200 flex items-center gap-2 mb-2">
            <Clock className="h-5 w-5 text-teal-400" /> Lịch Sử Phản Hồi
          </h2>

          {isLoadingHistory ? (
            <div className="space-y-4">
              {[1, 2].map(i => (
                <div key={i} className="h-28 bg-slate-900 border border-slate-850 rounded-2xl animate-pulse"></div>
              ))}
            </div>
          ) : history.length === 0 ? (
            <div className="bg-slate-900 border border-slate-850 rounded-3xl p-6 text-center text-xs text-slate-500 leading-relaxed">
              Bạn chưa gửi phản hồi nào lên hệ thống. Lịch sử phản hồi sẽ được lưu trữ tại đây sau khi gửi.
            </div>
          ) : (
            <div className="space-y-4 max-h-[calc(100vh-14rem)] overflow-y-auto pr-1">
              {history.map((item) => {
                const isPending = item.status === 'Pending';
                
                return (
                  <div 
                    key={item.id} 
                    className="bg-slate-900 border border-slate-850 rounded-2xl p-4 hover:border-slate-800 transition-colors space-y-3"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                        isPending 
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' 
                          : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      }`}>
                        {isPending ? 'Chờ duyệt' : 'Đã duyệt'}
                      </span>
                      <span className="text-[9px] text-slate-550 font-semibold">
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
                        <h4 className="text-xs font-bold text-slate-200 leading-snug">
                          {item.subject}
                        </h4>
                        <div className="flex gap-0.5 mt-1">
                          {[1, 2, 3, 4, 5].map(star => (
                            <Star 
                              key={star} 
                              className={`h-3 w-3 ${
                                star <= item.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-700'
                              }`} 
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-400 leading-relaxed bg-slate-950/40 p-2.5 rounded-lg border border-slate-850">
                      {item.content}
                    </p>

                    {/* Admin response comment */}
                    {!isPending && item.reviewComment && (
                      <div className="bg-teal-950/20 border border-teal-500/10 rounded-xl p-3 text-[11px]">
                        <span className="block font-bold text-teal-400">Phản hồi từ Admin:</span>
                        <p className="text-slate-300 mt-1 leading-relaxed">{item.reviewComment}</p>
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
