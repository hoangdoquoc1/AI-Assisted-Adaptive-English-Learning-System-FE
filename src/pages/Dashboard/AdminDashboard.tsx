import React, { useState, useEffect, useCallback } from 'react';
import {
  Users, BarChart3, MessageSquare, Activity, AlertTriangle,
  BookOpen, Target, TrendingDown, CheckCircle2,
  ClipboardCheck, Loader2, ArrowUpRight, RefreshCw
} from 'lucide-react';
import apiClient from '../../api/apiClient';
import type { ApiResponse } from '../../types';

// ─── Interfaces ───────────────────────────────────────────────────────────────
interface DashboardStats {
  totalUsers: number;
  totalLearners: number;
  activeLearners: number;
  totalLessons: number;
  totalQuizzes: number;
  totalQuizAttempts: number;
  passRatePercentage: number;
  pendingFeedbacksCount: number;
  totalGoals: number;
  weakLearnersCount: number;
}

interface WeakLearner {
  learnerId: number;
  userId: number;
  username: string;
  email: string;
  fullName: string;
  averageScore: number;
  quizAttempts: number;
  level: string;
  activityStatus: string;
}

interface FeedbackItem {
  id: number;
  learnerProfileId: number;
  subject: string;
  content: string;
  rating: number;
  createdAt: string;
  reviewedByAdminId?: number | null;
  reviewComment?: string | null;
}

// ─── Stat Card Component ──────────────────────────────────────────────────────
interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ElementType;
  color: string;
  glow?: string;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, sub, icon: Icon, color, glow }) => (
  <div className={`bg-slate-900 border border-slate-800 rounded-2xl p-5 hover:border-slate-700 transition-all ${glow ? `hover:shadow-lg ${glow}` : ''}`}>
    <div className="flex justify-between items-start mb-3">
      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{label}</span>
      <div className={`p-1.5 rounded-lg ${color}`}>
        <Icon className="h-4 w-4" />
      </div>
    </div>
    <p className="text-2xl font-black text-slate-100 leading-none">{value}</p>
    {sub && <span className="text-[10px] text-slate-600 block mt-1.5 font-semibold">{sub}</span>}
  </div>
);

// ─── Mini Progress Bar ────────────────────────────────────────────────────────
const MiniBar: React.FC<{ value: number; max?: number; color?: string }> = ({ value, max = 100, color = 'bg-indigo-500' }) => (
  <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
    <div
      className={`h-full rounded-full transition-all ${color}`}
      style={{ width: `${Math.min((value / max) * 100, 100)}%` }}
    />
  </div>
);

// ─── Main Component ───────────────────────────────────────────────────────────
const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [weakLearners, setWeakLearners] = useState<WeakLearner[]>([]);
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isWeakLoading, setIsWeakLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'weak' | 'feedback'>('overview');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      const res = await apiClient.get<ApiResponse<DashboardStats>>('/dashboard/stats');
      if (res.data.success && res.data.data) {
        setStats(res.data.data);
      } else {
        setErrorMsg(res.data.message || 'Không thể tải dữ liệu thống kê.');
      }
    } catch {
      setErrorMsg('Không thể kết nối đến máy chủ.');
    }
  }, []);

  const loadWeakLearners = useCallback(async () => {
    setIsWeakLoading(true);
    try {
      const res = await apiClient.get<ApiResponse<WeakLearner[]>>('/dashboard/weak-learners');
      if (res.data.success && res.data.data) {
        const normalized = res.data.data.map((l: any) => ({
          learnerId: l.learnerId ?? l.LearnerId ?? 0,
          userId: l.userId ?? l.UserId ?? 0,
          username: l.username ?? l.Username ?? '',
          email: l.email ?? l.Email ?? '',
          fullName: l.fullName ?? l.FullName ?? '',
          averageScore: l.averageScore ?? l.AverageScore ?? 0,
          quizAttempts: l.quizAttempts ?? l.QuizAttempts ?? 0,
          level: l.level ?? l.Level ?? 'N/A',
          activityStatus: l.activityStatus ?? l.ActivityStatus ?? '',
        }));
        setWeakLearners(normalized);
      }
    } catch {
      // silently fail — weak learner endpoint may not be critical
    } finally {
      setIsWeakLoading(false);
    }
  }, []);

  const loadFeedbacks = useCallback(async () => {
    try {
      const res = await apiClient.get<ApiResponse<FeedbackItem[]>>('/feedback');
      if (res.data.success && res.data.data) {
        const normalized = res.data.data.map((f: any) => ({
          id: f.id ?? f.Id,
          learnerProfileId: f.learnerProfileId ?? f.LearnerProfileId ?? 0,
          subject: f.subject ?? f.Subject ?? '',
          content: f.content ?? f.Content ?? '',
          rating: f.rating ?? f.Rating ?? 0,
          createdAt: f.createdAt ?? f.CreatedAt ?? '',
          reviewedByAdminId: f.reviewedByAdminId ?? f.ReviewedByAdminId,
          reviewComment: f.reviewComment ?? f.ReviewComment,
        }));
        setFeedbacks(normalized.sort((a: FeedbackItem, b: FeedbackItem) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ).slice(0, 10));
      }
    } catch {
      // silently
    }
  }, []);

  useEffect(() => {
    setIsLoading(true);
    setErrorMsg(null);
    Promise.all([loadStats(), loadWeakLearners(), loadFeedbacks()])
      .finally(() => setIsLoading(false));
  }, [loadStats, loadWeakLearners, loadFeedbacks]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([loadStats(), loadWeakLearners(), loadFeedbacks()]);
    setIsRefreshing(false);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-950 p-6 md:p-10 font-sans">
      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
              Bảng Điều Khiển Quản Trị
            </h1>
            <p className="text-slate-500 mt-1.5 text-sm">Tổng quan hoạt động học tập và quản lý hệ thống.</p>
          </div>
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700 text-xs font-bold transition-all cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3 text-slate-500">
            <Loader2 className="h-8 w-8 animate-spin" />
            <span className="text-sm">Đang tải dữ liệu...</span>
          </div>
        ) : errorMsg ? (
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center max-w-md mx-auto mb-8">
            <div className="mx-auto w-14 h-14 bg-red-500/10 text-red-400 border border-red-500/20 rounded-2xl flex items-center justify-center mb-4">
              <AlertTriangle className="h-7 w-7" />
            </div>
            <h2 className="text-base font-bold text-slate-100">Đã xảy ra lỗi</h2>
            <p className="text-slate-500 text-sm mt-2">{errorMsg}</p>
          </div>
        ) : stats && (
          <>
            {/* ── Stat Cards Grid ── */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
              <StatCard
                label="Tổng học viên"
                value={stats.totalLearners}
                sub={`${stats.activeLearners} đang hoạt động`}
                icon={Users}
                color="bg-indigo-500/10 text-indigo-400"
                glow="hover:shadow-indigo-500/10"
              />
              <StatCard
                label="Bài học"
                value={stats.totalLessons}
                sub={`${stats.totalQuizzes} bài kiểm tra`}
                icon={BookOpen}
                color="bg-blue-500/10 text-blue-400"
                glow="hover:shadow-blue-500/10"
              />
              <StatCard
                label="Lượt làm bài"
                value={stats.totalQuizAttempts}
                sub={`Tỷ lệ đạt: ${stats.passRatePercentage}%`}
                icon={ClipboardCheck}
                color="bg-violet-500/10 text-violet-400"
                glow="hover:shadow-violet-500/10"
              />
              <StatCard
                label="Góp ý chờ duyệt"
                value={stats.pendingFeedbacksCount}
                sub={stats.pendingFeedbacksCount > 0 ? '⚠ Cần xử lý' : '✓ Đã xử lý hết'}
                icon={MessageSquare}
                color="bg-teal-500/10 text-teal-400"
                glow="hover:shadow-teal-500/10"
              />
              <StatCard
                label="Mục tiêu học tập"
                value={stats.totalGoals}
                icon={Target}
                color="bg-emerald-500/10 text-emerald-400"
                glow="hover:shadow-emerald-500/10"
              />
              <StatCard
                label="Học viên cần hỗ trợ"
                value={stats.weakLearnersCount}
                sub="điểm TB dưới 50"
                icon={TrendingDown}
                color="bg-red-500/10 text-red-400"
                glow="hover:shadow-red-500/10"
              />
              <StatCard
                label="Tỷ lệ tích cực"
                value={`${stats.totalLearners > 0 ? Math.round((stats.activeLearners / stats.totalLearners) * 100) : 0}%`}
                sub={`${stats.activeLearners}/${stats.totalLearners} học viên`}
                icon={Activity}
                color="bg-rose-500/10 text-rose-400"
                glow="hover:shadow-rose-500/10"
              />
            </div>

            {/* ── Performance Bars ── */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 mb-6">
              <h2 className="text-sm font-bold text-slate-300 mb-5 flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-indigo-400" />
                Chỉ số hiệu suất hệ thống
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-xs text-slate-500">Tỷ lệ vượt qua bài kiểm tra</span>
                    <span className="text-xs font-bold text-emerald-400">{stats.passRatePercentage}%</span>
                  </div>
                  <MiniBar value={stats.passRatePercentage} color="bg-emerald-500" />
                </div>
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-xs text-slate-500">Học viên hoạt động</span>
                    <span className="text-xs font-bold text-indigo-400">
                      {stats.totalLearners > 0 ? Math.round((stats.activeLearners / stats.totalLearners) * 100) : 0}%
                    </span>
                  </div>
                  <MiniBar value={stats.totalLearners > 0 ? (stats.activeLearners / stats.totalLearners) * 100 : 0} color="bg-indigo-500" />
                </div>
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-xs text-slate-500">Feedback đã xử lý</span>
                    <span className="text-xs font-bold text-teal-400">
                      {feedbacks.length > 0
                        ? Math.round((feedbacks.filter(f => f.reviewedByAdminId).length / feedbacks.length) * 100)
                        : 0}%
                    </span>
                  </div>
                  <MiniBar
                    value={feedbacks.length > 0 ? (feedbacks.filter(f => f.reviewedByAdminId).length / feedbacks.length) * 100 : 0}
                    color="bg-teal-500"
                  />
                </div>
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-xs text-slate-500">Học viên yếu</span>
                    <span className="text-xs font-bold text-red-400">
                      {stats.totalLearners > 0 ? Math.round((stats.weakLearnersCount / stats.totalLearners) * 100) : 0}%
                    </span>
                  </div>
                  <MiniBar
                    value={stats.totalLearners > 0 ? (stats.weakLearnersCount / stats.totalLearners) * 100 : 0}
                    color="bg-red-500"
                  />
                </div>
              </div>
            </div>

            {/* ── Tabs: Weak Learners | Feedback ── */}
            <div className="flex gap-1 bg-slate-900 border border-slate-800 rounded-2xl p-1.5 mb-4 w-fit">
              {[
                { key: 'overview', label: 'Tổng quan', icon: BarChart3 },
                { key: 'weak', label: `Học viên yếu (${weakLearners.length})`, icon: TrendingDown },
                { key: 'feedback', label: `Phản hồi (${feedbacks.length})`, icon: MessageSquare },
              ].map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  onClick={() => setActiveTab(key as typeof activeTab)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeTab === key
                      ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
            </div>

            {/* ── Overview Activity ── */}
            {activeTab === 'overview' && (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
                <h2 className="text-sm font-bold text-slate-300 mb-5 flex items-center gap-2">
                  <Activity className="h-4 w-4 text-red-400 animate-pulse" />
                  Nhật ký hệ thống
                </h2>
                <div className="space-y-3">
                  {[
                    { type: 'Học viên', msg: `Tổng ${stats.totalLearners} học viên (${stats.activeLearners} đang hoạt động)`, color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20' },
                    { type: 'Nội dung', msg: `${stats.totalLessons} bài học & ${stats.totalQuizzes} bài kiểm tra đang hoạt động`, color: 'text-blue-400 bg-blue-500/10 border-blue-500/20' },
                    { type: 'Kiểm tra', msg: `${stats.totalQuizAttempts} lượt làm bài, tỷ lệ đạt ${stats.passRatePercentage}%`, color: 'text-violet-400 bg-violet-500/10 border-violet-500/20' },
                    ...(stats.pendingFeedbacksCount > 0 ? [{ type: 'Góp ý', msg: `${stats.pendingFeedbacksCount} phản hồi chưa được xử lý`, color: 'text-red-400 bg-red-500/10 border-red-500/20' }] : []),
                    ...(stats.weakLearnersCount > 0 ? [{ type: 'Cảnh báo', msg: `${stats.weakLearnersCount} học viên cần hỗ trợ thêm (điểm dưới 50)`, color: 'text-orange-400 bg-orange-500/10 border-orange-500/20' }] : []),
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 bg-slate-950/40 border border-slate-850 rounded-xl text-xs">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border shrink-0 ${item.color}`}>{item.type}</span>
                      <span className="text-slate-400">{item.msg}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── Weak Learners Table ── */}
            {activeTab === 'weak' && (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-300 flex items-center gap-2">
                    <TrendingDown className="h-4 w-4 text-red-400" />
                    Học viên cần hỗ trợ
                    <span className="text-[11px] text-slate-500 font-normal">(điểm TB &lt; 50)</span>
                  </h2>
                  {isWeakLoading && <Loader2 className="h-4 w-4 animate-spin text-slate-500" />}
                </div>

                {weakLearners.length === 0 ? (
                  <div className="text-center py-12 text-slate-600 text-sm flex flex-col items-center gap-2">
                    <CheckCircle2 className="h-8 w-8 text-emerald-500/40" />
                    Tất cả học viên đều đang học tốt! 🎉
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="bg-slate-950/40 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                          <th className="px-5 py-3">Học viên</th>
                          <th className="px-5 py-3">Trình độ</th>
                          <th className="px-5 py-3">Điểm TB</th>
                          <th className="px-5 py-3">Số bài làm</th>
                          <th className="px-5 py-3">Trạng thái</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-850">
                        {weakLearners.map(learner => (
                          <tr key={learner.learnerId} className="hover:bg-slate-850/30 transition-colors">
                            <td className="px-5 py-3">
                              <div className="font-semibold text-slate-200">{learner.fullName || learner.username}</div>
                              <div className="text-slate-600 text-[11px]">{learner.email}</div>
                            </td>
                            <td className="px-5 py-3">
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 border border-slate-700 text-slate-400">
                                {learner.level}
                              </span>
                            </td>
                            <td className="px-5 py-3">
                              <div className="flex items-center gap-2">
                                <div className="h-1.5 w-16 bg-slate-800 rounded-full overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-red-500"
                                    style={{ width: `${learner.averageScore}%` }}
                                  />
                                </div>
                                <span className="font-bold text-red-400">{learner.averageScore}%</span>
                              </div>
                            </td>
                            <td className="px-5 py-3 text-slate-400 font-mono">{learner.quizAttempts}</td>
                            <td className="px-5 py-3">
                              <span className={`flex items-center gap-1 text-[11px] font-semibold ${
                                learner.activityStatus === 'Tích cực' ? 'text-emerald-400' : 'text-amber-400'
                              }`}>
                                <span className={`h-1.5 w-1.5 rounded-full ${
                                  learner.activityStatus === 'Tích cực' ? 'bg-emerald-400' : 'bg-amber-400'
                                }`} />
                                {learner.activityStatus}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* ── Feedback Table ── */}
            {activeTab === 'feedback' && (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-800">
                  <h2 className="text-sm font-bold text-slate-300 flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-teal-400" />
                    Phản hồi gần đây
                    <span className="text-[11px] text-slate-500 font-normal">(10 mới nhất)</span>
                  </h2>
                </div>

                {feedbacks.length === 0 ? (
                  <div className="text-center py-12 text-slate-600 text-sm">Chưa có phản hồi nào.</div>
                ) : (
                  <div className="divide-y divide-slate-850">
                    {feedbacks.map(fb => (
                      <div key={fb.id} className="px-6 py-4 hover:bg-slate-850/20 transition-colors">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className={`h-2 w-2 rounded-full ${fb.reviewedByAdminId ? 'bg-emerald-500' : 'bg-amber-400'}`} />
                              <span className="text-xs font-bold text-slate-200">{fb.subject}</span>
                              <span className="text-[10px] text-slate-600">
                                {fb.reviewedByAdminId ? '• Đã xử lý' : '• Chờ xử lý'}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{fb.content}</p>
                          </div>
                          <div className="shrink-0 text-right">
                            <div className="flex items-center gap-0.5 text-amber-400 justify-end mb-1">
                              {Array.from({ length: Math.min(fb.rating, 5) }).map((_, i) => (
                                <span key={i} className="text-[10px]">★</span>
                              ))}
                            </div>
                            <div className="text-[10px] text-slate-700 font-mono">
                              {new Date(fb.createdAt).toLocaleDateString('vi-VN')}
                            </div>
                          </div>
                        </div>
                        {fb.reviewComment && (
                          <div className="mt-2 pl-4 border-l-2 border-slate-700 text-[11px] text-slate-600 italic">
                            Phản hồi: {fb.reviewComment}
                          </div>
                        )}
                      </div>
                    ))}
                    <div className="px-6 py-3 flex justify-end">
                      <a
                        href="/admin/feedback"
                        className="flex items-center gap-1 text-xs font-bold text-teal-400 hover:text-teal-300 transition-colors"
                      >
                        Xem tất cả phản hồi <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
