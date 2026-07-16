import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, TrendingUp, CheckCircle,
  Circle, Lock, Award, BookOpen, Play, Loader2, Sparkles, AlertTriangle
} from 'lucide-react';
import apiClient from '../../api/apiClient';
import type { ApiResponse } from '../../types';

interface CEFRLevel {
  id: number;
  title: string;
  desc: string;
  status: 'Active' | 'Locked' | 'Completed';
  xpReward: number;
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

const LearningPaths: React.FC = () => {
  const navigate = useNavigate();
  const [cefrLevels, setCefrLevels] = useState<CEFRLevel[]>([]);
  const [learningPath, setLearningPath] = useState<LearningPath | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchPathData = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    setErrorMsg(null);
    try {
      // 1. Get profile details to obtain learnerProfileId
      const progressRes = await apiClient.get<ApiResponse<any>>('/progress/details');

      if (progressRes.data.success && progressRes.data.data) {
        const profileId = progressRes.data.data.learnerProfileId;

        // 2. Fetch current CEFR levels and detailed lesson chain in parallel
        const [levelsRes, pathRes] = await Promise.all([
          apiClient.get<ApiResponse<CEFRLevel[]>>('/learningpaths/current'),
          apiClient.get<ApiResponse<LearningPath>>(`/learningpaths/${profileId}`)
        ]);

        if (levelsRes.data.success && levelsRes.data.data) {
          setCefrLevels(levelsRes.data.data);
        }
        if (pathRes.data.success && pathRes.data.data) {
          setLearningPath(pathRes.data.data);
        }
      } else {
        setErrorMsg(progressRes.data.message || 'Không thể tải hồ sơ tiến trình người học.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Không thể kết nối đến máy chủ API để tải lộ trình học tập.');
    } finally {
      if (showLoading) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPathData(true);
  }, [fetchPathData]);

  useEffect(() => {
    const handleCrudUpdate = (e: Event) => {
      const customEvent = e as CustomEvent;
      const { entity } = customEvent.detail || {};
      if (entity === 'Lesson' || entity === 'Goal') {
        fetchPathData(false);
      }
    };
    window.addEventListener('crud:update', handleCrudUpdate);
    return () => window.removeEventListener('crud:update', handleCrudUpdate);
  }, [fetchPathData]);

  return (
    <div className="p-6 md:p-10 max-w-4xl mx-auto space-y-8">
      {/* Back Button & Title */}
      <div className="flex flex-col gap-4">
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 text-sm text-slate-505 text-slate-500 hover:text-slate-800 transition-colors mb-4 cursor-pointer w-fit"
        >
          <ArrowLeft className="h-4 w-4" /> Quay lại Bảng điều khiển
        </button>
        <div className="flex items-center gap-3">
          <div className="p-3 bg-teal-50 text-teal-650 rounded-2xl border border-teal-100">
            <TrendingUp className="h-8 w-8 text-teal-600" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Lộ Trình Học Tập Thích Ứng</h1>
            <p className="text-slate-500 text-sm mt-1">Bản đồ học tập cá nhân hoá do AI liên tục tinh chỉnh theo năng lực của bạn.</p>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-4">
          <Loader2 className="h-8 w-8 text-teal-600 animate-spin" />
          <span className="text-slate-500 text-sm">Đang tải bản đồ lộ trình học tập...</span>
        </div>
      ) : errorMsg ? (
        <div className="bg-white border border-slate-100 p-8 rounded-3xl text-center shadow-xl shadow-slate-200/50">
          <AlertTriangle className="h-10 w-10 text-red-500 mx-auto mb-4" />
          <p className="text-slate-900 font-bold">Lỗi tải dữ liệu</p>
          <p className="text-slate-500 text-sm mt-1">{errorMsg}</p>
        </div>
      ) : (
        <div className="space-y-10">

          {/* CEFR Level Roadmap Overview (Horizontal bar) */}
          <div className="bg-white border border-slate-100 p-6 rounded-3xl shadow-xl shadow-slate-200/50 space-y-4">
            <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-teal-600" /> Bản đồ chặng CEFR tổng quát
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {cefrLevels.map((lvl) => {
                const isActive = lvl.status === 'Active';
                const isCompleted = lvl.status === 'Completed';
                return (
                  <div
                    key={lvl.id}
                    className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${isActive
                        ? 'bg-teal-50 border-teal-205 border-teal-200 text-teal-700 shadow-sm shadow-teal-50/50'
                        : isCompleted
                          ? 'bg-slate-50/80 border-slate-200 text-slate-500 opacity-80'
                          : 'bg-slate-50/30 border-slate-150 text-slate-400'
                      }`}
                  >
                    <div>
                      <div className="flex justify-between items-start">
                        <h3 className="font-bold text-sm">{lvl.title}</h3>
                        {isActive && (
                          <span className="text-[8px] font-black uppercase tracking-wider bg-teal-600 text-white px-1.5 py-0.5 rounded">
                            Hiện tại
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">{lvl.desc}</p>
                    </div>

                    <div className="flex justify-end items-center text-[10px] font-bold">
                      <span>
                        {isCompleted ? 'Hoàn thành' : isActive ? 'Đang học' : 'Đang khoá'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Detailed Recommended Lessons Chain (Vertical Timeline) */}
          <div className="bg-white border border-slate-100 p-6 rounded-3xl shadow-xl shadow-slate-200/50 space-y-6">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-teal-600" /> Chuỗi bài học đề xuất thích ứng
            </h2>

            {!learningPath || !learningPath.items || learningPath.items.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-sm border border-dashed border-slate-200 rounded-2xl">
                Không tìm thấy bài học nào được đề xuất cho trình độ hiện tại.
              </div>
            ) : (
              <div className="relative border-l border-slate-200 ml-6 pl-8 space-y-8 py-2">
                {learningPath.items.map((item) => {
                  const isCompleted = item.status === 'Completed';
                  const isInProgress = item.status === 'InProgress';
                  const isLocked = item.status === 'Locked';

                  return (
                    <div key={item.sequenceOrder} className="relative">

                      {/* Left icon timeline dot */}
                      <div className={`absolute -left-[45px] top-1.5 rounded-full p-1 border bg-white transition-all ${isCompleted
                          ? 'text-teal-600 border-teal-500'
                          : isInProgress
                            ? 'text-teal-650 border-teal-500 ring-4 ring-teal-600/10 scale-110 shadow-lg'
                            : 'text-slate-400 border-slate-200'
                        }`}>
                      {isCompleted ? (
                          <CheckCircle className="h-4.5 w-4.5 fill-white text-teal-600" />
                        ) : isInProgress ? (
                          <span className="relative flex h-4.5 w-4.5 items-center justify-center">
                            <span className="animate-ping absolute inline-flex h-2.5 w-2.5 rounded-full bg-teal-400 opacity-75"></span>
                            <Circle className="h-4.5 w-4.5 fill-teal-50 text-teal-600" />
                          </span>
                        ) : (
                          <Lock className="h-4 w-4" />
                        )}
                      </div>

                      {/* Lesson content card */}
                      <div className={`p-5 rounded-2xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-6 ${isInProgress
                          ? 'bg-teal-50/40 border-teal-205 border-teal-200 shadow-sm shadow-teal-50/50'
                          : isCompleted
                            ? 'bg-slate-50/80 border-slate-200 opacity-90'
                            : 'bg-slate-50/30 border-slate-150 opacity-60'
                        }`}>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white text-slate-500 border border-slate-250 font-mono">
                              Bài {item.sequenceOrder}
                            </span>
                            {isCompleted && (
                              <span className="text-[9px] font-bold uppercase tracking-wider text-teal-650 text-teal-600">
                                Đã hoàn thành
                              </span>
                            )}
                            {isInProgress && (
                              <span className="text-[9px] font-bold uppercase tracking-wider text-teal-650 text-teal-600 animate-pulse">
                                Đang học
                              </span>
                            )}
                            {isLocked && (
                              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                                Đang khoá
                              </span>
                            )}
                          </div>
                          <h3 className={`font-bold text-sm ${isInProgress ? 'text-slate-900 font-semibold' : isCompleted ? 'text-slate-500' : 'text-slate-400'
                            }`}>
                            {item.lessonTitle}
                          </h3>
                        </div>

                        {/* Action buttons */}
                        {isInProgress && (
                          <button
                            onClick={() => navigate(`/lessons/${item.lessonId}`)}
                            className="flex items-center justify-center gap-2 px-5 py-2.5 bg-teal-600 text-white font-semibold rounded-xl text-xs hover:bg-teal-700 active:scale-[0.98] transition-all cursor-pointer shadow-md shadow-teal-600/10 shrink-0"
                          >
                            <Play className="h-3.5 w-3.5 fill-white text-white" /> Học ngay
                          </button>
                        )}

                        {isLocked && (
                          <div className="flex items-center gap-1 text-[11px] text-slate-400 shrink-0 font-semibold select-none">
                            <Lock className="h-3.5 w-3.5" /> Hoàn thành bài trước để mở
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
      )}
    </div>
  );
};

export default LearningPaths;
