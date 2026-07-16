import React, { useState, useEffect, useCallback } from 'react';
import {
  Search, Users, Ban, Unlock, AlertTriangle, X,
  Eye, BarChart3, Clock, CheckCircle2, XCircle,
  ChevronDown, Loader2
} from 'lucide-react';
import apiClient from '../../api/apiClient';
import type { ApiResponse } from '../../types';

// ─── Interfaces ──────────────────────────────────────────────────────────────

interface UserItem {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: 'Learner' | 'Admin';
  isLocked: boolean;
  createdAt: string;
  lastLoginDate?: string | null;  // ISO date string from backend DTO
  currentLevel?: string;          // e.g. "B1"
  progressPercent?: number;       // 0-100
  activityScore?: number;         // used to compute Active / Inactive
  activityStatus?: string;        // "Tích cực" | "Ít hoạt động"
}

interface LearningProgressStat {
  category: string;   // e.g. "Grammar", "Vocabulary", "Reading"
  score: number;      // 0–100
  total: number;
}

interface LearningHistoryItem {
  id: number;
  quizName: string;
  attemptedAt: string;
  score: number;
  maxScore: number;
  passed: boolean;
}

interface UserDetail {
  id: number;
  username: string;
  fullName: string;
  email: string;
  role: 'Learner' | 'Admin';
  currentLevel?: string;
  progressPercent?: number;
  progressStats?: LearningProgressStat[];
  history?: LearningHistoryItem[];
}

// ─── Constants ───────────────────────────────────────────────────────────────

const LEVELS = ['Tất cả cấp độ', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
const ACTIVITY_OPTIONS = ['Tất cả trạng thái', 'Tích cực', 'Ít hoạt động'] as const;
const ROLE_OPTIONS = ['Tất cả quyền hạn', 'Admin', 'Learner'] as const;

const LEVEL_COLORS: Record<string, string> = {
  A1: 'bg-sky-50 text-sky-700 border-sky-200',
  A2: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  B1: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  B2: 'bg-violet-50 text-violet-700 border-violet-200',
  C1: 'bg-amber-50 text-amber-700 border-amber-200',
  C2: 'bg-rose-50 text-rose-700 border-rose-200',
  'Chưa có cấp độ': 'bg-slate-50 text-slate-500 border-slate-200',
  'CHƯA CÓ CẤP ĐỘ': 'bg-slate-50 text-slate-500 border-slate-200',
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

const isActiveUser = (user: UserItem) =>
  user.activityStatus !== undefined && user.activityStatus !== null && user.activityStatus !== ''
    ? user.activityStatus === 'Tích cực'
    : (user.activityScore !== undefined ? user.activityScore : 50) >= 50;

// ─── Sub-components ──────────────────────────────────────────────────────────

interface SelectProps {
  value: string;
  options: readonly string[];
  onChange: (v: string) => void;
  label: string;
}
const FilterSelect: React.FC<SelectProps> = ({ value, options, onChange, label }) => (
  <div className="relative">
    <label className="sr-only">{label}</label>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="appearance-none bg-white border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl pl-3 pr-8 py-2 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all duration-200 cursor-pointer"
    >
      {options.map((o) => (
        <option key={o} value={o}>{o}</option>
      ))}
    </select>
    <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
  </div>
);

// ─── Main Component ──────────────────────────────────────────────────────────

const UsersList: React.FC = () => {
  // List state
  const [users, setUsers] = useState<UserItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<string>(LEVELS[0]);
  const [activityFilter, setActivityFilter] = useState<string>(ACTIVITY_OPTIONS[0]);
  const [roleFilter, setRoleFilter] = useState<string>(ROLE_OPTIONS[0]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Detail modal state
  const [selectedUser, setSelectedUser] = useState<UserDetail | null>(null);
  const [detailTab, setDetailTab] = useState<'progress' | 'history'>('progress');
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchUsers = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiClient.get<ApiResponse<UserItem[]>>('/users');
      if (res.data.success && res.data.data) {
        const normalised = res.data.data.map((u: any): UserItem => ({
          id: u.id ?? u.Id,
          username: u.username ?? u.Username ?? '',
          email: u.email ?? u.Email ?? '',
          fullName: u.fullName ?? u.FullName ?? '',
          role: (u.role ?? u.Role) === 'Admin' ? 'Admin' : 'Learner',
          isLocked: u.isLocked ?? u.IsLocked ?? false,
          createdAt: u.createdAt ?? u.CreatedAt ?? '',
          lastLoginDate: u.lastLoginDate ?? u.LastLoginDate ?? null,
          currentLevel: u.currentLevel ?? u.CurrentLevel ?? u.level ?? u.Level ?? u.learnerProgress?.currentLevel ?? u.LearnerProgress?.currentLevel,
          progressPercent: u.progressPercent ?? u.ProgressPercent ?? u.learnerProgress?.completedLessonsPercentage ?? u.LearnerProgress?.completedLessonsPercentage,
          activityScore: u.activityScore ?? u.ActivityScore,
          activityStatus: u.activityStatus ?? u.ActivityStatus ?? u.learnerProgress?.activityStatus ?? u.LearnerProgress?.activityStatus,
        }));
        setUsers(normalised);
      } else {
        setErrorMsg(res.data.message || 'Không tìm thấy danh sách người dùng.');
      }
    } catch {
      setErrorMsg('Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối mạng.');
    } finally {
      if (showLoading) setIsLoading(false);
    }
  }, []);

  // ── Fetch user list
  useEffect(() => {
    fetchUsers(true);
  }, [fetchUsers]);

  useEffect(() => {
    const handleCrudUpdate = (e: Event) => {
      const customEvent = e as CustomEvent;
      const { entity } = customEvent.detail || {};
      if (entity === 'User') {
        fetchUsers(false);
      }
    };
    window.addEventListener('crud:update', handleCrudUpdate);
    return () => window.removeEventListener('crud:update', handleCrudUpdate);
  }, [fetchUsers]);

  // ── Toggle lock/unlock
  const handleToggleLock = async (user: UserItem) => {
    const updatedStatus = !user.isLocked;
    try {
      const res = await apiClient.put<ApiResponse<any>>(`/users/${user.id}`, {
        id: user.id,
        email: user.email,
        fullName: user.fullName || user.username,
        role: user.role === 'Admin' ? 0 : 1,
        isLocked: updatedStatus,
      });
      if (res.data.success) {
        setUsers((prev) =>
          prev.map((u) => (u.id === user.id ? { ...u, isLocked: updatedStatus } : u))
        );
      } else {
        throw new Error(res.data.message);
      }
    } catch {
      alert('Thay đổi trạng thái tài khoản thất bại. Vui lòng kiểm tra lại.');
    }
  };

  // ── Open detail modal
  const handleViewDetail = useCallback(async (user: UserItem) => {
    setIsModalOpen(true);
    setDetailTab('progress');
    setIsDetailLoading(true);
    setSelectedUser({
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      currentLevel: user.currentLevel,
      progressPercent: user.progressPercent,
    });

    try {
      const res = await apiClient.get<ApiResponse<any>>(`/users/${user.id}/details`);
      if (res.data.success && res.data.data) {
        const raw = res.data.data;
        const rawHistory = raw.quizHistory ?? raw.QuizHistory ?? [];
        const historyMapped: LearningHistoryItem[] = rawHistory.map((item: any) => ({
          id:          item.attemptId        ?? item.AttemptId,
          quizName:    item.quizTitle        ?? item.QuizTitle        ?? 'Unknown Quiz',
          attemptedAt: item.attemptedAt      ?? item.AttemptedAt,
          score:       item.score            ?? item.Score            ?? 0,
          maxScore:    item.maxScore         ?? item.MaxScore         ?? 10,
          passed:      item.isPassed         ?? item.IsPassed         ?? false,
        }));

        setSelectedUser({
          id:              user.id,
          username:        user.username,
          fullName:        user.fullName,
          email:           user.email,
          role:            user.role,
          currentLevel:    user.currentLevel,
          progressPercent: user.progressPercent,
          history:         historyMapped
        });
      }
    } catch {
      // Silently keep base details
    } finally {
      setIsDetailLoading(false);
    }
  }, []);

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedUser(null);
  };

  // ── Filter logic
  const filteredUsers = users.filter((u) => {
    const matchSearch =
      u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (u.fullName && u.fullName.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchLevel =
      levelFilter === LEVELS[0] ||
      (u.currentLevel && u.currentLevel.toUpperCase() === levelFilter.toUpperCase());

    const matchActivity =
      activityFilter === ACTIVITY_OPTIONS[0] ||
      (activityFilter === 'Tích cực' ? isActiveUser(u) : !isActiveUser(u));

    const matchRole =
      roleFilter === ROLE_OPTIONS[0] ||
      u.role === roleFilter;

    return matchSearch && matchLevel && matchActivity && matchRole;
  });

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 p-6 md:p-10 relative font-sans">
      <div className="max-w-7xl mx-auto">

        {/* ── Page Header ── */}
        <div className="flex items-center gap-4 mb-8">
          <div className="p-4 bg-teal-50 text-teal-600 rounded-2xl border border-teal-100">
            <Users className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Quản Lý Tài Khoản
            </h1>
            <p className="text-slate-500 mt-1 text-sm">
              Tìm kiếm, lọc, xem chi tiết và quản lý trạng thái tất cả tài khoản trong hệ thống.
            </p>
          </div>
        </div>

        {/* ── Toolbar ── */}
        <div className="bg-white border border-slate-100 shadow-xl shadow-slate-200/50 rounded-2xl p-4 mb-6 flex flex-wrap items-center gap-3">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm kiếm tên, email, tài khoản..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all duration-200"
            />
          </div>

          {/* Level filter */}
          <FilterSelect
            label="Phân loại theo Trình độ"
            value={levelFilter}
            options={LEVELS}
            onChange={setLevelFilter}
          />

          {/* Activity filter */}
          <FilterSelect
            label="Phân loại theo Mức độ hoạt động"
            value={activityFilter}
            options={ACTIVITY_OPTIONS}
            onChange={setActivityFilter}
          />

          {/* Role filter */}
          <FilterSelect
            label="Phân loại theo Quyền hạn"
            value={roleFilter}
            options={ROLE_OPTIONS}
            onChange={setRoleFilter}
          />

          {/* Summary count */}
          <span className="ml-auto text-xs text-slate-500 whitespace-nowrap">
            Hiển thị <span className="font-bold text-slate-800">{filteredUsers.length}</span> / {users.length} tài khoản
          </span>
        </div>

        {/* ── Table / States ── */}
        {isLoading ? (
          <div className="h-64 bg-white border border-slate-100 rounded-3xl animate-pulse" />
        ) : errorMsg ? (
          <div className="bg-white border border-slate-100 shadow-xl shadow-slate-200/50 rounded-3xl p-8 text-center max-w-md mx-auto">
            <div className="mx-auto w-16 h-16 bg-red-50 text-red-650 border border-red-100 rounded-2xl flex items-center justify-center mb-6">
              <AlertTriangle className="h-8 w-8" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">Đã xảy ra lỗi</h2>
            <p className="text-slate-500 text-sm mt-2">{errorMsg}</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="text-center bg-white border border-slate-100 shadow-xl shadow-slate-200/50 rounded-3xl py-16 text-slate-500">
            Không tìm thấy tài khoản nào phù hợp với bộ lọc đã chọn.
          </div>
        ) : (
          <div className="bg-white border border-slate-100/80 rounded-3xl overflow-hidden shadow-xl shadow-slate-200/50">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="p-4 pl-6">ID</th>
                    <th className="p-4">Tài khoản / Họ tên</th>
                    <th className="p-4">Email</th>
                    <th className="p-4">Quyền</th>
                    <th className="p-4">Trình độ</th>
                    <th className="p-4">Hoạt động</th>
                    <th className="p-4">Trạng thái</th>
                    <th className="p-4 pr-6 text-center">Hành động</th>
                  </tr>
                </thead>
                <tbody className="text-xs text-slate-650 divide-y divide-slate-100">
                  {filteredUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-slate-50/50 transition-colors group">
                      {/* ID */}
                      <td className="p-4 pl-6 font-mono text-slate-400">#{user.id}</td>

                      {/* Username */}
                      <td className="p-4">
                        <div className="font-bold text-slate-900">{user.username}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5">{user.fullName || '—'}</div>
                        <div className="text-[10px] mt-1 flex items-center gap-1">
                          {user.lastLoginDate ? (
                            <span className="text-slate-500">
                              Đăng nhập cuối:{' '}
                              <span className="text-slate-600 font-mono">
                                {new Date(user.lastLoginDate).toLocaleDateString('vi-VN')}
                              </span>
                            </span>
                          ) : (
                            <span className="text-slate-400 italic">Chưa từng đăng nhập</span>
                          )}
                        </div>
                      </td>

                      {/* Email */}
                      <td className="p-4 font-mono text-slate-500 text-[11px]">{user.email}</td>

                      {/* Role badge */}
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          user.role === 'Admin'
                            ? 'bg-red-50 text-red-600 border-red-100'
                            : 'bg-blue-50 text-blue-600 border-blue-100'
                        }`}>
                          {user.role === 'Admin' ? '👑 Admin' : '🎓 Learner'}
                        </span>
                      </td>

                      {/* Progress (Learner only) */}
                      <td className="p-4">
                        {user.role === 'Learner' ? (
                          user.currentLevel ? (
                            <span className={`px-2.5 py-1 rounded text-xs font-bold border ${LEVEL_COLORS[user.currentLevel] || 'bg-slate-50 text-slate-500 border-slate-200'}`}>
                              {user.currentLevel}
                            </span>
                          ) : (
                            <span className="text-slate-400 text-xs">Chưa có</span>
                          )
                        ) : (
                          <span className="text-slate-400 text-xs italic">—</span>
                        )}
                      </td>

                      {/* Activity indicator */}
                      <td className="p-4">
                        {user.role === 'Learner' ? (
                          <span className={`flex items-center gap-1.5 font-semibold text-[11px] ${isActiveUser(user) ? 'text-emerald-600' : 'text-amber-600'}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${isActiveUser(user) ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                            {isActiveUser(user) ? 'Tích cực' : 'Ít hoạt động'}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[10px] italic">—</span>
                        )}
                      </td>

                      {/* Lock status */}
                      <td className="p-4">
                        <span className={`flex items-center gap-1.5 font-bold text-[11px] ${user.isLocked ? 'text-red-600' : 'text-emerald-600'}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${user.isLocked ? 'bg-red-500' : 'bg-emerald-500'}`} />
                          {user.isLocked ? 'Đang khóa' : 'Hoạt động'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="p-4 pr-6">
                        <div className="flex items-center justify-center gap-2">
                          {/* View detail */}
                          <button
                            onClick={() => handleViewDetail(user)}
                            title="Xem chi tiết"
                            className="p-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-600 border border-teal-100 transition-all cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>

                          {/* Lock / Unlock */}
                          <button
                            onClick={() => handleToggleLock(user)}
                            title={user.isLocked ? 'Mở khóa' : 'Khóa tài khoản'}
                            className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                              user.isLocked
                                ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border border-emerald-100'
                                : 'bg-red-50 hover:bg-red-100 text-red-650 border border-red-100'
                            }`}
                          >
                            {user.isLocked ? <Unlock className="h-3.5 w-3.5" /> : <Ban className="h-3.5 w-3.5" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ══════ Detail Modal ══════════════════════════════════════════════════ */}
      {isModalOpen && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm"
            onClick={closeModal}
          />

          {/* Panel */}
          <div className="relative z-10 w-full max-w-2xl bg-white border border-slate-100 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">

            {/* Modal header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-gradient-to-tr from-teal-500 to-emerald-400 flex items-center justify-center font-bold text-white text-sm">
                  {selectedUser.username.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="font-bold text-slate-900">{selectedUser.username}</div>
                  <div className="text-xs text-slate-500">{selectedUser.email}</div>
                </div>
              </div>
              <button
                onClick={closeModal}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-slate-100 shrink-0">
              {([
                { key: 'progress', label: 'Tiến độ học tập', icon: BarChart3 },
                { key: 'history',  label: 'Lịch sử học tập', icon: Clock },
              ] as const).map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  onClick={() => setDetailTab(key)}
                  className={`flex items-center gap-2 px-6 py-3.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                    detailTab === key
                      ? 'border-teal-600 text-teal-600'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </div>

            {/* Tab content */}
            <div className="overflow-y-auto flex-1 p-6 bg-slate-50/50">
              {isDetailLoading ? (
                <div className="flex flex-col items-center justify-center py-16 gap-3 text-slate-450">
                  <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
                  <span className="text-sm">Đang tải dữ liệu...</span>
                </div>
              ) : (
                <>
                  {/* ── Tab: Tiến độ học tập ── */}
                  {detailTab === 'progress' && (
                    <div className="space-y-6">
                      <div className="bg-white border border-slate-100 shadow-sm rounded-2xl p-8 flex flex-col items-center justify-center text-center">
                        <div className="text-sm text-slate-500 mb-3">Cấp độ hiện tại</div>
                        {selectedUser.currentLevel ? (
                          <span className={`px-4 py-2 rounded-xl text-base font-bold border ${LEVEL_COLORS[selectedUser.currentLevel] || 'bg-slate-50 text-slate-500 border-slate-200'}`}>
                            {selectedUser.currentLevel}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-sm">Chưa xác định</span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* ── Tab: Lịch sử học tập ── */}
                  {detailTab === 'history' && (
                    <div>
                      {selectedUser.history && selectedUser.history.length > 0 ? (
                        <div className="space-y-3">
                          {selectedUser.history.map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center justify-between bg-white border border-slate-100 shadow-sm rounded-2xl px-4 py-3"
                            >
                              <div>
                                <div className="text-sm font-semibold text-slate-900">{item.quizName}</div>
                                <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {new Date(item.attemptedAt).toLocaleString('vi-VN')}
                                </div>
                              </div>
                              <div className="flex items-center gap-3 shrink-0">
                                <span className="font-mono text-sm font-bold text-slate-700">
                                  {item.score / 10}<span className="text-slate-400">/{item.maxScore}</span>
                                </span>
                                {item.passed ? (
                                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                                ) : (
                                  <XCircle className="h-5 w-5 text-red-600" />
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-12 text-slate-400 text-sm bg-white rounded-2xl border border-slate-100 shadow-sm">
                          Học viên này chưa có lịch sử luyện tập nào.
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UsersList;
