import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, LineChart, CheckCircle2, Circle, Lock, Award, BookOpen } from 'lucide-react';
import apiClient from '../../api/apiClient';

const LEVEL_SEQUENCE = ["A1", "A2", "B1", "B2", "C1", "C2"];
const LEVEL_DESCRIPTIONS: Record<string, string> = {
  "A1": "Nền tảng cơ bản: Từ vựng hàng ngày và cấu trúc câu đơn giản.",
  "A2": "Sơ cấp: Giao tiếp cơ bản trong các tình huống quen thuộc.",
  "B1": "Trung cấp: Hiểu và diễn đạt ý kiến trong môi trường làm việc/học tập.",
  "B2": "Trung cao cấp: Giao tiếp trôi chảy và tự nhiên với người bản xứ.",
  "C1": "Cao cấp: Sử dụng ngôn ngữ linh hoạt cho các mục đích học thuật/chuyên môn.",
  "C2": "Thành thạo: Hiểu dễ dàng hầu hết mọi thứ nghe và đọc được."
};

const LearningPaths: React.FC = () => {
  const navigate = useNavigate();
  const [userLevel, setUserLevel] = useState<string>('A1');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Attempt to read from localStorage first
    const storedUser = localStorage.getItem('user');
    let currentLevel = 'A1';
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        if (parsed.level && parsed.level !== 'Chưa có cấp độ') {
          currentLevel = parsed.level.toUpperCase();
        }
      } catch (e) {}
    }
    
    // Validate level format
    if (!LEVEL_SEQUENCE.includes(currentLevel)) {
        // Fallback mapping if backend sends something like "B1 Intermediate"
        const matched = LEVEL_SEQUENCE.find(l => currentLevel.includes(l));
        currentLevel = matched || 'A1';
    }
    
    setUserLevel(currentLevel);

    // Optionally fetch fresh profile to ensure no stale data
    apiClient.get('/auth/me')
      .then(res => {
        const data = res.data?.data || res.data;
        if (data && data.level && data.level !== 'Chưa có cấp độ') {
            let fetchedLevel = data.level.toUpperCase();
            const matched = LEVEL_SEQUENCE.find(l => fetchedLevel.includes(l));
            if (matched) {
                setUserLevel(matched);
                // Update local storage to keep it fresh
                if (storedUser) {
                    const parsed = JSON.parse(storedUser);
                    parsed.level = fetchedLevel;
                    localStorage.setItem('user', JSON.stringify(parsed));
                }
            }
        }
      })
      .catch(() => {}) // Ignore fetch errors, fallback to local
      .finally(() => setIsLoading(false));
      
  }, []);

  const activeLevelIndex = LEVEL_SEQUENCE.indexOf(userLevel);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-950 p-6 md:p-12 relative">
      <div className="max-w-3xl mx-auto">
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 text-sm text-slate-400 hover:text-slate-200 transition-colors mb-8 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" /> Quay lại Bảng điều khiển
        </button>

        <div className="flex items-center gap-4 mb-10">
          <div className="p-4 bg-amber-500/10 text-amber-400 rounded-2xl border border-amber-500/20">
            <LineChart className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
              Lộ Trình Học Tập Cá Nhân Hóa
            </h1>
            <p className="text-slate-400 mt-1">Roadmap thích ứng tự động thiết lập điểm bắt đầu dựa trên năng lực của bạn.</p>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-32 bg-slate-900 border border-slate-850 rounded-2xl animate-pulse"></div>
            ))}
          </div>
        ) : (
          <div className="relative border-l-2 border-slate-800 ml-6 pl-8 space-y-10 py-2">
            {LEVEL_SEQUENCE.map((lvl, idx) => {
              const isPassed = idx < activeLevelIndex;
              const isActive = idx === activeLevelIndex;
              const isLocked = idx > activeLevelIndex;

              return (
                <div key={lvl} className="relative">
                  {/* Indicator Icon overlay */}
                  <div className={`absolute -left-12.5 top-1 rounded-full p-1.5 border-2 bg-slate-950 transition-all ${
                    isPassed 
                      ? 'text-slate-500 border-slate-700' 
                      : isActive 
                        ? 'text-purple-400 border-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.5)] scale-110' 
                        : 'text-slate-600 border-slate-800'
                  }`}>
                    {isPassed ? (
                      <CheckCircle2 className="h-4.5 w-4.5 fill-slate-900" />
                    ) : isLocked ? (
                      <Lock className="h-4.5 w-4.5" />
                    ) : (
                      <Circle className="h-4.5 w-4.5 fill-purple-500/20" />
                    )}
                  </div>

                  <div className={`p-6 rounded-2xl border transition-all ${
                    isActive 
                      ? 'bg-slate-900 border-purple-500/50 shadow-lg shadow-purple-500/10' 
                      : isPassed
                        ? 'bg-slate-950/50 border-slate-800 opacity-60'
                        : 'bg-slate-900/60 border-slate-850 opacity-80'
                  }`}>
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <h3 className={`font-bold text-lg flex items-center gap-2 ${isActive ? 'text-purple-300' : isPassed ? 'text-slate-400' : 'text-slate-200'}`}>
                          Hạng {lvl}
                          {isActive && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 uppercase tracking-wide">
                              Trình độ hiện tại
                            </span>
                          )}
                        </h3>
                        <p className="text-sm text-slate-450 mt-1 leading-relaxed">
                          {LEVEL_DESCRIPTIONS[lvl]}
                        </p>
                      </div>
                      {!isPassed && (
                        <span className="text-xs font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-lg shrink-0 flex items-center gap-1">
                          <Award className="h-3.5 w-3.5" /> +{(idx + 1) * 500} XP
                        </span>
                      )}
                    </div>

                    {isPassed && (
                      <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-400 font-semibold">
                        <CheckCircle2 className="h-4 w-4" /> Bỏ qua qua bài kiểm tra đầu vào
                      </div>
                    )}

                    {isActive && (
                      <div className="mt-6 flex gap-3">
                        <button 
                          onClick={() => navigate('/lessons')}
                          className="px-6 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-purple-600/20 flex items-center gap-2 cursor-pointer"
                        >
                          <BookOpen className="h-4 w-4" /> Tiếp tục lộ trình
                        </button>
                      </div>
                    )}

                    {isLocked && (
                      <div className="mt-4 text-xs text-slate-550 flex items-center gap-1 font-semibold">
                        <Lock className="h-3.5 w-3.5" /> Cần đạt cấp độ trước để mở khóa
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default LearningPaths;
