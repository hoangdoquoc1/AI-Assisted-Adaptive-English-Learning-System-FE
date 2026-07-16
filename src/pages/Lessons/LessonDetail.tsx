import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Clock, BookOpen, ChevronRight, HelpCircle,
  AlertTriangle, CheckCircle2, Loader2, FileText, Timer, Star, RefreshCw
} from 'lucide-react';
import apiClient from '../../api/apiClient';
import type { ApiResponse } from '../../types';

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface LinkedQuiz {
  id: number;
  title: string;
  timeLimitMinutes?: number;
  maxScore?: number;
}

interface LessonDetailData {
  id: number;
  title: string;
  level: string;
  skillType: string;
  durationMinutes: number;
  xpReward: number;
  contentMarkdown: string;
  vocabulary: { word: string; pos: string; definition: string; example: string }[];
  // Linked quiz — populated if the lesson has a bound quiz
  linkedQuiz?: LinkedQuiz | null;
  linkedQuizId?: number | null;
  linkedQuizTitle?: string | null;
  linkedQuizTimeLimitMinutes?: number | null;
  linkedQuizMaxScore?: number | null;
}

// ─── Helper — resolve the linked quiz data from however the backend sends it ──

const resolveLinkedQuiz = (data: any): LinkedQuiz | null => {
  // Backend may return a nested object OR flat scalar fields
  if (data.linkedQuiz && data.linkedQuiz.id) {
    return {
      id: data.linkedQuiz.id ?? data.linkedQuiz.Id,
      title: data.linkedQuiz.title ?? data.linkedQuiz.Title ?? '',
      timeLimitMinutes: data.linkedQuiz.timeLimitMinutes ?? data.linkedQuiz.TimeLimitMinutes,
      maxScore: data.linkedQuiz.maxScore ?? data.linkedQuiz.MaxScore,
    };
  }
  // Flat scalar fallback
  const quizId = data.linkedQuizId ?? data.LinkedQuizId ?? null;
  if (quizId) {
    return {
      id: quizId,
      title: data.linkedQuizTitle ?? data.LinkedQuizTitle ?? `Bộ đề #${quizId}`,
      timeLimitMinutes: data.linkedQuizTimeLimitMinutes ?? data.LinkedQuizTimeLimitMinutes ?? null,
      maxScore: data.linkedQuizMaxScore ?? data.LinkedQuizMaxScore ?? null,
    };
  }
  return null;
};

// ─── Component ────────────────────────────────────────────────────────────────

const LessonDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [lesson, setLesson] = useState<LessonDetailData | null>(null);
  const [linkedQuiz, setLinkedQuiz] = useState<LinkedQuiz | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isCompleted, setIsCompleted] = useState(false);
  const [isMarkingComplete, setIsMarkingComplete] = useState(false);

  const [hasQuizAttempted, setHasQuizAttempted] = useState(false);
  const [hasQuizPassed, setHasQuizPassed] = useState(false);
  const [requiresStudyAgain, setRequiresStudyAgain] = useState(false);
  const [isResettingProgress, setIsResettingProgress] = useState(false);

  // ── Study again handler
  const handleStudyAgain = async () => {
    if (!id || isResettingProgress) return;
    setIsResettingProgress(true);
    try {
      const res = await apiClient.post<{ success: boolean; message?: string }>(
        `/lessons/${id}/study-again`,
        {}
      );
      if (res.data.success || res.status === 200) {
        setIsCompleted(false);
        setRequiresStudyAgain(false);
        // Broadcast so progress widgets elsewhere can refresh
        window.dispatchEvent(new CustomEvent('lesson:completed', { detail: { lessonId: id } }));
        alert("📖 Bạn đã bắt đầu học lại. Hãy đọc lý thuyết bài học và nhấn 'Đánh dấu hoàn thành' khi sẵn sàng kiểm tra.");
      }
    } catch {
      alert("Lỗi khi reset tiến trình học tập.");
    } finally {
      setIsResettingProgress(false);
    }
  };

  // ── Mark complete handler
  const handleCompleteClick = async () => {
    if (isCompleted || isMarkingComplete || !id) return;
    setIsMarkingComplete(true);
    try {
      const res = await apiClient.post<{ success: boolean; message?: string }>(
        `/lessons/${id}/complete`,
        {}
      );
      if (res.data.success || res.status === 200) {
        setIsCompleted(true);
        // Broadcast so progress widgets elsewhere can refresh
        window.dispatchEvent(new CustomEvent('lesson:completed', { detail: { lessonId: id } }));
        alert("🎯 Chúc mừng! Tiến độ bài học đã được ghi nhận vào tài khoản của bạn.");
      }
    } catch {
      alert("Lỗi lưu tiến độ bài học.");
    } finally {
      setIsMarkingComplete(false);
    }
  };

  // ── Fetch lesson
  useEffect(() => {
    if (!id) return;
    setIsLoading(true);
    setErrorMsg(null);
    apiClient.get<ApiResponse<any>>(`/lessons/${id}`)
      .then((res) => {
        const raw = res.data?.data ?? res.data;
        if (raw) {
          const duration = raw.durationMinutes ?? raw.DurationMinutes ?? raw.durationInMinutes ?? raw.DurationInMinutes ?? 0;
          setLesson({
            id: raw.id ?? raw.Id,
            title: raw.title ?? raw.Title ?? '',
            level: raw.level ?? raw.Level ?? '',
            skillType: raw.skillType ?? raw.SkillType ?? raw.skill ?? raw.Skill ?? '',
            durationMinutes: duration,
            xpReward: raw.xpReward ?? raw.XpReward ?? (duration * 10),
            contentMarkdown: raw.contentMarkdown ?? raw.ContentMarkdown ?? raw.content ?? raw.Content ?? '',
            vocabulary: raw.vocabulary ?? raw.Vocabulary ?? [],
          });
          setLinkedQuiz(resolveLinkedQuiz(raw));
          setIsCompleted(raw.isCompleted ?? raw.IsCompleted ?? false);
          setHasQuizAttempted(raw.hasQuizAttempted ?? false);
          setHasQuizPassed(raw.hasQuizPassed ?? false);
          setRequiresStudyAgain(raw.requiresStudyAgain ?? false);
        } else {
          setErrorMsg(res.data.message || 'Không tìm thấy nội dung bài học.');
        }
      })
      .catch(() => {
        setErrorMsg('Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối mạng.');
      })
      .finally(() => setIsLoading(false));
  }, [id]);

  // ── Loading state
  if (isLoading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-slate-50 p-6 md:p-12 flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-teal-605 border-teal-600" />
      </div>
    );
  }

  // ── Error state
  if (errorMsg || !lesson) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-slate-50 p-6 md:p-12 flex items-center justify-center">
        <div className="max-w-md w-full bg-white border border-slate-100 shadow-xl shadow-slate-200/50 rounded-3xl p-8 text-center">
          <div className="mx-auto w-16 h-16 bg-red-50 text-red-655 border border-red-100 rounded-2xl flex items-center justify-center mb-6">
            <AlertTriangle className="h-8 w-8 text-red-505 text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Đã xảy ra lỗi</h2>
          <p className="text-slate-505 text-slate-500 text-sm mt-2">{errorMsg || 'Không tìm thấy nội dung bài học yêu cầu.'}</p>
          <button
            onClick={() => navigate('/lessons')}
            className="mt-6 px-6 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer hover:border-slate-350"
          >
            Quay lại Kho bài học
          </button>
        </div>
      </div>
    );
  }

  // ── Quiz Redirect Handler
  const goToLessonQuiz = () => {
    if (!isCompleted) {
      alert("⚠️ Bạn phải nhấn 'Đánh dấu hoàn thành' đọc xong lý thuyết bài học này trước mới được phép mở khóa làm bài tập trắc nghiệm!");
      return;
    }
    const targetQuizId = linkedQuiz?.id || lesson?.id;
    if (!targetQuizId) {
      alert("⚠️ Bài học này hiện chưa được cấu hình bài tập đi kèm.");
      return;
    }
    navigate(`/quizzes/attempt/${targetQuizId}`);
  };

  // ── Render
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 p-6 md:p-12 relative font-sans">
      <div className="max-w-4xl mx-auto">

        {/* Back navigation */}
        <button
          onClick={() => navigate('/lessons')}
          className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 transition-colors mb-8 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" /> Quay lại Kho bài học
        </button>

        {/* ── Lesson Title Card ── */}
        <div className="bg-white border border-slate-100 rounded-3xl p-6 md:p-8 mb-8 shadow-xl shadow-slate-200/50">
          <div className="flex flex-wrap gap-2 items-center mb-4">
            <span className="px-2.5 py-0.5 rounded text-xs font-extrabold bg-teal-50 border border-teal-100 text-teal-600 uppercase">
              {lesson?.level}
            </span>
            <span className="px-2.5 py-0.5 rounded text-xs font-extrabold bg-slate-100 border border-slate-200 text-slate-600 uppercase">
              {lesson?.skillType === 'Grammar' ? 'Ngữ pháp'
                : lesson?.skillType === 'Vocabulary' ? 'Từ vựng'
                  : 'Đọc hiểu'}
            </span>
          </div>

          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 mb-4">{lesson?.title}</h1>

          <div className="flex items-center gap-6 text-xs text-slate-500 font-semibold border-t border-slate-100 pt-4">
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-slate-400" /> Thời lượng: {lesson?.durationMinutes} phút
            </span>
          </div>
        </div>

        {/* ── Lesson Body Content ── */}
        <div className="bg-white border border-slate-100 rounded-3xl p-6 md:p-8 space-y-8 mb-8 shadow-xl shadow-slate-200/50">
          <h2 className="text-xl font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-teal-600" /> Nội Dung Lý Thuyết
          </h2>
          <div className="prose max-w-none text-slate-700 leading-relaxed text-sm md:text-base space-y-4 whitespace-pre-line">
            {lesson?.contentMarkdown}
          </div>
        </div>

        {/* ── Vocabulary Grid ── */}
        {lesson?.vocabulary && lesson.vocabulary.length > 0 && (
          <div className="bg-white border border-slate-100 rounded-3xl p-6 md:p-8 mb-8 shadow-xl shadow-slate-200/50">
            <h2 className="text-xl font-bold text-slate-900 border-b border-slate-100 pb-3 mb-6 flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-teal-600" /> Từ Vựng Tiêu Điểm
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {lesson.vocabulary.map((vocab, idx) => (
                <div key={idx} className="bg-slate-50/50 border border-slate-150 rounded-2xl p-5 hover:border-slate-200 transition-colors">
                  <span className="text-lg font-bold text-teal-600">{vocab.word}</span>
                  <span className="text-[10px] uppercase font-bold text-slate-400 ml-1.5 font-mono">({vocab.pos})</span>
                  <p className="text-xs text-slate-650 mt-2 font-medium">{vocab.definition}</p>
                  <p className="text-[11px] text-slate-500 mt-2 italic">Ví dụ: "{vocab.example}"</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Mark Complete CTA ── */}
        <div className="bg-white border border-slate-100 rounded-3xl p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6 mb-6 shadow-xl shadow-slate-200/50">
          <div>
            <h3 className="font-bold text-lg text-slate-900">Bạn đã đọc xong bài học này?</h3>
            <p className="text-sm text-slate-505 text-slate-500 mt-1">
              Đánh dấu hoàn thành để hệ thống ghi nhận tiến độ học tập của bạn.
            </p>
          </div>

          {requiresStudyAgain ? (
            <button
              onClick={handleStudyAgain}
              disabled={isResettingProgress}
              className="flex items-center gap-2 px-8 py-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm transition-all shadow-md shadow-amber-600/10 shrink-0 cursor-pointer active:scale-[0.98]"
            >
              {isResettingProgress
                ? <><Loader2 className="h-4 w-4 animate-spin" /> Đang xử lý...</>
                : <><RefreshCw className="h-4 w-4 animate-spin" /> Học lại lý thuyết</>
              }
            </button>
          ) : isCompleted ? (
            <div className="flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-teal-50 border border-teal-100 text-teal-600 font-bold text-sm shrink-0">
              <CheckCircle2 className="h-5 w-5" />
              ✓ Đã hoàn thành
            </div>
          ) : (
            <button
              onClick={handleCompleteClick}
              disabled={isMarkingComplete}
              className="flex items-center gap-2 px-8 py-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm transition-all shadow-md shadow-teal-600/10 shrink-0 cursor-pointer active:scale-[0.98]"
            >
              {isMarkingComplete
                ? <><Loader2 className="h-4 w-4 animate-spin" /> Đang lưu...</>
                : <><CheckCircle2 className="h-4 w-4" /> Đánh dấu hoàn thành bài học</>
              }
            </button>
          )}
        </div>

        {/* ── Passed Quiz Status (shown instead of quiz taking when passed) ── */}
        {hasQuizPassed && (
          <div className="bg-emerald-50 border border-emerald-100 rounded-3xl p-6 md:p-8 text-emerald-800 shadow-xl shadow-slate-200/50 mb-6 flex items-center gap-3">
            <CheckCircle2 className="h-6 w-6 text-teal-650" />
            <div>
              <h3 className="font-bold text-base text-slate-900">Bài tập hoàn thành</h3>
              <p className="text-xs text-slate-500 mt-0.5">Bạn đã vượt qua bài trắc nghiệm của bài học này và hoàn thành bài học thành công.</p>
            </div>
          </div>
        )}

        {/* ── Linked Quiz Section (conditional — only revealed after completion) ── */}
        {linkedQuiz && !hasQuizPassed && (
          <div
            className={`transition-all duration-500 overflow-hidden ${isCompleted
                ? 'max-h-[400px] opacity-100 mb-6'
                : 'max-h-0 opacity-0 pointer-events-none'
              }`}
          >
            <div className="bg-gradient-to-br from-teal-50/50 via-teal-50/20 to-white border border-teal-100 rounded-3xl p-6 md:p-8 shadow-xl shadow-teal-600/5">
              {/* Header */}
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-extrabold tracking-widest text-teal-600 uppercase bg-teal-100/50 border border-teal-150 px-2.5 py-0.5 rounded-full">
                  Bài kiểm tra đầu ra
                </span>
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 mt-3 mb-4 flex items-center gap-2">
                <FileText className="h-5 w-5 text-teal-600" />
                {linkedQuiz.title}
              </h3>

              {/* Quiz meta */}
              <div className="flex flex-wrap gap-4 mb-6 text-xs font-semibold text-slate-500">
                {linkedQuiz.timeLimitMinutes != null && (
                  <span className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-3 py-1.5">
                    <Timer className="h-3.5 w-3.5 text-teal-500" />
                    Thời gian: <span className="text-slate-800 ml-0.5">{linkedQuiz.timeLimitMinutes} phút</span>
                  </span>
                )}
                {linkedQuiz.maxScore != null && (
                  <span className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-3 py-1.5">
                    <Star className="h-3.5 w-3.5 text-amber-500" />
                    Điểm tối đa: <span className="text-slate-800 ml-0.5">{linkedQuiz.maxScore} điểm</span>
                  </span>
                )}
              </div>

              <p className="text-sm text-slate-500 mb-6">
                Bạn đã hoàn thành lý thuyết. Hãy làm bài kiểm tra để củng cố kiến thức.
              </p>

              {/* CTA */}
              {requiresStudyAgain ? (
                <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 text-amber-700 text-sm flex items-start gap-2.5">
                  <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-amber-600" />
                  <div>
                    <span className="font-bold block text-slate-900">Bạn cần học lại lý thuyết</span>
                    Hãy nhấn nút <span className="font-extrabold text-teal-700">"Học lại lý thuyết"</span> ở phía trên, đọc lại bài học và đánh dấu hoàn thành để có thể làm lại bài kiểm tra.
                  </div>
                </div>
              ) : (
                <button
                  onClick={goToLessonQuiz}
                  className={`flex items-center gap-2 px-8 py-3.5 rounded-xl font-semibold text-sm transition-all shadow-md shadow-teal-600/10 shrink-0 ${isCompleted
                      ? 'bg-teal-600 hover:bg-teal-700 text-white cursor-pointer active:scale-[0.98]'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200 opacity-60'
                    }`}
                >
                  Bắt đầu làm bài trắc nghiệm <ChevronRight className="h-4.5 w-4.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* ── Generic Take Quiz CTA (shown only when lesson has no linked quiz) ── */}
        {!linkedQuiz && !hasQuizPassed && (
          <div className="bg-gradient-to-r from-teal-50 to-teal-100/50 border border-teal-100 rounded-3xl p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl shadow-slate-200/50">
            <div>
              <h3 className="font-bold text-lg text-teal-800">Hoàn thành học lý thuyết?</h3>
              <p className="text-sm text-slate-500 mt-1">Làm bài luyện tập trắc nghiệm đi kèm để hoàn tất bài học.</p>
            </div>
            {requiresStudyAgain ? (
              <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 text-amber-700 text-sm flex items-start gap-2.5">
                <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-amber-600" />
                <div>
                  <span className="font-bold block text-slate-900">Bạn cần học lại lý thuyết</span>
                  Hãy nhấn nút <span className="font-extrabold text-teal-700">"Học lại lý thuyết"</span> ở phía trên để học lại trước khi làm lại trắc nghiệm.
                </div>
              </div>
            ) : (
              <button
                onClick={goToLessonQuiz}
                className={`px-8 py-3.5 rounded-xl font-semibold text-sm transition-all flex items-center gap-1.5 shrink-0 shadow-md ${isCompleted
                    ? 'bg-teal-600 hover:bg-teal-700 text-white shadow-teal-600/10 cursor-pointer active:scale-[0.98]'
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200 opacity-60 shadow-none'
                  }`}
              >
                Làm bài tập trắc nghiệm <ChevronRight className="h-4.5 w-4.5" />
              </button>
            )}
          </div>
        )}

      </div>
    </div>
  );
};

export default LessonDetail;
