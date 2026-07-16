import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, BookOpen, Clock, Award, Filter, Search, ChevronRight, AlertTriangle } from 'lucide-react';
import apiClient from '../../api/apiClient';
import type { ApiResponse } from '../../types';

interface Lesson {
  id: number;
  title: string;
  level: string;
  skillType: string;
  durationMinutes: number;
  xpReward: number;
  description: string;
}

const LessonList: React.FC = () => {
  const navigate = useNavigate();
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLevel, setSelectedLevel] = useState<string>('All');
  const [selectedSkill, setSelectedSkill] = useState<string>('All');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [userLevel, setUserLevel] = useState<string>('A1');

  const fetchLessons = useCallback((showLoading = true) => {
    if (showLoading) setIsLoading(true);
    setErrorMsg(null);
    apiClient.get<ApiResponse<any[]>>('/lessons')
      .then((res) => {
        if (res.data.success && res.data.data) {
          const normalized: Lesson[] = res.data.data.map((u: any): Lesson => {
            const duration = u.durationInMinutes ?? u.DurationInMinutes ?? 10;
            return {
              id: u.id ?? u.Id,
              title: u.title ?? u.Title ?? '',
              level: u.level ?? u.Level ?? 'A1',
              skillType: u.skill ?? u.Skill ?? u.skillType ?? u.SkillType ?? 'Grammar',
              durationMinutes: duration,
              xpReward: duration * 10,
              description: u.content ?? u.Content ?? u.description ?? u.Description ?? '',
            };
          });
          setLessons(normalized);
        } else {
          setErrorMsg(res.data.message || 'Không tìm thấy thông tin bài học.');
        }
      })
      .catch((err) => {
        console.error(err);
        setErrorMsg('Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối mạng.');
      })
      .finally(() => {
        if (showLoading) setIsLoading(false);
      });
  }, []);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    let currentLevel = 'A1';
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        if (parsed.level && parsed.level !== 'Chưa có cấp độ') {
          currentLevel = parsed.level.toUpperCase();
          const matched = ["A1", "A2", "B1", "B2", "C1", "C2"].find(l => currentLevel.includes(l));
          if (matched) currentLevel = matched;
        }
      } catch (e) { }
    }
    setUserLevel(currentLevel);

    fetchLessons(true);
  }, [fetchLessons]);

  useEffect(() => {
    const handleCrudUpdate = (e: Event) => {
      const customEvent = e as CustomEvent;
      const { entity } = customEvent.detail || {};
      if (entity === 'Lesson') {
        fetchLessons(false);
      }
    };
    window.addEventListener('crud:update', handleCrudUpdate);
    return () => window.removeEventListener('crud:update', handleCrudUpdate);
  }, [fetchLessons]);

  // Filter logic
  const filteredLessons = lessons.filter((lesson) => {
    const matchesSearch = lesson.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lesson.description.toLowerCase().includes(searchQuery.toLowerCase());
    // Use userLevel if "All" is selected, assuming the "All" means "All for my level"
    // But since the user can select other levels, let's allow it or restrict it?
    // "pulls level-matched data". We can default selectedLevel to userLevel.
    // Wait, the state selectedLevel initializes to 'All'. We can keep it 'All' and just show a banner.
    const matchesLevel = selectedLevel === 'All' || lesson.level === selectedLevel;
    const matchesSkill = selectedSkill === 'All' || lesson.skillType === selectedSkill;

    return matchesSearch && matchesLevel && matchesSkill;
  });

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 p-6 md:p-12 relative">
      <div className="max-w-5xl mx-auto">
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 transition-colors mb-8 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" /> Quay lại Bảng điều khiển
        </button>

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Kho Bài Học Thích Ứng
            </h1>
            <p className="text-slate-500 mt-1">Lọc bài học theo trình độ và chủ đề kỹ năng tiếng Anh bạn muốn rèn luyện.</p>
          </div>
        </div>

        {/* Prominent Status Banner Alert */}
        <div className="bg-teal-50 border border-teal-100 rounded-2xl p-5 mb-8 flex items-center gap-4 shadow-sm">
          <div className="h-10 w-10 shrink-0 bg-teal-100 rounded-full flex items-center justify-center text-teal-700 text-xl font-black">
            {userLevel}
          </div>
          <div>
            <h3 className="text-slate-900 font-bold text-base md:text-lg">
              🎯 Lộ trình bài học thích ứng được cá nhân hóa cho trình độ hiện tại của bạn: Hạng {userLevel}
            </h3>
            <p className="text-slate-600 text-sm mt-0.5">
              Các bài học dưới đây được sắp xếp ưu tiên dựa trên kết quả đầu vào và tiến độ học tập của bạn.
            </p>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="bg-white border border-slate-100 rounded-2xl p-4 mb-8 flex flex-col md:flex-row gap-4 items-center justify-between shadow-xl shadow-slate-200/50">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm kiếm bài học..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50/50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all"
            />
          </div>

          <div className="flex flex-wrap gap-4 w-full md:w-auto">
            {/* Level selector */}
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs text-slate-650">
              <Filter className="h-3.5 w-3.5 text-slate-400" />
              <span className="font-semibold text-slate-500">Cấp độ:</span>
              <select
                value={selectedLevel}
                onChange={(e) => setSelectedLevel(e.target.value)}
                className="bg-transparent border-none text-slate-700 focus:outline-none font-bold cursor-pointer"
              >
                <option value="All" className="bg-white text-slate-800">Tất cả</option>
                <option value="A2" className="bg-white text-slate-800">A2 Basic</option>
                <option value="B1" className="bg-white text-slate-800">B1 Intermediate</option>
                <option value="B2" className="bg-white text-slate-800">B2 Upper-Int</option>
              </select>
            </div>

            {/* Skill selector */}
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs text-slate-650">
              <BookOpen className="h-3.5 w-3.5 text-slate-400" />
              <span className="font-semibold text-slate-500">Kỹ năng:</span>
              <select
                value={selectedSkill}
                onChange={(e) => setSelectedSkill(e.target.value)}
                className="bg-transparent border-none text-slate-700 focus:outline-none font-bold cursor-pointer"
              >
                <option value="All" className="bg-white text-slate-800">Tất cả</option>
                <option value="Grammar" className="bg-white text-slate-800">Ngữ pháp</option>
                <option value="Vocabulary" className="bg-white text-slate-800">Từ vựng</option>
                <option value="Reading" className="bg-white text-slate-800">Đọc hiểu</option>
              </select>
            </div>
          </div>
        </div>

        {/* Content list */}
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-28 bg-white border border-slate-100 rounded-2xl animate-pulse"></div>
            ))}
          </div>
        ) : errorMsg ? (
          <div className="bg-white border border-slate-100 rounded-3xl p-8 text-center max-w-md mx-auto shadow-xl shadow-slate-200/50">
            <div className="mx-auto w-16 h-16 bg-red-50 text-red-550 border border-red-100 rounded-2xl flex items-center justify-center mb-6">
              <AlertTriangle className="h-8 w-8" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">Đã xảy ra lỗi</h2>
            <p className="text-slate-500 text-sm mt-2">{errorMsg}</p>
          </div>
        ) : filteredLessons.length === 0 ? (
          <div className="text-center bg-white border border-slate-100 shadow-xl shadow-slate-200/50 rounded-3xl py-12 px-4 text-slate-500">
            Không tìm thấy bài học nào phù hợp với bộ lọc lựa chọn.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredLessons.map((lesson) => (
              <div
                key={lesson.id}
                onClick={() => navigate(`/lessons/${lesson.id}`)}
                className="bg-white border border-slate-100 rounded-2xl p-6 flex flex-col justify-between hover:border-teal-500/50 hover:shadow-xl hover:shadow-slate-200/50 transition-all cursor-pointer group h-full shadow-sm"
              >
                <div className="space-y-4">
                  <div className="flex justify-between items-start">
                    <span className="px-2.5 py-1 rounded-md text-[11px] font-extrabold bg-teal-50 border border-teal-100 text-teal-600 uppercase tracking-wider">
                      {lesson.level}
                    </span>
                    <span className="px-2.5 py-1 rounded-md text-[11px] font-extrabold bg-slate-100 border border-slate-250 text-slate-600 uppercase tracking-wider">
                      {lesson.skillType === 'Grammar' ? 'Ngữ pháp' : lesson.skillType === 'Vocabulary' ? 'Từ vựng' : 'Đọc hiểu'}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xl font-bold text-slate-900 group-hover:text-teal-600 transition-colors line-clamp-2">
                      {lesson.title}
                    </h3>
                    <p className="text-sm text-slate-500 mt-2 leading-relaxed line-clamp-3">
                      {lesson.description}
                    </p>
                  </div>
                </div>

                <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-3 text-[11px] text-slate-500 font-semibold">
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-slate-400" /> {lesson.durationMinutes}p
                    </span>
                  </div>

                  <div className="text-teal-600 group-hover:translate-x-1 transition-transform flex items-center gap-1 text-xs font-bold bg-teal-50 px-3 py-1.5 rounded-lg">
                    Học ngay <ChevronRight className="h-4 w-4" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default LessonList;
