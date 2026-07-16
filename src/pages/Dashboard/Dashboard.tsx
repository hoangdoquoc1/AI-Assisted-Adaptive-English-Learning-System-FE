import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen, Award, Trophy, LineChart,
  ClipboardCheck, Play, Lock, CheckCircle,
  AlertTriangle, ArrowRight, Calendar, Sparkles
} from 'lucide-react';
import apiClient from '../../api/apiClient';
import type { ApiResponse } from '../../types';

interface LessonHistory {
  lessonId: number;
  lessonTitle: string;
  skill: string;
  level: string;
  completedAt: string;
}

interface QuizHistory {
  attemptId: number;
  quizId: number;
  quizTitle: string;
  attemptedAt: string;
  score: number;
  maxScore: number;
  durationMinutes: number;
  isPassed: boolean;
}

interface SkillProgress {
  skill: string;
  averageScore: number;
  correctAnswersCount: number;
  totalQuestionsCount: number;
}

interface ProgressDetails {
  userId: number;
  learnerProfileId: number;
  lessonsCompleted: number;
  totalLessons: number;
  overallCompletionRate: number;
  quizzesDone: number;
  quizzesPassed: number;
  averageQuizScore: number;
  quizHistory: QuizHistory[];
  skillProgress: SkillProgress[];
  lessonHistory: LessonHistory[];
}

interface LearningPathItem {
  id: number;
  lessonId: number;
  lessonTitle: string;
  sequenceOrder: number;
  status: 'Completed' | 'InProgress' | 'Locked';
}

interface LearningPath {
  pathId: number;
  learnerId: number;
  status: string;
  items: LearningPathItem[];
}

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : { username: 'Học viên', role: 'Learner' };

  // Component states
  const [progress, setProgress] = useState<ProgressDetails | null>(null);
  const [learningPath, setLearningPath] = useState<LearningPath | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchDashboardData = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    setErrorMsg(null);
    try {
      const progressRes = await apiClient.get<ApiResponse<ProgressDetails>>('/progress/details');

      if (progressRes.data.success && progressRes.data.data) {
        const progressData = progressRes.data.data;
        setProgress(progressData);

        const learnerId = progressData.learnerProfileId;
        const pathRes = await apiClient.get<ApiResponse<LearningPath>>(`/learningpaths/${learnerId}`);

        if (pathRes.data.success && pathRes.data.data) {
          setLearningPath(pathRes.data.data);
        }
      } else {
        setErrorMsg(progressRes.data.message || 'Không thể tải dữ liệu tiến trình học tập.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Không thể kết nối đến máy chủ API cổng 5292.');
    } finally {
      if (showLoading) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData(true);
  }, [fetchDashboardData]);

  useEffect(() => {
    const handleCrudUpdate = (e: Event) => {
      const customEvent = e as CustomEvent;
      const { entity } = customEvent.detail || {};
      if (entity === 'Lesson') {
        fetchDashboardData(false);
      }
    };
    window.addEventListener('crud:update', handleCrudUpdate);
    return () => window.removeEventListener('crud:update', handleCrudUpdate);
  }, [fetchDashboardData]);

  const getSkillLabel = (skill: string) => {
    switch (skill.toUpperCase()) {
      case 'GRAMMAR': return 'Ngữ pháp';
      case 'VOCABULARY':
      case 'VOCAB': return 'Từ vựng';
      case 'READING': return 'Đọc hiểu';
      default: return skill;
    }
  };

  // Custom SVG Radar Chart styled to match Teal/Slate system
  const renderRadarChart = (skills: SkillProgress[]) => {
    if (!skills || skills.length === 0) return null;

    const targetSkills = ['Grammar', 'Vocabulary', 'Reading'];
    const skillScores = targetSkills.map(ts => {
      const match = skills.find(s => s.skill.toUpperCase() === ts.toUpperCase() || (ts === 'Vocabulary' && s.skill.toUpperCase() === 'VOCAB'));
      return {
        name: getSkillLabel(ts),
        score: match ? match.averageScore : 0
      };
    });

    const center = 100;
    const maxRadius = 70;
    const totalSides = targetSkills.length;

    // Draw background pentagons
    const bgPentagons = [0.2, 0.4, 0.6, 0.8, 1].map((scale, index) => {
      const points = Array.from({ length: totalSides }).map((_, i) => {
        const angle = (i * 2 * Math.PI) / totalSides - Math.PI / 2;
        const x = center + maxRadius * scale * Math.cos(angle);
        const y = center + maxRadius * scale * Math.sin(angle);
        return `${x},${y}`;
      }).join(' ');

      return (
        <polygon
          key={index}
          points={points}
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="1"
        />
      );
    });

    // Draw axis lines and text labels
    const axisLines: React.ReactNode[] = [];
    const textLabels: React.ReactNode[] = [];

    Array.from({ length: totalSides }).map((_, i) => {
      const angle = (i * 2 * Math.PI) / totalSides - Math.PI / 2;
      const endX = center + maxRadius * Math.cos(angle);
      const endY = center + maxRadius * Math.sin(angle);

      axisLines.push(
        <line
          key={`axis-${i}`}
          x1={center}
          y1={center}
          x2={endX}
          y2={endY}
          stroke="#E2E8F0"
          strokeWidth="1"
        />
      );

      const labelDistance = 88;
      const textX = center + labelDistance * Math.cos(angle);
      const textY = center + labelDistance * Math.sin(angle) + 4;
      let textAnchor: "middle" | "start" | "end" = "middle";
      if (Math.cos(angle) > 0.1) textAnchor = "start";
      else if (Math.cos(angle) < -0.1) textAnchor = "end";

      textLabels.push(
        <text
          key={`label-${i}`}
          x={textX}
          y={textY}
          fill="#64748B"
          fontSize="10"
          fontWeight="600"
          textAnchor={textAnchor}
        >
          {skillScores[i].name}
        </text>
      );
    });

    // Compute polygon coordinates for scores
    const scorePoints = skillScores.map((ss, i) => {
      const angle = (i * 2 * Math.PI) / totalSides - Math.PI / 2;
      const valRadius = maxRadius * (ss.score / 100);
      const x = center + valRadius * Math.cos(angle);
      const y = center + valRadius * Math.sin(angle);
      return `${x},${y}`;
    }).join(' ');

    return (
      <div className="flex flex-col items-center justify-center py-4">
        <svg viewBox="0 0 200 200" className="w-48 h-48">
          {bgPentagons}
          {axisLines}
          <polygon
            points={scorePoints}
            fill="rgba(13, 148, 136, 0.15)"
            stroke="#0d9488"
            strokeWidth="2"
          />
          {skillScores.map((ss, i) => {
            const angle = (i * 2 * Math.PI) / totalSides - Math.PI / 2;
            const valRadius = maxRadius * (ss.score / 100);
            const x = center + valRadius * Math.cos(angle);
            const y = center + valRadius * Math.sin(angle);
            return (
              <circle
                key={`point-${i}`}
                cx={x}
                cy={y}
                r="3"
                fill="#0d9488"
              />
            );
          })}
          {textLabels}
        </svg>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="p-6 md:p-8 space-y-6">
        <div className="h-12 w-64 bg-slate-100 animate-pulse rounded-xl"></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-28 bg-slate-100 animate-pulse rounded-2xl col-span-1"></div>
          <div className="h-28 bg-slate-100 animate-pulse rounded-2xl col-span-1"></div>
          <div className="h-28 bg-slate-100 animate-pulse rounded-2xl col-span-1"></div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="h-96 bg-slate-100 animate-pulse rounded-3xl lg:col-span-2"></div>
          <div className="h-96 bg-slate-100 animate-pulse rounded-3xl lg:col-span-1"></div>
        </div>
      </div>
    );
  }

  if (errorMsg || !progress) {
    return (
      <div className="p-6 md:p-12 flex items-center justify-center min-h-[calc(100vh-8rem)]">
        <div className="max-w-md w-full bg-white border border-slate-100 rounded-3xl p-8 text-center shadow-xl shadow-slate-200/50">
          <div className="mx-auto w-16 h-16 bg-red-50 text-red-550 border border-red-100 rounded-2xl flex items-center justify-center mb-6">
            <AlertTriangle className="h-8 w-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Tải dữ liệu thất bại</h2>
          <p className="text-slate-500 text-sm mt-2">{errorMsg || 'Đã xảy ra lỗi không xác định.'}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl text-xs hover:shadow-md transition-all active:scale-[0.98] cursor-pointer"
          >
            Tải lại trang
          </button>
        </div>
      </div>
    );
  }

  const allowedSkills = ['GRAMMAR', 'VOCABULARY', 'VOCAB', 'READING'];
  const weakSkills = progress.skillProgress.filter(s =>
    allowedSkills.includes(s.skill.toUpperCase()) && s.averageScore < 50
  );

  const activeLesson = learningPath?.items.find(item => item.status === 'InProgress');
  const isNewUser = progress.lessonsCompleted === 0 && progress.quizzesDone === 0;

  const calculateStreak = (lessons: any[] = [], quizzes: any[] = []) => {
    const dates = new Set<string>();
    lessons.forEach(h => {
      if (h.completedAt) {
        dates.add(new Date(h.completedAt).toLocaleDateString('en-CA'));
      }
    });
    quizzes.forEach(h => {
      if (h.attemptedAt) {
        dates.add(new Date(h.attemptedAt).toLocaleDateString('en-CA'));
      }
    });

    if (dates.size === 0) return 0;

    const sortedDates = Array.from(dates).sort((a, b) => b.localeCompare(a));
    const todayStr = new Date().toLocaleDateString('en-CA');
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toLocaleDateString('en-CA');

    if (sortedDates[0] !== todayStr && sortedDates[0] !== yesterdayStr) {
      return 0;
    }

    let streak = 0;
    let checkDate = new Date(sortedDates[0]);

    while (true) {
      const checkStr = checkDate.toLocaleDateString('en-CA');
      if (dates.has(checkStr)) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    return streak;
  };

  const streakDays = calculateStreak(progress.lessonHistory || [], progress.quizHistory || []);

  return (
    <div className="p-6 md:p-10 space-y-8 max-w-7xl mx-auto text-slate-900">
      {/* Hero Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-200 pb-8">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight flex items-center gap-2 text-slate-900">
            {isNewUser ? 'Chào mừng bạn,' : 'Chào mừng trở lại,'} {user.username}! <Sparkles className="h-6 w-6 text-teal-600 animate-pulse" />
          </h1>
          <p className="text-slate-500 mt-1.5 text-sm">
            Chúc một ngày tốt lành. Hệ thống đã cập nhật lộ trình thích ứng mới nhất dành riêng cho bạn.
          </p>
        </div>
        <div className="flex items-center gap-3 bg-white border border-slate-100 px-5 py-3 rounded-2xl shadow-lg shadow-slate-200/50">
          <Trophy className="h-5 w-5 text-teal-650" />
          <div>
            <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Hoàn thành lộ trình</span>
            <span className="text-xl font-bold text-teal-650 font-mono">{progress.overallCompletionRate}%</span>
          </div>
        </div>
      </div>

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white border border-slate-100 p-6 rounded-2xl flex items-center justify-between shadow-lg shadow-slate-200/30">
          <div>
            <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Bài học hoàn thành</span>
            <span className="block text-2xl font-bold mt-1 font-mono text-teal-600">{progress.lessonsCompleted}</span>
            <span className="block text-xs text-slate-400 mt-0.5">/ {progress.totalLessons} bài học chặng</span>
          </div>
          <div className="p-3 bg-teal-50 text-teal-600 rounded-xl border border-teal-100">
            <BookOpen className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-white border border-slate-100 p-6 rounded-2xl flex items-center justify-between shadow-lg shadow-slate-200/30">
          <div>
            <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Bài thi Quiz đã làm</span>
            <span className="block text-2xl font-bold mt-1 font-mono text-slate-800">{progress.quizzesDone}</span>
            <span className="block text-xs text-slate-400 mt-0.5">Đạt yêu cầu: {progress.quizzesPassed}</span>
          </div>
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl border border-indigo-100">
            <ClipboardCheck className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-white border border-slate-100 p-6 rounded-2xl flex items-center justify-between shadow-lg shadow-slate-200/30">
          <div>
            <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Điểm Quiz Trung Bình</span>
            <span className="block text-2xl font-bold mt-1 font-mono text-slate-800">{(progress.averageQuizScore / 10).toFixed(1)}</span>
            <span className="block text-xs text-slate-400 mt-0.5">Trên thang điểm 10.0</span>
          </div>
          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl border border-amber-100">
            <Award className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-white border border-slate-100 p-6 rounded-2xl flex items-center justify-between shadow-lg shadow-slate-200/30">
          <div>
            <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Chuỗi tích luỹ</span>
            <span className="block text-2xl font-bold mt-1 font-mono text-slate-800">{streakDays} ngày</span>
            <span className="block text-xs text-slate-400 mt-0.5">Duy trì học tập liên tiếp</span>
          </div>
          <div className="p-3 bg-teal-50 text-teal-600 rounded-xl border border-teal-100">
            <Trophy className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Main Bento Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Recommended Learning Path Widget */}
          <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xl shadow-slate-200/50 relative overflow-hidden">
            <div className="absolute top-0 left-0 h-[3px] w-full bg-gradient-to-r from-teal-500 to-emerald-600"></div>

            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-teal-600" /> Lộ Trình Bài Học Cá Nhân Hoá
              </h2>
              <button
                onClick={() => navigate('/learning-paths')}
                className="text-xs text-teal-650 font-bold flex items-center gap-1 hover:text-teal-700 transition-colors duration-200 cursor-pointer"
              >
                Chi tiết lộ trình <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            {activeLesson ? (
              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200/60 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-teal-55 text-teal-600 border border-teal-100">
                      Đang thực hiện
                    </span>
                    <span className="text-xs text-slate-400 font-semibold">Bài thứ {activeLesson.sequenceOrder}</span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{activeLesson.lessonTitle}</h3>
                  <p className="text-xs text-slate-500">Hoàn thành bài học này để AI tự động mở khoá nội dung tiếp theo.</p>
                </div>
                <button
                  onClick={() => navigate(`/lessons/${activeLesson.lessonId}`)}
                  className="flex items-center justify-center gap-2 px-6 py-3 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-xl text-sm transition-all duration-200 hover:shadow-lg hover:shadow-teal-600/10 active:scale-[0.98] w-full md:w-auto shrink-0 shadow-md cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-white text-white" /> Học ngay
                </button>
              </div>
            ) : (
              <div className="py-10 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl text-sm">
                Bạn đã hoàn thành toàn bộ lộ trình bài học đề xuất! Hãy đợi hệ thống đánh giá thêm.
              </div>
            )}

            {/* Quick mini timeline */}
            {learningPath && learningPath.items && (
              <div className="mt-6 pt-6 border-t border-slate-100">
                <h4 className="text-xs font-bold text-slate-400 mb-4 uppercase tracking-wider">Chuỗi đề xuất tiếp theo</h4>
                <div className="flex items-center gap-2 overflow-x-auto pb-2">
                  {learningPath.items.slice(0, 5).map((item, idx) => (
                    <div
                      key={idx}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs shrink-0 ${item.status === 'Completed'
                          ? 'bg-teal-50/50 border-teal-100 text-teal-700 font-medium'
                          : item.status === 'InProgress'
                            ? 'bg-teal-50 border-teal-500/40 text-teal-700 font-bold ring-1 ring-teal-55/35'
                            : 'bg-slate-50 border-slate-200 text-slate-400'
                        }`}
                    >
                      {item.status === 'Completed' ? (
                        <CheckCircle className="h-3.5 w-3.5" />
                      ) : item.status === 'InProgress' ? (
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-500"></span>
                        </span>
                      ) : (
                        <Lock className="h-3 w-3" />
                      )}
                      <span className="truncate max-w-[120px]">{item.lessonTitle}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-8">
          {/* Skill Matrix & Weakness Box */}
          <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xl shadow-slate-200/50 flex flex-col justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                <LineChart className="h-5 w-5 text-teal-650" /> Biểu Đồ Kỹ Năng
              </h2>
              {renderRadarChart(progress.skillProgress)}
            </div>

            {weakSkills.length > 0 && (
              <div className="mt-4 p-4 bg-red-50/50 border border-red-100 rounded-2xl flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-red-550 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-red-650 uppercase tracking-wider">Cảnh báo điểm yếu</h4>
                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                    Bạn có {weakSkills.length} kỹ năng ({weakSkills.map(s => getSkillLabel(s.skill)).join(', ')}) dưới 50%. Hãy tập trung ôn lại các bài tập được đề xuất.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Activity Logs (Quiz & Lesson history) */}
          <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xl shadow-slate-200/50">
            <h2 className="text-lg font-bold text-slate-900 mb-5 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-teal-650" /> Lịch Sử Học Tập
            </h2>

            {progress.lessonHistory.length === 0 && progress.quizHistory.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                Chưa ghi nhận hoạt động học tập nào.
              </div>
            ) : (
              <div className="space-y-4">
                {progress.lessonHistory.slice(0, 3).map((lh, idx) => (
                  <div key={`lesson-${idx}`} className="flex justify-between items-start gap-4 p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <div>
                      <span className="block text-[8px] font-bold text-slate-450 uppercase tracking-wider">Bài học hoàn thành</span>
                      <h4 className="text-xs font-bold text-slate-800 mt-0.5">{lh.lessonTitle}</h4>
                      <span className="text-[10px] text-slate-500">{getSkillLabel(lh.skill)} • Cấp độ {lh.level}</span>
                    </div>
                    <span className="text-[9px] font-mono text-slate-400 shrink-0 mt-0.5">
                      {new Date(lh.completedAt).toLocaleDateString('vi-VN')}
                    </span>
                  </div>
                ))}

                {progress.quizHistory.slice(0, 2).map((qh, idx) => (
                  <div key={`quiz-${idx}`} className="flex justify-between items-start gap-4 p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <div>
                      <span className="block text-[8px] font-bold text-slate-450 uppercase tracking-wider">Bài thi trắc nghiệm</span>
                      <h4 className="text-xs font-bold text-slate-800 mt-0.5">{qh.quizTitle}</h4>
                      <span className="text-[10px] text-slate-500 font-mono">Điểm: {qh.score / 10} / {qh.maxScore}</span>
                    </div>
                    <span className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded shrink-0 mt-0.5 border ${qh.isPassed ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-red-50 text-red-655 border-red-100'
                      }`}>
                      {qh.isPassed ? 'ĐẠT' : 'CHƯA ĐẠT'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
