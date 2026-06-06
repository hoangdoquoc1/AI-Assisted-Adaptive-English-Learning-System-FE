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
      case 'LISTENING': return 'Nghe hiểu';
      case 'SPEAKING': return 'Nói';
      case 'WRITING': return 'Viết';
      default: return skill;
    }
  };

  const getSkillColor = (skill: string) => {
    switch (skill.toUpperCase()) {
      case 'GRAMMAR': return 'from-purple-500 to-indigo-600 bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'VOCABULARIES':
      case 'VOCABULARY':
      case 'VOCAB': return 'from-pink-500 to-rose-600 bg-pink-500/10 text-pink-400 border-pink-500/20';
      case 'READING': return 'from-emerald-500 to-teal-600 bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'LISTENING': return 'from-cyan-500 to-blue-600 bg-cyan-500/10 text-cyan-400 border-cyan-500/20';
      default: return 'from-slate-500 to-slate-600 bg-slate-500/10 text-slate-400 border-slate-500/20';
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
      <div className="min-h-[calc(100vh-4rem)] bg-slate-950 p-6 flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  if (errorMsg || !details) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-slate-950 p-6 md:p-12 flex items-center justify-center">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center">
          <div className="mx-auto w-16 h-16 bg-red-500/10 text-red-400 border border-red-500/20 rounded-2xl flex items-center justify-center mb-6">
            <AlertTriangle className="h-8 w-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-100">Đã xảy ra lỗi</h2>
          <p className="text-slate-400 text-sm mt-2">{errorMsg || 'Không thể tải báo cáo tiến độ.'}</p>
          <button
            onClick={() => navigate('/dashboard')}
            className="mt-6 px-6 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold transition-all cursor-pointer"
          >
            Quay lại Bảng điều khiển
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-950 p-6 md:p-12 relative font-sans text-slate-250">
      <div className="max-w-6xl mx-auto">
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 text-sm text-slate-400 hover:text-slate-200 transition-colors mb-8 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" /> Quay lại Bảng điều khiển
        </button>

        {/* Heading */}
        <div className="flex items-center gap-4 mb-10">
          <div className="p-4 bg-purple-500/10 text-purple-400 rounded-2xl border border-purple-500/20">
            <BarChart2 className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
              Báo Cáo Tiến Độ Học Tập
            </h1>
            <p className="text-slate-400 mt-1">Phân tích thống kê kết quả học tập, điểm thi theo kỹ năng và lịch sử hoạt động.</p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          <div className="bg-slate-900 border border-slate-850 p-6 rounded-3xl flex items-center justify-between shadow-xl shadow-purple-950/5 hover:border-slate-800 transition-all">
            <div>
              <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Bài học hoàn thành</span>
              <span className="block text-2xl font-black text-slate-100 mt-1">{details.lessonsCompleted}</span>
              <span className="block text-xs text-slate-500 mt-0.5">/ {details.totalLessons} bài học</span>
            </div>
            <div className="p-4 bg-indigo-500/10 text-indigo-400 rounded-2xl border border-indigo-500/20">
              <BookOpen className="h-6 w-6" />
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-850 p-6 rounded-3xl flex items-center justify-between shadow-xl shadow-purple-950/5 hover:border-slate-800 transition-all">
            <div>
              <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Số quiz đã làm</span>
              <span className="block text-2xl font-black text-slate-100 mt-1">{details.quizzesDone}</span>
              <span className="block text-xs text-slate-500 mt-0.5">Vượt qua: {details.quizzesPassed}</span>
            </div>
            <div className="p-4 bg-pink-500/10 text-pink-400 rounded-2xl border border-pink-500/20">
              <Brain className="h-6 w-6" />
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-850 p-6 rounded-3xl flex items-center justify-between shadow-xl shadow-purple-950/5 hover:border-slate-800 transition-all">
            <div>
              <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Điểm trung bình</span>
              <span className="block text-2xl font-black text-slate-100 mt-1">{details.averageQuizScore.toFixed(1)} <span className="text-xs font-normal text-slate-500">/ 10</span></span>
              <span className="block text-xs text-slate-500 mt-0.5">Hiệu suất trắc nghiệm</span>
            </div>
            <div className="p-4 bg-amber-500/10 text-amber-400 rounded-2xl border border-amber-500/20">
              <Award className="h-6 w-6" />
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-850 p-6 rounded-3xl flex items-center justify-between shadow-xl shadow-purple-950/5 hover:border-slate-800 transition-all">
            <div>
              <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Hoàn thành lộ trình</span>
              <span className="block text-2xl font-black text-slate-100 mt-1">{details.overallCompletionRate}%</span>
              <span className="block text-xs text-slate-500 mt-0.5">Tỷ lệ bài học đã hoàn thành</span>
            </div>
            <div className="p-4 bg-cyan-500/10 text-cyan-400 rounded-2xl border border-cyan-500/20">
              <TrendingUp className="h-6 w-6" />
            </div>
          </div>
        </div>

        {/* Dashboard Sections Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Skill Performance List (Left Side - spans 2 columns on large screen) */}
          <div className="lg:col-span-2 space-y-8">
            {/* Điểm theo kỹ năng */}
            <div className="bg-slate-900 border border-slate-850 rounded-3xl p-6 shadow-xl">
              <h2 className="text-lg font-bold text-slate-200 mb-6 flex items-center gap-2">
                <CheckSquare className="h-5 w-5 text-indigo-400" /> Điểm Số Theo Kỹ Năng
              </h2>

              {details.skillProgress.length === 0 ? (
                <div className="py-10 text-center text-slate-500 text-sm">
                  Chưa có thống kê dữ liệu câu hỏi theo kỹ năng. Hãy hoàn thành các bài quiz.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {details.skillProgress.map((skillItem, idx) => {
                    const skillColor = getSkillColor(skillItem.skill);
                    const [gradient, badgeStyle] = skillColor.split(' bg-');
                    return (
                      <div key={idx} className="bg-slate-950/50 p-5 rounded-2xl border border-slate-850 flex flex-col justify-between">
                        <div className="flex justify-between items-start mb-3">
                          <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border bg-${badgeStyle}`}>
                            {getSkillLabel(skillItem.skill)}
                          </span>
                          <span className="text-lg font-extrabold text-slate-100">
                            {skillItem.averageScore.toFixed(0)}%
                          </span>
                        </div>
                        
                        <div className="space-y-2">
                          <div className="w-full bg-slate-900 h-2.5 rounded-full overflow-hidden border border-slate-800">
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

            {/* Lịch sử làm bài */}
            <div className="bg-slate-900 border border-slate-850 rounded-3xl p-6 shadow-xl">
              <h2 className="text-lg font-bold text-slate-200 mb-6 flex items-center gap-2">
                <Clock className="h-5 w-5 text-pink-400" /> Lịch Sử Làm Bài Trắc Nghiệm
              </h2>

              {details.quizHistory.length === 0 ? (
                <div className="py-10 text-center text-slate-500 text-sm">
                  Bạn chưa thực hiện bài trắc nghiệm nào.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-850 text-slate-400 font-bold uppercase tracking-wider">
                        <th className="pb-3 text-slate-400">Tên bài Quiz</th>
                        <th className="pb-3 text-slate-450">Điểm số</th>
                        <th className="pb-3 text-slate-450 hidden sm:table-cell">Thời gian làm bài</th>
                        <th className="pb-3 text-slate-450">Kết quả</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850">
                      {details.quizHistory.map((item, idx) => (
                        <tr key={idx} className="group hover:bg-slate-850/20 transition-colors">
                          <td className="py-3.5 font-semibold text-slate-200 group-hover:text-purple-400 transition-colors">
                            {item.quizTitle}
                          </td>
                          <td className="py-3.5 font-bold text-slate-300">
                            {item.score} / {item.maxScore}
                          </td>
                          <td className="py-3.5 text-slate-400 hidden sm:table-cell">
                            {new Date(item.attemptedAt).toLocaleDateString('vi-VN')} {new Date(item.attemptedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                          </td>
                          <td className="py-3.5">
                            <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide ${
                              item.isPassed 
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                                : 'bg-red-500/10 text-red-400 border border-red-500/20'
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
          <div className="bg-slate-900 border border-slate-850 rounded-3xl p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-200 mb-6 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-emerald-400" /> Lịch Sử Học Bài
            </h2>

            {details.lessonHistory.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-sm">
                Chưa có dữ liệu bài học hoàn thành. Hãy bắt đầu học ngay!
              </div>
            ) : (
              <div className="relative pl-4 border-l border-slate-800 space-y-6 py-2">
                {details.lessonHistory.map((lh, idx) => (
                  <div key={idx} className="relative group">
                    <div className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-slate-900 shadow-md group-hover:scale-125 transition-transform"></div>
                    
                    <div>
                      <span className="block text-[10px] text-slate-500 font-semibold mb-1">
                        {new Date(lh.completedAt).toLocaleDateString('vi-VN')} {new Date(lh.completedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <h4 className="text-xs font-bold text-slate-200 group-hover:text-emerald-400 transition-colors">
                        {lh.lessonTitle}
                      </h4>
                      <div className="flex gap-1.5 mt-2">
                        <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-950 text-slate-400 border border-slate-850">
                          {getLevelLabel(lh.level)}
                        </span>
                        <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-950 text-indigo-400 border border-slate-850">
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
