import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ClipboardCheck, Play, ShieldAlert,
  AlertTriangle, BookOpenCheck,
  Loader2, ArrowRight, X
} from 'lucide-react';
import apiClient from '../../api/apiClient';
import type { ApiResponse } from '../../types';

// ─── Inline error banner component ───────────────────────────────────────────

const ErrorBanner: React.FC<{ msg: string; onDismiss: () => void }> = ({ msg, onDismiss }) => (
  <div className="flex items-start gap-3 bg-red-500/10 border border-red-500/30 text-red-300 rounded-2xl px-4 py-3.5 text-sm font-semibold mb-4 animate-in slide-in-from-top-2">
    <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-red-400" />
    <span className="flex-1 leading-relaxed">{msg}</span>
    <button onClick={onDismiss} className="text-red-500/60 hover:text-red-300 transition-colors cursor-pointer">
      <X className="h-4 w-4" />
    </button>
  </div>
);

const Placement: React.FC = () => {
  const navigate = useNavigate();

  // ── Pre-check and Quiz State
  const [checkLoading, setCheckLoading] = useState(true);
  const [loadingQuiz, setLoadingQuiz] = useState(true);
  const [alreadyTaken, setAlreadyTaken] = useState(false);
  const [placementQuiz, setPlacementQuiz] = useState<any | null>(null);

  // ── Error state
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const dismissError = useCallback(() => setErrorMsg(null), []);

  // ── Custom Modal state
  const [showInterceptModal, setShowInterceptModal] = useState(false);

  const handleStartPlacementTest = async () => {
    try {
      if (alreadyTaken) {
        setShowInterceptModal(true);
        return;
      }

      setLoadingQuiz(true);
      setErrorMsg(null);
      // Fetch from API first
      const res = await apiClient.get<ApiResponse<any>>('/quizzes/placement');
      const rawData = res.data?.data ?? res.data;
      const quizId = rawData?.id ?? rawData?.Id;
      console.log("CRITICAL: Navigating to placement quiz ID ->", quizId);
      if (quizId) {
        navigate(`/quizzes/attempt/${quizId}`);
      } else {
        alert("Hệ thống chưa tìm thấy bài kiểm tra đầu vào hợp lệ mang nhãn PlacementTest từ Admin!");
      }
    } catch (err: any) {
      console.error("Failed to start placement test:", err);
      const errMsg = err.response?.data?.message || err.message || "Hệ thống chưa tìm thấy bài kiểm tra đầu vào hợp lệ mang nhãn PlacementTest từ Admin!";
      setErrorMsg(errMsg);
    } finally {
      setLoadingQuiz(false);
    }
  };

  // ── Check status and fetch placement quiz on mount
  useEffect(() => {
    let active = true;

    const checkStatus = apiClient
      .get<ApiResponse<any>>('/quizzes/placement/check')
      .then((res) => {
        if (!active) return;
        const raw: any = res.data?.data ?? res.data;
        const hasTaken: boolean = raw?.hasCompleted ?? raw?.HasCompleted ?? false;
        setAlreadyTaken(hasTaken);
      })
      .catch(() => {
        if (!active) return;
        setAlreadyTaken(false);
      });

    const fetchQuiz = async () => {
      try {
        const res = await apiClient.get<ApiResponse<any>>('/quizzes/placement');
        if (!active) return;

        console.log("All available quizzes on frontend:", res.data);

        const raw = res.data?.data ?? res.data;
        if (raw) {
          setPlacementQuiz(raw);
        } else {
          console.warn("No placement quiz found in response.");
        }
      } catch (err) {
        console.error('Failed to resolve placement quiz:', err);
        if (active) {
          setErrorMsg('Không thể tải thông tin bài kiểm tra đầu vào. Vui lòng liên hệ Admin.');
        }
      } finally {
        if (active) {
          setLoadingQuiz(false);
        }
      }
    };

    Promise.all([checkStatus, fetchQuiz()]).finally(() => {
      if (active) {
        setCheckLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  // ═══════════════════════════════════════════════════════════════════════════
  // RENDER: Loading State
  // ═══════════════════════════════════════════════════════════════════════════
  if (checkLoading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-slate-955 flex items-center justify-center">
        <Loader2 className="h-8 w-8 text-purple-400 animate-spin" />
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // RENDER: Already Taken State
  // ═══════════════════════════════════════════════════════════════════════════
  if (alreadyTaken) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-slate-950 p-6 md:p-12 flex items-center justify-center">
        <div className="max-w-2xl w-full">
          <div className="bg-slate-900 border border-emerald-500/20 rounded-3xl p-8 md:p-12 text-center shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-emerald-500 to-teal-500" />

            <div className="mx-auto w-20 h-20 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-3xl flex items-center justify-center mb-6">
              <BookOpenCheck className="h-10 w-10" />
            </div>

            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-100 mb-3">
              Đánh Giá Đầu Vào Đã Hoàn Thành
            </h1>

            <div className="bg-emerald-500/5 border border-emerald-500/15 rounded-2xl p-5 mt-6 mb-8">
              <p className="text-sm text-slate-300 leading-relaxed text-center">
                Bạn đã thực hiện bài đánh giá năng lực đầu vào thành công. Hệ thống đã xác định trình độ hiện tại của bạn.
                <br />
                <span className="font-semibold text-emerald-400 mt-2 block">
                  Vui lòng chuyển sang mục Lộ trình học tập để tiếp tục!
                </span>
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={() => navigate('/learning-paths')}
                className="flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm transition-all shadow-lg shadow-emerald-600/15 cursor-pointer"
              >
                Xem Lộ trình học tập <ArrowRight className="h-4 w-4" />
              </button>
              <button
                onClick={() => navigate('/progress')}
                className="flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-sm transition-all border border-slate-700 cursor-pointer"
              >
                Xem Tiến độ của tôi
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // RENDER: Welcome Screen
  // ═══════════════════════════════════════════════════════════════════════════
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-955 p-6 md:p-12 flex items-center justify-center relative">
      {/* Intercept Custom Modal Overlay */}
      {showInterceptModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 backdrop-blur-sm px-4">
          <div className="bg-slate-900 border border-purple-500/30 rounded-3xl p-6 md:p-8 max-w-sm w-full shadow-2xl relative animate-in zoom-in-95 duration-200 text-center">
            <div className="mx-auto w-16 h-16 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-full flex items-center justify-center mb-5 shadow-inner">
              <ShieldAlert className="h-8 w-8" />
            </div>
            <h3 className="text-xl font-bold text-slate-100 mb-2">Thông Báo</h3>
            <p className="text-sm text-slate-400 mb-6 leading-relaxed">
              Bạn đã thực hiện bài kiểm tra đánh giá năng lực đầu vào này rồi và không thể thực hiện lại lần hai.
            </p>
            <button
              onClick={() => setShowInterceptModal(false)}
              className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-purple-600/20 cursor-pointer"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}

      <div className="max-w-2xl w-full">
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 md:p-12 text-center shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />

          <div className="mx-auto w-16 h-16 bg-purple-500/10 text-purple-400 border border-purple-500/20 rounded-2xl flex items-center justify-center mb-6">
            <ClipboardCheck className="h-8 w-8" />
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
            Đánh Giá Trình Độ Đầu Vào Thích Ứng
          </h1>

          <p className="text-slate-400 mt-4 max-w-lg mx-auto text-sm leading-relaxed">
            Hệ thống sẽ cung cấp một số câu hỏi trắc nghiệm tiếng Anh thích ứng. Mô hình AI sẽ kiểm tra năng lực ngữ pháp,
            từ vựng và nghe hiểu để cá nhân hóa lộ trình của riêng bạn.
          </p>

          {/* Pre-start error banner */}
          {errorMsg && (
            <div className="mt-4 max-w-md mx-auto">
              <ErrorBanner msg={errorMsg} onDismiss={dismissError} />
            </div>
          )}

          {/* Info box */}
          <div className="mt-8 bg-slate-950 border border-slate-800 rounded-2xl p-4 max-w-md mx-auto flex items-start gap-3 text-left">
            <ShieldAlert className="text-amber-500 h-5 w-5 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-bold text-slate-300">Lưu ý trước khi làm bài</p>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Bài kiểm tra chạy trong tối đa 10 phút. Câu hỏi sẽ thay đổi độ khó tùy theo câu trả lời trước của bạn.
                <span className="block mt-1 font-semibold text-amber-400/80">
                  Bài đánh giá chỉ có thể thực hiện một lần duy nhất.
                </span>
              </p>
            </div>
          </div>

          {/* CTA buttons */}
          <div className="mt-10 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={handleStartPlacementTest}
              disabled={loadingQuiz || !placementQuiz}
              className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-white font-bold text-sm transition-all shadow-lg shadow-purple-500/15 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loadingQuiz ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Đang tải đề thi...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" /> Bắt đầu đánh giá
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Placement;
