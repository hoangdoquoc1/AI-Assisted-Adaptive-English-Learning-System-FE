import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, BarChart2, Award,
  TrendingUp, AlertTriangle, BookOpen, Brain,
  Calendar, Clock, CheckSquare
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

const Progress: React.FC = () => {
  const navigate = useNavigate();

  const [details, setDetails] = useState<ProgressDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setErrorMsg(null);
      try {
        const res = await apiClient.get<ApiResponse<ProgressDetails>>('/progress/details');
        if (res.data.success && res.data.data) {
          setDetails(res.data.data);
        } else {
          setErrorMsg(res.data.message || 'Không thể tải dữ liệu tiến trình.');
        }
      } catch (err) {
        console.error(err);
        setErrorMsg('Không thể kết nối đến máy chủ để tải dữ liệu tiến trình.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const getSkillLabel = (skill: string) => {
    switch (skill.toUpperCase()) {
      case 'GRAMMAR': return 'Ngữ pháp';
      case 'VOCABULARY':
      case 'VOCAB': return 'Từ vựng';
      case 'READING': return 'Đọc hiểu';
      default: return skill;
    }
  };

  const getSkillColor = (skill: string) => {
    switch (skill.toUpperCase()) {
      case 'GRAMMAR': return 'from-teal-400 to-teal-600 bg-teal-50 border-teal-100 text-teal-700';
      case 'VOCABULARIES':
      case 'VOCABULARY':
      case 'VOCAB': return 'from-pink-400 to-pink-650 bg-pink-50 border-pink-100 text-pink-700';
      case 'READING': return 'from-indigo-400 to-indigo-600 bg-indigo-50 border-indigo-100 text-indigo-700';
      default: return 'from-slate-400 to-slate-650 bg-slate-50 border-slate-200 text-slate-700';
    }
  };

  const getLevelLabel = (lvl: string) => {
    switch (lvl.toUpperCase()) {
      case 'CHƯA CÓ CẤP ĐỘ': return 'Chưa có cấp độ';
      case 'A1': return 'A1 Starter';
      case 'A2': return 'A2 Elementary';
      case 'B1': return 'B1 Intermediate';
      case 'B2': return 'B2 Upper-Intermediate';
      case 'C1': return 'C1 Advanced';
      case 'C2': return 'C2 Proficient';
      default: return lvl;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-slate-50 p-6 flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  if (errorMsg || !details) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-slate-50 p-6 md:p-12 flex items-center justify-center">
        <div className="max-w-md w-full bg-white border border-slate-100 rounded-3xl p-8 text-center shadow-xl shadow-slate-200/50">
          <div className="mx-auto w-16 h-16 bg-red-50 text-red-500 border border-red-100 rounded-2xl flex items-center justify-center mb-6">
            <AlertTriangle className="h-8 w-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Đã xảy ra lỗi</h2>
          <p className="text-slate-550 text-sm mt-2">{errorMsg || 'Không thể tải báo cáo tiến độ.'}</p>
          <button
            onClick={() => navigate('/dashboard')}
            className="mt-6 px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all duration-200 active:scale-[0.99] cursor-pointer"
          >
            Quay lại Bảng điều khiển
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 p-6 md:p-12 relative font-sans text-slate-900">
      <div className="max-w-6xl mx-auto">
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900 transition-colors duration-200 mb-8 cursor-pointer active:scale-[0.99]"
        >
          <ArrowLeft className="h-4 w-4" /> Quay lại Bảng điều khiển
        </button>

        {/* Heading */}
        <div className="flex items-center gap-4 mb-10">
          <div className="p-4 bg-teal-50 text-teal-600 rounded-2xl border border-teal-100">
            <BarChart2 className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Báo Cáo Tiến Độ Học Tập
            </h1>
            <p className="text-slate-500 mt-1">Phân tích thống kê kết quả học tập, điểm thi theo kỹ năng và lịch sử hoạt động.</p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          <div className="bg-white border border-slate-100 p-6 rounded-3xl flex items-center justify-between shadow-xl shadow-slate-200/50 hover:border-slate-200 transition-all">
            <div>
              <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Bài học hoàn thành</span>
              <span className="block text-2xl font-black text-slate-900 mt-1">{details.lessonsCompleted}</span>
              <span className="block text-xs text-slate-400 mt-0.5">/ {details.totalLessons} bài học</span>
            </div>
            <div className="p-4 bg-teal-50 text-teal-650 rounded-2xl border border-teal-100">
              <BookOpen className="h-6 w-6" />
            </div>
          </div>

          <div className="bg-white border border-slate-100 p-6 rounded-3xl flex items-center justify-between shadow-xl shadow-slate-200/50 hover:border-slate-200 transition-all">
            <div>
              <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Số quiz đã làm</span>
              <span className="block text-2xl font-black text-slate-900 mt-1">{details.quizzesDone}</span>
              <span className="block text-xs text-slate-400 mt-0.5">Vượt qua: {details.quizzesPassed}</span>
            </div>
            <div className="p-4 bg-pink-50 text-pink-650 rounded-2xl border border-pink-100">
              <Brain className="h-6 w-6" />
            </div>
          </div>

          <div className="bg-white border border-slate-100 p-6 rounded-3xl flex items-center justify-between shadow-xl shadow-slate-200/50 hover:border-slate-200 transition-all">
            <div>
              <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Điểm trung bình</span>
              <span className="block text-2xl font-black text-slate-900 mt-1">{(details.averageQuizScore / 10).toFixed(1)} <span className="text-xs font-normal text-slate-400">/ 10</span></span>
              <span className="block text-xs text-slate-400 mt-0.5">Hiệu suất trắc nghiệm</span>
            </div>
            <div className="p-4 bg-amber-50 text-amber-650 rounded-2xl border border-amber-100">
              <Award className="h-6 w-6" />
            </div>
          </div>

          <div className="bg-white border border-slate-100 p-6 rounded-3xl flex items-center justify-between shadow-xl shadow-slate-200/50 hover:border-slate-200 transition-all">
            <div>
              <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Hoàn thành lộ trình</span>
              <span className="block text-2xl font-black text-slate-900 mt-1">{details.overallCompletionRate}%</span>
              <span className="block text-xs text-slate-400 mt-0.5">Tỷ lệ bài học đã hoàn thành</span>
            </div>
            <div className="p-4 bg-indigo-50 text-indigo-650 rounded-2xl border border-indigo-100">
              <TrendingUp className="h-6 w-6" />
            </div>
          </div>
        </div>

        {/* Dashboard Sections Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Skill Performance List */}
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xl shadow-slate-200/50">
              <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                <CheckSquare className="h-5 w-5 text-teal-650" /> Điểm Số Theo Kỹ Năng
              </h2>

              {details.skillProgress.filter(s => ['GRAMMAR', 'VOCABULARY', 'VOCAB', 'READING'].includes(s.skill.toUpperCase())).length === 0 ? (
                <div className="py-10 text-center text-slate-400 text-sm">
                  Chưa có thống kê dữ liệu câu hỏi theo kỹ năng. Hãy hoàn thành các bài quiz.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {details.skillProgress
                    .filter(s => ['GRAMMAR', 'VOCABULARY', 'VOCAB', 'READING'].includes(s.skill.toUpperCase()))
                    .map((skillItem, idx) => {
                      const skillColor = getSkillColor(skillItem.skill);
                      const [gradient, tailInfo] = skillColor.split(' bg-');
                      const [bgStyle, borderAndText] = tailInfo.split(' border-');
                      const [borderStyle, textStyle] = borderAndText.split(' text-');
                      return (
                        <div key={idx} className="bg-slate-50/50 p-5 rounded-2xl border border-slate-200/60 flex flex-col justify-between">
                          <div className="flex justify-between items-start mb-3">
                            <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border bg-${bgStyle} border-${borderStyle} text-${textStyle}`}>
                              {getSkillLabel(skillItem.skill)}
                            </span>
                            <span className="text-lg font-extrabold text-slate-900">
                              {skillItem.averageScore.toFixed(0)}%
                            </span>
                          </div>

                          <div className="space-y-2">
                            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden border border-slate-200/50">
                              <div
                                className={`bg-gradient-to-r ${gradient} h-full rounded-full transition-all duration-500`}
                                style={{ width: `${skillItem.averageScore}%` }}
                              ></div>
                            </div>
                            <span className="block text-[11px] text-slate-500 font-medium">
                              Chính xác: {skillItem.correctAnswersCount} / {skillItem.totalQuestionsCount} câu hỏi
                            </span>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>

            {/* Quiz session logs */}
            <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xl shadow-slate-200/50">
              <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
                <Clock className="h-5 w-5 text-teal-650" /> Lịch Sử Làm Bài Trắc Nghiệm
              </h2>

              {details.quizHistory.length === 0 ? (
                <div className="py-10 text-center text-slate-400 text-sm">
                  Bạn chưa thực hiện bài trắc nghiệm nào.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-450 font-bold uppercase tracking-wider">
                        <th className="pb-3 text-slate-500">Tên bài Quiz</th>
                        <th className="pb-3 text-slate-500">Điểm số</th>
                        <th className="pb-3 text-slate-500 hidden sm:table-cell">Thời gian làm bài</th>
                        <th className="pb-3 text-slate-500">Kết quả</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-150">
                      {details.quizHistory.map((item, idx) => (
                        <tr key={idx} className="group hover:bg-slate-50/40 transition-colors">
                          <td className="py-3.5 font-semibold text-slate-700 group-hover:text-teal-600 transition-colors">
                            {item.quizTitle}
                          </td>
                          <td className="py-3.5 font-bold text-slate-800">
                            {(item.score / 10)} / {item.maxScore}
                          </td>
                          <td className="py-3.5 text-slate-500 hidden sm:table-cell">
                            {new Date(item.attemptedAt).toLocaleDateString('vi-VN')} {new Date(item.attemptedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                          </td>
                          <td className="py-3.5">
                            <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide border ${item.isPassed
                                ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
                                : 'bg-red-50 text-red-655 border-red-100'
                              }`}>
                              {item.isPassed ? 'Đạt' : 'Chưa Đạt'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Lesson history timeline (Right Side) */}
          <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xl shadow-slate-200/50">
            <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-teal-650" /> Lịch Sử Học Bài
            </h2>

            {details.lessonHistory.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-sm">
                Chưa có dữ liệu bài học hoàn thành. Hãy bắt đầu học ngay!
              </div>
            ) : (
              <div className="relative pl-4 border-l border-slate-200 space-y-6 py-2">
                {details.lessonHistory.map((lh, idx) => (
                  <div key={idx} className="relative group">
                    <div className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-teal-500 border-2 border-white shadow-md group-hover:scale-125 transition-transform"></div>

                    <div>
                      <span className="block text-[10px] text-slate-450 font-semibold mb-1">
                        {new Date(lh.completedAt).toLocaleDateString('vi-VN')} {new Date(lh.completedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <h4 className="text-xs font-bold text-slate-800 group-hover:text-teal-600 transition-colors">
                        {lh.lessonTitle}
                      </h4>
                      <div className="flex gap-1.5 mt-2">
                        <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200/80">
                          {getLevelLabel(lh.level)}
                        </span>
                        <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-teal-50 text-teal-600 border border-teal-100/50">
                          {getSkillLabel(lh.skill)}
                        </span>
                      </div>
                    </div>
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

export default Progress;
