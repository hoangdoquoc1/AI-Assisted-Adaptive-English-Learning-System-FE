import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Target, Plus, AlertTriangle, CheckCircle, ArrowLeft, Loader2
} from 'lucide-react';
import apiClient from '../../api/apiClient';
import type { ApiResponse } from '../../types';
import Swal from 'sweetalert2';

interface Goal {
  id: number;
  learnerId: number;
  target: string;
  type: string; // 'LessonCount' | 'QuizScore' | 'StudyTime' | 'StreakDays' | 'CertificateTest'
  progressPercentage: number;
  isCompleted: boolean;
  deadline: string;
}

const Goals: React.FC = () => {
  const navigate = useNavigate();
  const [learnerId, setLearnerId] = useState<number | null>(null);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form states
  const [targetText, setTargetText] = useState('');
  const [goalType, setGoalType] = useState<number>(0); // 0 = LessonCount
  const [deadlineDate, setDeadlineDate] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [updatingGoalId, setUpdatingGoalId] = useState<number | null>(null);

  const fetchGoals = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    setErrorMsg(null);
    try {
      // Fetch progress details to get learnerProfileId
      const progressRes = await apiClient.get<ApiResponse<any>>('/progress/details');
      if (progressRes.data.success && progressRes.data.data) {
        const profileId = progressRes.data.data.learnerProfileId;
        setLearnerId(profileId);
        
        // Fetch goals for learner
        const goalsRes = await apiClient.get<ApiResponse<Goal[]>>(`/goals/${profileId}`);
        if (goalsRes.data.success && goalsRes.data.data) {
          setGoals(goalsRes.data.data);
        }
      } else {
        setErrorMsg(progressRes.data.message || 'Không thể tải thông tin hồ sơ người học.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Không thể kết nối đến máy chủ API để tải danh sách mục tiêu.');
    } finally {
      if (showLoading) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGoals(true);
  }, [fetchGoals]);

  useEffect(() => {
    const handleCrudUpdate = (e: Event) => {
      const customEvent = e as CustomEvent;
      const { entity } = customEvent.detail || {};
      if (entity === 'Goal') {
        fetchGoals(false);
      }
    };
    window.addEventListener('crud:update', handleCrudUpdate);
    return () => window.removeEventListener('crud:update', handleCrudUpdate);
  }, [fetchGoals]);

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!learnerId) return;
    if (!targetText.trim() || !deadlineDate) {
      Swal.fire({
        title: 'Thiếu thông tin!',
        text: 'Vui lòng điền đầy đủ nội dung mục tiêu và ngày hết hạn.',
        icon: 'warning',
        background: '#ffffff',
        color: '#0f172a',
        confirmButtonColor: '#0d9488'
      });
      return;
    }

    setIsCreating(true);
    try {
      const formattedDeadline = new Date(deadlineDate).toISOString();
      const payload = {
        learnerId,
        target: targetText,
        type: Number(goalType),
        deadline: formattedDeadline
      };

      const res = await apiClient.post<ApiResponse<Goal>>('/goals', payload);
      if (res.data.success && res.data.data) {
        setGoals(prev => [res.data.data!, ...prev]);
        setTargetText('');
        setDeadlineDate('');
        Swal.fire({
          title: 'Thành công!',
          text: 'Đã tạo mục tiêu học tập mới.',
          icon: 'success',
          background: '#ffffff',
          color: '#0f172a',
          confirmButtonColor: '#0d9488'
        });
      } else {
        Swal.fire({
          title: 'Thất bại',
          text: res.data.message || 'Lỗi khi tạo mục tiêu.',
          icon: 'error',
          background: '#ffffff',
          color: '#0f172a',
          confirmButtonColor: '#0d9488'
        });
      }
    } catch (err) {
      console.error(err);
      Swal.fire({
        title: 'Thất bại',
        text: 'Không thể kết nối API để tạo mục tiêu.',
        icon: 'error',
        background: '#ffffff',
        color: '#0f172a',
        confirmButtonColor: '#0d9488'
      });
    } finally {
      setIsCreating(false);
    }
  };

  const handleProgressChange = async (goalId: number, newPercentage: number) => {
    setUpdatingGoalId(goalId);
    try {
      const res = await apiClient.put<ApiResponse<any>>(`/goals/${goalId}/progress`, {
        goalId,
        progressPercentage: newPercentage
      });

      if (res.data.success) {
        setGoals(prev => prev.map(g => {
          if (g.id === goalId) {
            return {
              ...g,
              progressPercentage: newPercentage,
              isCompleted: newPercentage >= 100
            };
          }
          return g;
        }));
      } else {
        console.error(res.data.message);
      }
    } catch (err) {
      console.error('Lỗi khi cập nhật tiến độ mục tiêu:', err);
    } finally {
      setUpdatingGoalId(null);
    }
  };

  const getGoalTypeLabel = (type: string) => {
    switch (type) {
      case 'LessonCount': return 'Số bài học';
      case 'QuizScore': return 'Điểm Quiz';
      case 'StudyTime': return 'Thời gian học';
      case 'StreakDays': return 'Ngày Streak';
      case 'CertificateTest': return 'Thi thử';
      default: return type;
    }
  };

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto space-y-8">
      {/* Back Button & Title */}
      <div className="flex flex-col gap-4">
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 transition-colors cursor-pointer w-fit"
        >
          <ArrowLeft className="h-4 w-4" /> Quay lại Bảng điều khiển
        </button>
        <div className="flex items-center gap-3">
          <div className="p-3 bg-teal-50 text-teal-605 rounded-2xl border border-teal-100">
            <Target className="h-8 w-8 text-teal-600" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Mục Tiêu Học Tập Cá Nhân</h1>
            <p className="text-slate-500 text-sm mt-1">Thiết lập, theo dõi và cập nhật hạn chót rèn luyện tiếng Anh của riêng bạn.</p>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-4">
          <Loader2 className="h-8 w-8 text-teal-605 animate-spin" />
          <span className="text-slate-500 text-sm">Đang tải danh sách mục tiêu...</span>
        </div>
      ) : errorMsg ? (
        <div className="bg-white border border-slate-100 p-8 rounded-3xl text-center shadow-xl shadow-slate-200/50">
          <AlertTriangle className="h-10 w-10 text-red-500 mx-auto mb-4" />
          <p className="text-slate-900 font-bold">Lỗi tải dữ liệu</p>
          <p className="text-slate-500 text-sm mt-1">{errorMsg}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column - Create Goal Form */}
          <div className="bg-white border border-slate-100 p-6 rounded-3xl shadow-xl shadow-slate-200/50 h-fit">
            <h2 className="text-lg font-bold text-slate-900 mb-5 flex items-center gap-2">
              <Plus className="h-5 w-5 text-teal-600" /> Thiết lập mục tiêu mới
            </h2>
            
            <form onSubmit={handleCreateGoal} className="space-y-5">
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-550 uppercase tracking-wider">
                  Mục tiêu cần đạt
                </label>
                <input 
                  type="text" 
                  value={targetText}
                  onChange={(e) => setTargetText(e.target.value)}
                  placeholder="Ví dụ: Hoàn thành 10 bài học Ngữ pháp"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all placeholder-slate-400"
                  maxLength={100}
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-555 uppercase tracking-wider">
                  Loại mục tiêu
                </label>
                <select 
                  value={goalType}
                  onChange={(e) => setGoalType(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all"
                >
                  <option value={0}>Số lượng bài học hoàn thành (LessonCount)</option>
                  <option value={1}>Điểm thi trắc nghiệm Quiz (QuizScore)</option>
                  <option value={2}>Thời gian học tích luỹ (StudyTime)</option>
                  <option value={3}>Chuỗi ngày streak liên tục (StreakDays)</option>
                  <option value={4}>Bài kiểm tra chứng chỉ (CertificateTest)</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-555 uppercase tracking-wider">
                  Ngày hết hạn (Deadline)
                </label>
                <input 
                  type="date" 
                  value={deadlineDate}
                  onChange={(e) => setDeadlineDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all"
                />
              </div>

              <button
                type="submit"
                disabled={isCreating}
                className="w-full py-3 bg-teal-600 text-white font-semibold rounded-xl text-sm flex items-center justify-center gap-2 hover:bg-teal-700 active:scale-[0.98] disabled:opacity-50 transition-all cursor-pointer shadow-md shadow-teal-600/10"
              >
                {isCreating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>Tạo mục tiêu ngay</>
                )}
              </button>
            </form>
          </div>

          {/* Right Column - Goal List */}
          <div className="lg:col-span-2 space-y-6">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Target className="h-5 w-5 text-teal-605 text-teal-600" /> Danh sách mục tiêu của bạn ({goals.length})
            </h2>

            {goals.length === 0 ? (
              <div className="py-20 text-center text-slate-500 border border-dashed border-slate-200 rounded-3xl bg-white shadow-xl shadow-slate-200/50">
                Không có mục tiêu nào được thiết lập. Hãy thiết lập mục tiêu ở khung bên cạnh!
              </div>
            ) : (
              <div className="space-y-4">
                {goals.map((goal) => {
                  const isExpired = new Date(goal.deadline) < new Date() && !goal.isCompleted;
                  return (
                    <div 
                      key={goal.id} 
                      className={`bg-white border p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden transition-all shadow-md ${
                        goal.isCompleted 
                          ? 'border-teal-100 bg-teal-50/10' 
                          : isExpired 
                          ? 'border-red-100 bg-red-50/10' 
                          : 'border-slate-100 hover:border-slate-200'
                      }`}
                    >
                      {/* Top accent border */}
                      <div className={`absolute top-0 left-0 h-[2px] w-full ${
                        goal.isCompleted ? 'bg-teal-500' : isExpired ? 'bg-red-500' : 'bg-transparent'
                      }`}></div>

                      <div className="space-y-2 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-50 text-slate-500 border border-slate-200">
                            {getGoalTypeLabel(goal.type)}
                          </span>
                          {goal.isCompleted ? (
                            <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-teal-50 text-teal-600 border border-teal-100 flex items-center gap-1">
                              <CheckCircle className="h-3 w-3" /> Đã hoàn thành
                            </span>
                          ) : isExpired ? (
                            <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-red-50 text-red-650 border border-red-100 flex items-center gap-1">
                              <AlertTriangle className="h-3 w-3" /> Quá hạn
                            </span>
                          ) : (
                            <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-50 text-amber-600 border border-amber-100">
                              Đang thực hiện
                            </span>
                          )}
                          <span className="text-xs text-slate-500 font-semibold flex items-center gap-1 font-mono">
                            Hạn chót: {new Date(goal.deadline).toLocaleDateString('vi-VN')}
                          </span>
                        </div>

                        <h3 className={`font-bold text-slate-900 ${goal.isCompleted ? 'line-through text-slate-400' : ''}`}>
                          {goal.target}
                        </h3>

                        {/* Slider to edit progress */}
                        {!goal.isCompleted && (
                          <div className="pt-2 flex items-center gap-3">
                            <span className="text-xs text-slate-550 font-semibold">Điều chỉnh tiến độ:</span>
                            <input 
                              type="range" 
                              min="0" 
                              max="100" 
                              value={goal.progressPercentage} 
                              disabled={updatingGoalId === goal.id}
                              onChange={(e) => handleProgressChange(goal.id, Number(e.target.value))}
                              className="accent-teal-600 bg-slate-100 border border-slate-205 h-1.5 rounded-lg appearance-none cursor-pointer w-32 md:w-48"
                            />
                            {updatingGoalId === goal.id && (
                              <Loader2 className="h-3 w-3 animate-spin text-teal-600" />
                            )}
                          </div>
                        )}
                      </div>

                      {/* Right Section Progress Percent */}
                      <div className="flex md:flex-col items-end justify-between md:justify-center gap-2 shrink-0 md:border-l md:border-slate-100 md:pl-6">
                        <span className="text-xs text-slate-500 block md:hidden">Tiến độ</span>
                        <span className="text-3xl font-black font-mono text-slate-900 flex items-baseline">
                          {goal.progressPercentage.toFixed(0)}
                          <span className="text-sm font-normal text-slate-400 ml-0.5">%</span>
                        </span>
                        
                        <div className="w-24 md:w-32 bg-slate-100 h-1.5 rounded-full overflow-hidden border border-slate-200 mt-1">
                          <div 
                            className={`h-full rounded-full transition-all duration-300 ${
                              goal.isCompleted ? 'bg-teal-650' : isExpired ? 'bg-red-500' : 'bg-teal-500/60'
                            }`}
                            style={{ width: `${goal.progressPercentage}%` }}
                          ></div>
                        </div>
                      </div>

                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      )}
    </div>
  );
};

export default Goals;
