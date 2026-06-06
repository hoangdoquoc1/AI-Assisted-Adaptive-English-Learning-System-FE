import React, { useState, useEffect, useCallback } from 'react';
import {
  BookOpen, Plus, Search, Pencil, Trash2, Eye,
  X, AlertTriangle, Loader2, ChevronDown, CheckCircle2
} from 'lucide-react';
import apiClient from '../../api/apiClient';
import type { ApiResponse } from '../../types';

// ─── Enums / Constants ────────────────────────────────────────────────────────

const SKILL_TYPES = [
  { value: '', label: 'Tất cả kỹ năng' },
  { value: 'Grammar',   label: 'Ngữ pháp' },
  { value: 'Vocabulary', label: 'Từ vựng' },
  { value: 'Reading',   label: 'Đọc hiểu' },
  { value: 'Listening', label: 'Nghe' },
] as const;

const LEVELS = [
  { value: '', label: 'Tất cả cấp độ' },
  { value: 'A1', label: 'A1' },
  { value: 'A2', label: 'A2' },
  { value: 'B1', label: 'B1' },
  { value: 'B2', label: 'B2' },
  { value: 'C1', label: 'C1' },
  { value: 'C2', label: 'C2' },
  { value: 'PlacementTest', label: '⭐ Bài kiểm tra đầu vào' },
] as const;

const SKILL_LABELS: Record<string, string> = {
  Grammar:    'Ngữ pháp',
  Vocabulary: 'Từ vựng',
  Reading:    'Đọc hiểu',
  Listening:  'Nghe',
};

const SKILL_COLORS: Record<string, string> = {
  Grammar:    'bg-violet-500/10 text-violet-400 border-violet-500/20',
  Vocabulary: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
  Reading:    'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  Listening:  'bg-amber-500/10 text-amber-400 border-amber-500/20',
};

const LEVEL_COLORS: Record<string, string> = {
  A1: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
  A2: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
  B1: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
  B2: 'bg-violet-500/10 text-violet-400 border-violet-500/20',
  C1: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  C2: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
};

// ─── Interfaces ──────────────────────────────────────────────────────────────

interface QuizItem {
  id: number;
  title: string;
  level: string;         // e.g. "A1" — used for level-matching filter
  maxScore?: number;
  timeLimitMinutes?: number;
}

interface LessonItem {
  id: number;
  title: string;
  topic: string;
  skillType: string;
  level: string;
  content: string;
  createdAt?: string;
  linkedQuizId?: number | null;
  linkedQuizTitle?: string | null;
}

interface LessonForm {
  title: string;
  topic: string;
  skillType: string;
  level: string;
  content: string;
  linkedQuizId: number | null;
}

const emptyForm = (): LessonForm => ({
  title: '',
  topic: '',
  skillType: 'Grammar',
  level: 'A1',
  content: '',
  linkedQuizId: null,
});

// ─── FilterSelect sub-component ──────────────────────────────────────────────

interface FilterSelectProps {
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (v: string) => void;
}

const FilterSelect: React.FC<FilterSelectProps> = ({ label, value, options, onChange }) => (
  <div className="relative">
    <label className="sr-only">{label}</label>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="appearance-none bg-slate-950 border border-slate-800 text-slate-300 text-xs font-semibold rounded-xl pl-3 pr-8 py-2 focus:outline-none focus:border-indigo-500 transition-colors cursor-pointer"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
    <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500 pointer-events-none" />
  </div>
);

// ─── Main Component ──────────────────────────────────────────────────────────

const AdminLessonsList: React.FC = () => {
  // ── List state
  const [lessons, setLessons] = useState<LessonItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // ── Quiz list for the linked-quiz dropdown
  const [allQuizzes, setAllQuizzes] = useState<QuizItem[]>([]);
  const [isQuizzesLoading, setIsQuizzesLoading] = useState(false);

  // ── Filter state
  const [search, setSearch] = useState('');
  const [skillFilter, setSkillFilter] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [topicFilter, setTopicFilter] = useState('');

  // ── Modal state
  type ModalMode = 'create' | 'edit' | 'delete' | 'detail' | null;
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [activeLessonId, setActiveLessonId] = useState<number | null>(null);
  const [selectedLesson, setSelectedLesson] = useState<LessonItem | null>(null);
  const [form, setForm] = useState<LessonForm>(emptyForm());
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const openDetail = (lesson: LessonItem) => {
    setSelectedLesson(lesson);
    setModalMode('detail');
  };

  // ── Fetch quiz list (called once when any create/edit modal opens)
  const fetchQuizzes = useCallback(() => {
    if (allQuizzes.length > 0) return; // already loaded
    setIsQuizzesLoading(true);
    apiClient.get<ApiResponse<QuizItem[]>>('/quizzes')
      .then((res) => {
        if (res.data.success && res.data.data) {
          const normalised: QuizItem[] = res.data.data.map((q: any) => ({
            id:               q.id              ?? q.Id,
            title:            q.title           ?? q.Title           ?? '',
            level:            q.level           ?? q.Level           ?? '',
            maxScore:         q.maxScore        ?? q.MaxScore,
            timeLimitMinutes: q.timeLimitMinutes ?? q.TimeLimitMinutes,
          }));
          setAllQuizzes(normalised);
        }
      })
      .catch(() => { /* non-critical — quiz dropdown just stays empty */ })
      .finally(() => setIsQuizzesLoading(false));
  }, [allQuizzes.length]);

  // ── Fetch lessons
  const fetchLessons = useCallback(() => {
    setIsLoading(true);
    setErrorMsg(null);
    apiClient.get<ApiResponse<LessonItem[]>>('/lessons')
      .then((res) => {
        if (res.data.success && res.data.data) {
          const raw = res.data.data;
          const normalised: LessonItem[] = raw.map((u: any) => ({
            id:               u.id              ?? u.Id,
            title:            u.title           ?? u.Title           ?? '',
            topic:            u.topic           ?? u.Topic           ?? '',
            skillType:        u.skill           ?? u.Skill           ?? u.skillType       ?? u.SkillType       ?? '',
            level:            u.level           ?? u.Level           ?? '',
            content:          u.content         ?? u.Content         ?? '',
            createdAt:        u.createdAt       ?? u.CreatedAt,
            linkedQuizId:     u.linkedQuizId    ?? u.LinkedQuizId    ?? null,
            linkedQuizTitle:  u.linkedQuizTitle ?? u.LinkedQuizTitle ?? null,
          }));
          setLessons(normalised);
        } else {
          setErrorMsg(res.data.message || 'Không tìm thấy danh sách bài học.');
        }
      })
      .catch(() => setErrorMsg('Không thể kết nối đến máy chủ.'))
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => { fetchLessons(); }, [fetchLessons]);

  // ── Toast helper
  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  // ── Open create modal
  const openCreate = () => {
    setForm(emptyForm());
    setSaveError(null);
    fetchQuizzes();
    setModalMode('create');
  };

  // ── Open edit modal
  const openEdit = (lesson: LessonItem) => {
    setForm({
      title:        lesson.title,
      topic:        lesson.topic,
      skillType:    lesson.skillType,
      level:        lesson.level,
      content:      lesson.content,
      linkedQuizId: lesson.linkedQuizId ?? null,
    });
    setActiveLessonId(lesson.id);
    setSaveError(null);
    fetchQuizzes();
    setModalMode('edit');
  };

  // ── Open delete modal
  const openDelete = (lesson: LessonItem) => {
    setActiveLessonId(lesson.id);
    setModalMode('delete');
  };

  const closeModal = () => {
    setModalMode(null);
    setActiveLessonId(null);
    setSelectedLesson(null);
    setSaveError(null);
  };

  // ── Save (create / edit)
  const handleSave = async () => {
    if (!form.title.trim() || !form.content.trim()) {
      setSaveError('Tiêu đề và nội dung bài học là bắt buộc.');
      return;
    }
    setIsSaving(true);
    setSaveError(null);
    try {
      const payload = { ...form, linkedQuizId: form.linkedQuizId ?? null };
      if (modalMode === 'create') {
        const res = await apiClient.post<ApiResponse<LessonItem>>('/lessons', payload);
        if (res.data.success) {
          closeModal();
          fetchLessons();
          showSuccess('Tạo bài học mới thành công!');
        } else {
          setSaveError(res.data.message || 'Tạo bài học thất bại.');
        }
      } else if (modalMode === 'edit' && activeLessonId !== null) {
        const res = await apiClient.put<ApiResponse<LessonItem>>(`/lessons/${activeLessonId}`, {
          ...payload,
          id: activeLessonId,
        });
        if (res.data.success) {
          closeModal();
          fetchLessons();
          showSuccess('Cập nhật bài học thành công!');
        } else {
          setSaveError(res.data.message || 'Cập nhật bài học thất bại.');
        }
      }
    } catch {
      setSaveError('Lỗi kết nối đến máy chủ. Vui lòng thử lại.');
    } finally {
      setIsSaving(false);
    }
  };

  // ── Delete
  const handleDelete = async () => {
    if (activeLessonId === null) return;
    setIsSaving(true);
    try {
      const res = await apiClient.delete<ApiResponse<any>>(`/lessons/${activeLessonId}`);
      if (res.data.success) {
        closeModal();
        fetchLessons();
        showSuccess('Đã xóa bài học thành công.');
      } else {
        setSaveError(res.data.message || 'Xóa bài học thất bại.');
      }
    } catch {
      setSaveError('Lỗi kết nối đến máy chủ. Vui lòng thử lại.');
    } finally {
      setIsSaving(false);
    }
  };

  // ── Unique topics for topic filter
  const allTopics = Array.from(new Set(lessons.map((l) => l.topic).filter(Boolean)));

  // ── Filter logic
  const filtered = lessons.filter((l) => {
    const q = search.toLowerCase();
    const matchSearch = l.title.toLowerCase().includes(q) || l.topic.toLowerCase().includes(q);
    const matchSkill  = !skillFilter  || l.skillType === skillFilter;
    const matchLevel  = !levelFilter  || l.level === levelFilter;
    const matchTopic  = !topicFilter  || l.topic === topicFilter;
    return matchSearch && matchSkill && matchLevel && matchTopic;
  });

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-955 p-6 md:p-10 font-sans">
      <div className="max-w-7xl mx-auto">

        {/* ── Success Toast ── */}
        {successMsg && (
          <div className="fixed top-6 right-6 z-50 flex items-center gap-2 bg-emerald-900/90 border border-emerald-500/30 text-emerald-300 text-sm font-semibold px-5 py-3 rounded-2xl shadow-2xl backdrop-blur-sm animate-in slide-in-from-top-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {successMsg}
          </div>
        )}

        {/* ── Page Header ── */}
        <div className="flex items-center justify-between gap-4 mb-8 flex-wrap">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-indigo-500/10 text-indigo-400 rounded-2xl border border-indigo-500/20">
              <BookOpen className="h-8 w-8" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
                Quản Lý Bài Học
              </h1>
              <p className="text-slate-400 mt-1 text-sm">
                Tạo, chỉnh sửa và quản lý toàn bộ kho bài học trong hệ thống học tập thích ứng.
              </p>
            </div>
          </div>

          <button
            onClick={openCreate}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold transition-all shadow-lg shadow-indigo-600/20 cursor-pointer shrink-0"
          >
            <Plus className="h-4 w-4" /> Tạo bài học mới
          </button>
        </div>

        {/* ── Toolbar ── */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 mb-6 flex flex-wrap items-center gap-3">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <input
              type="text"
              placeholder="Tìm kiếm theo tiêu đề, chủ đề..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          {/* Skill filter */}
          <FilterSelect
            label="Phân loại theo kỹ năng"
            value={skillFilter}
            options={SKILL_TYPES}
            onChange={setSkillFilter}
          />

          {/* Level filter */}
          <FilterSelect
            label="Phân loại theo cấp độ"
            value={levelFilter}
            options={LEVELS}
            onChange={setLevelFilter}
          />

          {/* Topic filter */}
          <div className="relative">
            <label className="sr-only">Phân loại theo chủ đề</label>
            <select
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              className="appearance-none bg-slate-950 border border-slate-800 text-slate-300 text-xs font-semibold rounded-xl pl-3 pr-8 py-2 focus:outline-none focus:border-indigo-500 transition-colors cursor-pointer"
            >
              <option value="">Tất cả chủ đề</option>
              {allTopics.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500 pointer-events-none" />
          </div>

          {/* Count */}
          <span className="ml-auto text-xs text-slate-500 whitespace-nowrap">
            Hiển thị <span className="font-bold text-slate-300">{filtered.length}</span> / {lessons.length} bài học
          </span>
        </div>

        {/* ── Table / States ── */}
        {isLoading ? (
          <div className="h-64 bg-slate-900 border border-slate-800 rounded-3xl animate-pulse" />
        ) : errorMsg ? (
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center max-w-md mx-auto">
            <div className="mx-auto w-16 h-16 bg-red-500/10 text-red-400 border border-red-500/20 rounded-2xl flex items-center justify-center mb-6">
              <AlertTriangle className="h-8 w-8" />
            </div>
            <h2 className="text-lg font-bold text-slate-100">Đã xảy ra lỗi</h2>
            <p className="text-slate-400 text-sm mt-2">{errorMsg}</p>
            <button
              onClick={fetchLessons}
              className="mt-4 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold transition-all cursor-pointer"
            >
              Thử lại
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center bg-slate-900 border border-slate-800 rounded-3xl py-16 text-slate-500">
            Không tìm thấy bài học nào phù hợp với bộ lọc đã chọn.
          </div>
        ) : (
          <div className="bg-slate-900 border border-slate-850 rounded-3xl overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/40 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="p-4 pl-6">ID</th>
                    <th className="p-4">Tiêu đề</th>
                    <th className="p-4">Chủ đề</th>
                    <th className="p-4">Kỹ năng</th>
                    <th className="p-4">Cấp độ</th>
                    <th className="p-4">Bộ đề liên kết</th>
                    <th className="p-4">Ngày tạo</th>
                    <th className="p-4 pr-6 text-center">Hành động</th>
                  </tr>
                </thead>
                <tbody className="text-xs text-slate-350 divide-y divide-slate-850">
                  {filtered.map((lesson) => (
                    <tr key={lesson.id} className="hover:bg-slate-850/30 transition-colors">
                      <td className="p-4 pl-6 font-mono text-slate-500">#{lesson.id}</td>
                      <td className="p-4 max-w-xs">
                        <div className="font-bold text-slate-200 truncate">{lesson.title}</div>
                        <div className="text-[10px] text-slate-600 mt-0.5 truncate max-w-[220px]">
                          {lesson.content.slice(0, 60)}{lesson.content.length > 60 ? '…' : ''}
                        </div>
                      </td>
                      <td className="p-4 text-slate-400">{lesson.topic || '—'}</td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${SKILL_COLORS[lesson.skillType] || 'bg-slate-700/20 text-slate-400 border-slate-600/20'}`}>
                          {SKILL_LABELS[lesson.skillType] || lesson.skillType}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${LEVEL_COLORS[lesson.level] || 'bg-slate-700/20 text-slate-400 border-slate-600/20'}`}>
                          {lesson.level}
                        </span>
                      </td>
                      <td className="p-4">
                        {lesson.linkedQuizTitle ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold border bg-indigo-500/10 text-indigo-400 border-indigo-500/20 truncate max-w-[150px] block">
                            {lesson.linkedQuizTitle}
                          </span>
                        ) : (
                          <span className="text-slate-700 text-[10px] italic">Chưa liên kết</span>
                        )}
                      </td>
                      <td className="p-4 text-slate-500">
                        {lesson.createdAt ? new Date(lesson.createdAt).toLocaleDateString('vi-VN') : '—'}
                      </td>
                      <td className="p-4 pr-6">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => openDetail(lesson)}
                            title="Xem chi tiết"
                            className="p-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 transition-all cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => openEdit(lesson)}
                            title="Chỉnh sửa"
                            className="p-1.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 transition-all cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => openDelete(lesson)}
                            title="Xóa bài học"
                            className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-all cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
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

      {/* ══════ Create / Edit Modal ══════════════════════════════════════════ */}
      {(modalMode === 'create' || modalMode === 'edit') && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={closeModal} />
          <div className="relative z-10 w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col max-h-[92vh]">

            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-xl">
                  <BookOpen className="h-5 w-5" />
                </div>
                <h2 className="font-bold text-slate-100 text-lg">
                  {modalMode === 'create' ? 'Tạo bài học mới' : 'Chỉnh sửa bài học'}
                </h2>
              </div>
              <button onClick={closeModal} className="p-2 rounded-xl text-slate-500 hover:text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Form body */}
            <div className="overflow-y-auto flex-1 p-6 space-y-4">

              {/* Title */}
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">
                  Tiêu đề bài học <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="VD: Thì hiện tại hoàn thành trong tiếng Anh"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>

              {/* Topic */}
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">
                  Chủ đề (Topic)
                </label>
                <input
                  type="text"
                  value={form.topic}
                  onChange={(e) => setForm((f) => ({ ...f, topic: e.target.value }))}
                  placeholder="VD: Verb Tenses, Daily Life, Travel..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>

              {/* Skill Type + Level row */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">
                    Kỹ năng <span className="text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <select
                      value={form.skillType}
                      onChange={(e) => setForm((f) => ({ ...f, skillType: e.target.value }))}
                      className="w-full appearance-none bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 transition-colors cursor-pointer pr-10"
                    >
                      {SKILL_TYPES.slice(1).map((s) => (
                        <option key={s.value} value={s.value}>{s.label}</option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">
                    Cấp độ <span className="text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <select
                      value={form.level}
                      onChange={(e) => setForm((f) => ({ ...f, level: e.target.value, linkedQuizId: null }))}
                      className="w-full appearance-none bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 transition-colors cursor-pointer pr-10"
                    >
                      {LEVELS.slice(1).map((l) => (
                        <option key={l.value} value={l.value}>{l.label}</option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Linked Quiz dropdown — filtered by current lesson level */}
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">
                  Bộ đề kiểm tra đi kèm
                  <span className="ml-1.5 text-slate-600 normal-case font-normal">
                    (chỉ hiển thị bộ đề cùng cấp độ {form.level})
                  </span>
                </label>
                <div className="relative">
                  <select
                    value={form.linkedQuizId ?? ''}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        linkedQuizId: e.target.value === '' ? null : Number(e.target.value),
                      }))
                    }
                    disabled={isQuizzesLoading}
                    className="w-full appearance-none bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 transition-colors cursor-pointer pr-10 disabled:opacity-50"
                  >
                    <option value="">— Không liên kết bộ đề —</option>
                    {allQuizzes
                      .filter((q) => q.level === form.level)
                      .map((q) => (
                        <option key={q.id} value={q.id}>
                          {q.title}{q.maxScore != null ? ` (${q.maxScore} điểm)` : ''}
                          {q.timeLimitMinutes != null ? ` · ${q.timeLimitMinutes} phút` : ''}
                        </option>
                      ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
                </div>
                {allQuizzes.filter((q) => q.level === form.level).length === 0 && !isQuizzesLoading && (
                  <p className="text-[11px] text-amber-500/70 mt-1">
                    Chưa có bộ đề nào ở cấp độ {form.level}. Hãy tạo bộ đề trước trong mục "Ngân hàng câu hỏi".
                  </p>
                )}
              </div>

              {/* Content */}
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">
                  Nội dung bài học <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={form.content}
                  onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
                  rows={10}
                  placeholder="Nhập nội dung lý thuyết đầy đủ cho bài học này..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500 transition-colors resize-y leading-relaxed font-mono"
                />
                <p className="text-[11px] text-slate-600 mt-1">{form.content.length} ký tự</p>
              </div>

              {/* Error */}
              {saveError && (
                <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold px-4 py-3 rounded-xl">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  {saveError}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-800 shrink-0">
              <button
                onClick={closeModal}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-semibold transition-all cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-bold transition-all cursor-pointer"
              >
                {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                {modalMode === 'create' ? 'Tạo bài học' : 'Lưu thay đổi'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════ Delete Confirmation Modal ════════════════════════════════════ */}
      {modalMode === 'delete' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={closeModal} />
          <div className="relative z-10 w-full max-w-md bg-slate-900 border border-red-500/20 rounded-3xl shadow-2xl p-8 text-center">
            <div className="mx-auto w-16 h-16 bg-red-500/10 text-red-400 border border-red-500/20 rounded-2xl flex items-center justify-center mb-5">
              <Trash2 className="h-8 w-8" />
            </div>
            <h2 className="text-xl font-bold text-slate-100 mb-2">Xác nhận xóa bài học</h2>
            <p className="text-slate-400 text-sm mb-6">
              Hành động này sẽ xóa vĩnh viễn bài học <span className="font-bold text-slate-200">#{activeLessonId}</span> khỏi hệ thống và không thể hoàn tác.
            </p>

            {saveError && (
              <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold px-4 py-3 rounded-xl mb-4">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                {saveError}
              </div>
            )}

            <div className="flex gap-3 justify-center">
              <button
                onClick={closeModal}
                className="px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-semibold transition-all cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                onClick={handleDelete}
                disabled={isSaving}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-bold transition-all cursor-pointer"
              >
                {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                Xóa vĩnh viễn
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════ Detail View Modal ════════════════════════════════════════════ */}
      {modalMode === 'detail' && selectedLesson && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={closeModal} />
          <div className="relative z-10 w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col max-h-[92vh]">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-xl">
                  <BookOpen className="h-5 w-5" />
                </div>
                <h2 className="font-bold text-slate-100 text-lg">Chi tiết bài học</h2>
              </div>
              <button onClick={closeModal} className="p-2 rounded-xl text-slate-500 hover:text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Content Body */}
            <div className="overflow-y-auto flex-1 p-6 space-y-6">
              <div>
                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Tiêu đề bài học</div>
                <h3 className="text-xl font-extrabold text-slate-100 leading-snug">{selectedLesson.title}</h3>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="bg-slate-950/40 border border-slate-850 rounded-xl p-3">
                  <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Cấp độ</div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${LEVEL_COLORS[selectedLesson.level] || 'bg-slate-700/20 text-slate-400 border-slate-600/20'}`}>
                    {selectedLesson.level}
                  </span>
                </div>
                <div className="bg-slate-950/40 border border-slate-850 rounded-xl p-3">
                  <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Kỹ năng</div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${SKILL_COLORS[selectedLesson.skillType] || 'bg-slate-700/20 text-slate-400 border-slate-600/20'}`}>
                    {SKILL_LABELS[selectedLesson.skillType] || selectedLesson.skillType}
                  </span>
                </div>
                <div className="bg-slate-950/40 border border-slate-850 rounded-xl p-3">
                  <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Chủ đề</div>
                  <span className="text-xs font-semibold text-slate-350">{selectedLesson.topic || '—'}</span>
                </div>
              </div>

              {selectedLesson.linkedQuizTitle && (
                <div className="bg-indigo-950/20 border border-indigo-500/20 rounded-xl p-4">
                  <div className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider mb-1">Bộ đề kiểm tra liên kết</div>
                  <div className="text-xs font-bold text-slate-200 mt-1">{selectedLesson.linkedQuizTitle}</div>
                </div>
              )}

              <div>
                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">Nội dung bài học</div>
                <div className="bg-slate-950 border border-slate-850 rounded-xl p-4 max-h-[30vh] overflow-y-auto text-xs text-slate-350 leading-relaxed whitespace-pre-wrap font-mono">
                  {selectedLesson.content}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end px-6 py-4 border-t border-slate-800 shrink-0">
              <button
                onClick={closeModal}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-semibold transition-all cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminLessonsList;
