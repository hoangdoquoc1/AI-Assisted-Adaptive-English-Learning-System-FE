import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Clock, Award, BookOpen, ChevronRight, HelpCircle,
  AlertTriangle, CheckCircle2, Loader2, FileText, Timer, Star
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
      id:               data.linkedQuiz.id              ?? data.linkedQuiz.Id,
      title:            data.linkedQuiz.title           ?? data.linkedQuiz.Title           ?? '',
      timeLimitMinutes: data.linkedQuiz.timeLimitMinutes ?? data.linkedQuiz.TimeLimitMinutes,
      maxScore:         data.linkedQuiz.maxScore         ?? data.linkedQuiz.MaxScore,
    };
  }
  // Flat scalar fallback
  const quizId = data.linkedQuizId ?? data.LinkedQuizId ?? null;
  if (quizId) {
    return {
      id:               quizId,
      title:            data.linkedQuizTitle            ?? data.LinkedQuizTitle            ?? `Bộ đề #${quizId}`,
      timeLimitMinutes: data.linkedQuizTimeLimitMinutes ?? data.LinkedQuizTimeLimitMinutes ?? null,
      maxScore:         data.linkedQuizMaxScore         ?? data.LinkedQuizMaxScore         ?? null,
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
            id:              raw.id              ?? raw.Id,
            title:           raw.title           ?? raw.Title           ?? '',
            level:           raw.level           ?? raw.Level           ?? '',
            skillType:       raw.skillType       ?? raw.SkillType       ?? raw.skill ?? raw.Skill ?? '',
            durationMinutes: duration,
            xpReward:        raw.xpReward        ?? raw.XpReward        ?? (duration * 10),
            contentMarkdown: raw.contentMarkdown ?? raw.ContentMarkdown ?? raw.content ?? raw.Content ?? '',
            vocabulary:      raw.vocabulary      ?? raw.Vocabulary      ?? [],
          });
          setLinkedQuiz(resolveLinkedQuiz(raw));
          setIsCompleted(raw.isCompleted ?? raw.IsCompleted ?? false);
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
      <div className="min-h-[calc(100vh-4rem)] bg-slate-950 p-6 md:p-12 flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-500" />
      </div>
    );
  }

  // ── Error state
  if (errorMsg || !lesson) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-slate-950 p-6 md:p-12 flex items-center justify-center">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center">
          <div className="mx-auto w-16 h-16 bg-red-500/10 text-red-400 border border-red-500/20 rounded-2xl flex items-center justify-center mb-6">
            <AlertTriangle className="h-8 w-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-100">Đã xảy ra lỗi</h2>
          <p className="text-slate-400 text-sm mt-2">{errorMsg || 'Không tìm thấy nội dung bài học yêu cầu.'}</p>
          <button
            onClick={() => navigate('/lessons')}
            className="mt-6 px-6 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold transition-all cursor-pointer"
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
    <div className="min-h-[calc(100vh-4rem)] bg-slate-950 p-6 md:p-12 relative font-sans">
      <div className="max-w-4xl mx-auto">

        {/* Back navigation */}
        <button
          onClick={() => navigate('/lessons')}
          className="flex items-center gap-2 text-sm text-slate-400 hover:text-slate-200 transition-colors mb-8 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" /> Quay lại Kho bài học
        </button>

        {/* ── Lesson Title Card ── */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 mb-8">
          <div className="flex flex-wrap gap-2 items-center mb-4">
            <span className="px-2.5 py-0.5 rounded text-xs font-extrabold bg-purple-550/10 border border-purple-500/25 text-purple-300 uppercase">
              {lesson?.level}
            </span>
            <span className="px-2.5 py-0.5 rounded text-xs font-extrabold bg-blue-550/10 border border-blue-500/25 text-blue-300 uppercase">
              {lesson?.skillType === 'Grammar' ? 'Ngữ pháp'
                : lesson?.skillType === 'Listening' ? 'Nghe hiểu'
                : lesson?.skillType === 'Vocabulary' ? 'Từ vựng'
                : 'Đọc hiểu'}
            </span>
          </div>

          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-100 mb-4">{lesson?.title}</h1>

          <div className="flex items-center gap-6 text-xs text-slate-400 font-semibold border-t border-slate-850 pt-4">
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-slate-500" /> Thời lượng: {lesson?.durationMinutes} phút
            </span>
            <span className="flex items-center gap-1.5 text-amber-500">
              <Award className="h-4 w-4" /> +{lesson?.xpReward} XP tích lũy
            </span>
          </div>
        </div>

        {/* ── Lesson Body Content ── */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 space-y-8 mb-8">
          <h2 className="text-xl font-bold text-slate-150 border-b border-slate-850 pb-3 flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-purple-400" /> Nội Dung Lý Thuyết
          </h2>
          <div className="prose prose-invert max-w-none text-slate-350 leading-relaxed text-sm md:text-base space-y-4 whitespace-pre-line">
            {lesson?.contentMarkdown}
          </div>
        </div>

        {/* ── Vocabulary Grid ── */}
        {lesson?.vocabulary && lesson.vocabulary.length > 0 && (
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 mb-8">
            <h2 className="text-xl font-bold text-slate-150 border-b border-slate-850 pb-3 mb-6 flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-purple-400" /> Từ Vựng Tiêu Điểm
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {lesson.vocabulary.map((vocab, idx) => (
                <div key={idx} className="bg-slate-950 border border-slate-850 rounded-2xl p-5 hover:border-slate-700 transition-colors">
                  <span className="text-lg font-bold text-purple-400">{vocab.word}</span>
                  <span className="text-[10px] uppercase font-bold text-slate-500 ml-1.5 font-mono">({vocab.pos})</span>
                  <p className="text-xs text-slate-350 mt-2 font-medium">{vocab.definition}</p>
                  <p className="text-[11px] text-slate-500 mt-2 italic">Ví dụ: "{vocab.example}"</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Mark Complete CTA ── */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6 mb-6">
          <div>
            <h3 className="font-bold text-lg text-slate-100">Bạn đã đọc xong bài học này?</h3>
            <p className="text-sm text-slate-400 mt-1">
              Đánh dấu hoàn thành để hệ thống ghi nhận tiến độ học tập của bạn.
            </p>
          </div>

          {isCompleted ? (
            <div className="flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-bold text-sm shrink-0">
              <CheckCircle2 className="h-5 w-5" />
              ✓ Đã hoàn thành
            </div>
          ) : (
            <button
              onClick={handleCompleteClick}
              disabled={isMarkingComplete}
              className="flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold text-sm transition-all shadow-lg shadow-emerald-600/20 shrink-0 cursor-pointer"
            >
              {isMarkingComplete
                ? <><Loader2 className="h-4 w-4 animate-spin" /> Đang lưu...</>
                : <><CheckCircle2 className="h-4 w-4" /> Đánh dấu hoàn thành bài học</>
              }
            </button>
          )}
        </div>

        {/* ── Linked Quiz Section (conditional — only revealed after completion) ── */}
        {linkedQuiz && (
          <div
            className={`transition-all duration-500 overflow-hidden ${
              isCompleted
                ? 'max-h-[400px] opacity-100 mb-6'
                : 'max-h-0 opacity-0 pointer-events-none'
            }`}
          >
            <div className="bg-gradient-to-br from-indigo-950/60 via-slate-900 to-slate-900 border border-indigo-500/30 rounded-3xl p-6 md:p-8">
              {/* Header */}
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-extrabold tracking-widest text-indigo-400 uppercase bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-0.5 rounded-full">
                  Bài kiểm tra đầu ra
                </span>
              </div>
              <h3 className="text-xl font-extrabold text-slate-100 mt-3 mb-4 flex items-center gap-2">
                <FileText className="h-5 w-5 text-indigo-400" />
                {linkedQuiz.title}
              </h3>

              {/* Quiz meta */}
              <div className="flex flex-wrap gap-4 mb-6 text-xs font-semibold text-slate-400">
                {linkedQuiz.timeLimitMinutes != null && (
                  <span className="flex items-center gap-1.5 bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5">
                    <Timer className="h-3.5 w-3.5 text-indigo-400" />
                    Thời gian: <span className="text-slate-200 ml-0.5">{linkedQuiz.timeLimitMinutes} phút</span>
                  </span>
                )}
                {linkedQuiz.maxScore != null && (
                  <span className="flex items-center gap-1.5 bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5">
                    <Star className="h-3.5 w-3.5 text-amber-400" />
                    Điểm tối đa: <span className="text-slate-200 ml-0.5">{linkedQuiz.maxScore} điểm</span>
                  </span>
                )}
              </div>

              <p className="text-sm text-slate-400 mb-6">
                Bạn đã hoàn thành lý thuyết. Hãy làm bài kiểm tra để củng cố kiến thức và tích lũy điểm XP.
              </p>

              {/* CTA */}
              <button
                onClick={goToLessonQuiz}
                className={`flex items-center gap-2 px-8 py-3.5 rounded-2xl font-bold text-sm transition-all shadow-lg shadow-indigo-600/20 shrink-0 ${
                  isCompleted 
                    ? 'bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer' 
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700 opacity-60'
                }`}
              >
                Bắt đầu làm bài trắc nghiệm <ChevronRight className="h-4.5 w-4.5" />
              </button>
            </div>
          </div>
        )}

        {/* ── Generic Take Quiz CTA (shown only when lesson has no linked quiz) ── */}
        {!linkedQuiz && (
          <div className="bg-gradient-to-r from-purple-900/40 via-indigo-900/40 to-slate-900 border border-purple-500/20 rounded-3xl p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h3 className="font-bold text-lg text-purple-300">Hoàn thành học lý thuyết?</h3>
              <p className="text-sm text-slate-400 mt-1">Làm bài luyện tập trắc nghiệm đi kèm để lưu trữ điểm XP hoàn tất bài học.</p>
            </div>
            <button
              onClick={goToLessonQuiz}
              className={`px-8 py-3.5 rounded-2xl font-bold text-sm transition-all flex items-center gap-1.5 shrink-0 shadow-lg ${
                isCompleted 
                  ? 'bg-purple-650 hover:bg-purple-600 text-white shadow-purple-600/15 cursor-pointer' 
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700 opacity-60 shadow-none'
              }`}
            >
              Làm bài tập trắc nghiệm <ChevronRight className="h-4.5 w-4.5" />
            </button>
          </div>
        )}

      </div>
    </div>
  );
};

export default LessonDetail;
