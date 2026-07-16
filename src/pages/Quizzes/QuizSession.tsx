import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Award, CheckCircle, XCircle, AlertCircle, RefreshCw, Compass, AlertTriangle } from 'lucide-react';
import apiClient from '../../api/apiClient';
import type { ApiResponse } from '../../types';

interface QuizQuestion {
  id: number;
  text: string;
  readingText?: string;
  options: any[];
  correctOptionIndex: number;
  explanation: string;
}

interface QuizData {
  id: number;
  title: string;
  questions: QuizQuestion[];
  xpReward: number;
  level?: string;
}

interface QuizSubmissionResult {
  score: number | string;
  totalXP: number;
  earnedXP: number;
  passed: boolean;
}

const QuizSession: React.FC = () => {
  const params = useParams();
  console.log("CRITICAL ROUTER PARAMS DETECTED:", params);

  const targetId = params.id || params.quizId;
  const navigate = useNavigate();
  // We keep quizId for numeric API calls (like fetching the quiz) if needed, 
  // but we shouldn't arbitrarily fallback to 1 if it's a UUID string.
  // We'll let targetId handle the string/GUID values.
  const quizId = isNaN(Number(targetId)) ? targetId : Number(targetId) || 1;

  const [quiz, setQuiz] = useState<QuizData | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<QuizSubmissionResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Custom Modal States for premium feedback experience
  const [showResultModal, setShowResultModal] = useState(false);
  const [modalDetails, setModalDetails] = useState<{
    correctAnswers: number;
    totalQuestions: number;
    assignedLevel: string;
    score: number | string;
    passed?: boolean;
    isPlacement?: boolean;
  } | null>(null);

  useEffect(() => {
    console.log("Current Quiz Attempt ID from URL parameters:", targetId);
    setIsLoading(true);
    setErrorMsg(null);
    apiClient.get<ApiResponse<QuizData>>(`/quizzes/${quizId}`)
      .then((res) => {
        if (res.data.success && res.data.data) {
          setQuiz(res.data.data);
        } else {
          setErrorMsg(res.data.message || 'Không tìm thấy bài trắc nghiệm.');
        }
      })
      .catch((err) => {
        console.error(err);
        setErrorMsg('Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối mạng.');
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [quizId, targetId]);

  const handleSelectOption = (qId: number, optionIdx: number) => {
    if (isSubmitted) return;
    setSelectedAnswers(prev => ({
      ...prev,
      [qId]: optionIdx
    }));
  };

  const handleSubmitQuiz = async () => {
    if (isSubmitted || isSubmitting || !quiz) return;
    setIsSubmitting(true);

    try {
      if (!targetId) {
        alert("Lỗi: Không tìm thấy ID bài thi hợp lệ trên thanh URL!");
        return;
      }

      const isPlacement = quiz.level === 'PlacementTest' || quiz.title.toLowerCase().includes('placement');
      let response;

      if (isPlacement) {
        const placementPayload = Object.entries(selectedAnswers).map(([qId, aId]) => ({
          questionId: Number(qId),
          selectedOptionIndex: Number(aId)
        }));
        console.log("FINAL CLEAN PLACEMENT PAYLOAD DISPATCH:", placementPayload);
        response = await apiClient.post('/placement/submit', placementPayload);
      } else {
        const payload = {
          quizId: Number(targetId),
          answers: Object.entries(selectedAnswers).map(([qId, aId]) => ({
            questionId: Number(qId),
            selectedAnswerOptionId: Number(aId)
          }))
        };
        console.log("FINAL CLEAN QUIZ PAYLOAD DISPATCH:", payload);
        response = await apiClient.post(`/quizzes/${targetId}/submit`, payload);
      }

      const data = response.data.data || response.data;
      const assignedLevel = data.assignedLevel || data.cefrLevel || 'A1';
      const score = data.score ?? 0;
      const totalQuestions = quiz.questions.length;

      const correctAnswers = data.correctAnswers !== undefined
        ? data.correctAnswers
        : Math.round((Number(score) / 100) * totalQuestions);

      // Only sync level to localStorage if we leveled up or if it is a placement test
      if (assignedLevel && assignedLevel !== 'Chưa làm bài đánh giá') {
        const oldLevel = localStorage.getItem('user_level');
        if (isPlacement || oldLevel !== assignedLevel) {
          localStorage.setItem('user_level', assignedLevel);
          const userStr = localStorage.getItem('user');
          if (userStr) {
            try {
              const userObj = JSON.parse(userStr);
              userObj.level = assignedLevel;
              localStorage.setItem('user', JSON.stringify(userObj));
            } catch (e) {
              console.error("Failed to sync level to localStorage", e);
            }
          }
          window.dispatchEvent(new Event('placement:completed'));
        }
      }

      // Determine pass/fail status
      const passed = data.passed !== undefined ? data.passed : (Number(score) >= 50.0);

      setModalDetails({
        correctAnswers: correctAnswers || 0,
        totalQuestions: totalQuestions || 0,
        assignedLevel: assignedLevel || 'A1',
        score: score || 0,
        passed: passed,
        isPlacement: isPlacement
      });
      setShowResultModal(true);
    } catch (error: any) {
      console.error("SUBMISSION INTERCEPTION ERROR:", error);
      let fallbackMsg = error.response?.data?.message
        || error.response?.data
        || "Cấu trúc truyền tải dữ liệu bị lệch pha với Backend.";
      if (typeof fallbackMsg === 'object') {
        fallbackMsg = fallbackMsg.message || JSON.stringify(fallbackMsg);
      }
      alert(fallbackMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetQuiz = () => {
    setSelectedAnswers({});
    setIsSubmitted(false);
    setResult(null);
  };

  if (isLoading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-slate-50 p-6 md:p-12 flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  if (errorMsg || !quiz) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-slate-50 p-6 md:p-12 flex items-center justify-center">
        <div className="max-w-md w-full bg-white border border-slate-100 shadow-xl shadow-slate-200/50 rounded-3xl p-8 text-center">
          <div className="mx-auto w-16 h-16 bg-red-50 text-red-600 border border-red-100 rounded-2xl flex items-center justify-center mb-6">
            <AlertTriangle className="h-8 w-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Đã xảy ra lỗi</h2>
          <p className="text-slate-500 text-sm mt-2">{errorMsg || 'Không tìm thấy bài trắc nghiệm yêu cầu.'}</p>
          <button
            onClick={() => navigate(`/lessons/${quizId}`)}
            className="mt-6 px-6 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition-all border border-slate-200 hover:border-slate-300"
          >
            Quay lại bài học
          </button>
        </div>
      </div>
    );
  }

  const answeredAll = quiz.questions.every(q => selectedAnswers[q.id] !== undefined);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 p-6 md:p-12 relative font-sans">
      <div className="max-w-3xl mx-auto">
        <button
          onClick={() => navigate(`/lessons/${quizId}`)}
          className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 transition-colors mb-8 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" /> Quay lại bài học lý thuyết
        </button>

        {/* Title */}
        <div className="flex items-center justify-between border-b border-slate-200/80 pb-5 mb-8">
          <div className="flex items-center gap-4">
            <div className="p-3.5 bg-teal-50 text-teal-600 rounded-2xl border border-teal-100">
              <Compass className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-extrabold text-slate-900">{quiz.title}</h1>
              <p className="text-xs text-slate-500 mt-1">Luyện tập trắc nghiệm củng cố lý thuyết bài đã học.</p>
            </div>
          </div>
        </div>

        {/* Submit Results Overview */}
        {isSubmitted && result && (
          <div className={`p-6 rounded-3xl border mb-8 text-center flex flex-col items-center gap-3 ${result.passed ? 'bg-teal-50 border-teal-100' : 'bg-red-55 bg-red-50 border-red-100'
            }`}>
            <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Kết quả làm bài</span>
            <span className={`text-4xl font-extrabold ${result.passed ? 'text-teal-600' : 'text-red-650 text-red-600'}`}>
              {(Number(result.score) / 10).toFixed(1)} / 10
            </span>
            <p className="text-sm text-slate-700 font-medium">
              {result.passed
                ? `Xin chúc mừng! Bạn đã hoàn thành xuất sắc bài thi.`
                : 'Bạn chưa đạt yêu cầu vượt qua bài học (yêu cầu tối thiểu 50%). Vui lòng luyện tập lại.'
              }
            </p>
            <div className="flex gap-4 mt-2">
              <button
                onClick={handleResetQuiz}
                className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 active:scale-[0.99]"
              >
                <RefreshCw className="h-3.5 w-3.5 text-slate-500" /> Làm lại bài
              </button>
            </div>
          </div>
        )}

        {/* Questions list */}
        <div className="space-y-8">
          {quiz.questions.map((question, qIdx) => {
            const chosenOption = selectedAnswers[question.id];

            return (
              <div key={question.id} className="bg-white border border-slate-100 rounded-3xl p-6 relative shadow-xl shadow-slate-200/50">
                <span className="absolute top-6 right-6 text-xs text-slate-400 font-bold font-mono">
                  Câu {qIdx + 1}
                </span>

                {question.readingText && (
                  <div className="mb-5 p-5 bg-slate-50 border border-slate-200/60 rounded-2xl">
                    <span className="block text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2.5">
                      Bài đọc (Reading Passage)
                    </span>
                    <p className="text-xs text-slate-655 text-slate-600 leading-relaxed font-serif italic text-justify whitespace-pre-line">
                      {question.readingText}
                    </p>
                  </div>
                )}

                <h3 className="text-base font-bold text-slate-900 leading-relaxed pr-10 mb-5">
                  {question.text}
                </h3>

                {/* Options list */}
                <div className="space-y-3">
                  {question.options.map((opt: any, oIdx) => {
                    const optId = opt?.id ?? opt?.Id ?? oIdx; // Extract from DB entity property if exists
                    const optText = typeof opt === 'string' ? opt : (opt?.optionText ?? opt?.text ?? opt?.content ?? String(opt));

                    const isSelected = chosenOption === optId;
                    const isCorrectOption = (opt?.isCorrect === true) || (question.correctOptionIndex === oIdx);

                    let cardStyles = 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100/50 hover:border-slate-300 transition-all duration-200';
                    let markerStyles = 'border-slate-300 text-slate-400';

                    if (isSubmitted) {
                      if (isCorrectOption) {
                        cardStyles = 'bg-teal-50 border-teal-500 text-teal-700 font-semibold ring-1 ring-teal-500/20';
                        markerStyles = 'border-teal-500 text-teal-605 bg-teal-50';
                      } else if (isSelected) {
                        cardStyles = 'bg-red-50 border-red-500 text-red-700 font-semibold ring-1 ring-red-500/20';
                        markerStyles = 'border-red-500 text-red-505 bg-red-50';
                      } else {
                        cardStyles = 'bg-slate-50/20 border-slate-100 text-slate-400 opacity-50 pointer-events-none';
                        markerStyles = 'border-slate-200 text-slate-300';
                      }
                    } else if (isSelected) {
                      cardStyles = 'bg-teal-50 border-teal-505 border-teal-500 text-teal-750 font-semibold ring-1 ring-teal-500/20';
                      markerStyles = 'border-teal-500 text-teal-600 bg-teal-55 bg-teal-50/50';
                    }

                    return (
                      <div
                        key={optId}
                        onClick={() => handleSelectOption(question.id, optId)}
                        className={`p-3.5 rounded-xl border flex items-center gap-3 text-xs transition-all ${!isSubmitted ? 'cursor-pointer' : ''
                          } ${cardStyles}`}
                      >
                        <div className={`h-4.5 w-4.5 rounded-full border flex items-center justify-center shrink-0 text-[10px] font-bold ${markerStyles}`}>
                          {isSubmitted && isCorrectOption ? (
                            <CheckCircle className="h-4 w-4 text-teal-600" />
                          ) : isSubmitted && isSelected ? (
                            <XCircle className="h-4 w-4 text-red-500" />
                          ) : (
                            String.fromCharCode(65 + oIdx) // A, B, C, D
                          )}
                        </div>
                        <span>{optText}</span>
                      </div>
                    );
                  })}
                </div>

                {/* Question Explanation Box */}
                {isSubmitted && (
                  <div className="mt-5 p-4 bg-slate-50 rounded-2xl border border-slate-200/60 flex items-start gap-2.5">
                    <AlertCircle className="h-4.5 w-4.5 text-teal-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="block text-xs font-bold text-slate-700">Giải thích chi tiết</span>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">{question.explanation}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Action Button at bottom */}
        {!isSubmitted && (
          <div className="mt-8 flex justify-end">
            <button
              disabled={isSubmitting || !answeredAll}
              onClick={handleSubmitQuiz}
              className="px-8 py-3.5 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm rounded-xl shadow-md shadow-teal-600/10 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:scale-[0.98] transition-all"
            >
              {isSubmitting ? 'Đang nộp bài...' : 'Nộp bài trắc nghiệm'}
            </button>
          </div>
        )}

        {/* Beautiful Custom Result Overlay Modal */}
        {showResultModal && modalDetails && (
          <div className="fixed inset-0 bg-slate-955/40 bg-slate-950/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-white border border-slate-100 rounded-3xl p-8 shadow-xl shadow-slate-200/50 animate-in fade-in zoom-in duration-200 animate-duration-200">
              <div className="text-center mb-6">
                <span className="text-5xl mb-4 block">🎉</span>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Nộp Bài Thành Công!</h2>
                <p className="text-xs text-slate-500 mt-1">Hệ thống đã ghi nhận kết quả đánh giá của bạn.</p>
              </div>

              <div className="bg-slate-55 bg-slate-50 border border-slate-200/60 rounded-2xl p-5 mb-6 space-y-4">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-505 text-slate-500 font-medium">📊 Kết quả của bạn:</span>
                  <span className="text-teal-600 font-black text-base">
                    {modalDetails.correctAnswers}/{modalDetails.totalQuestions} câu đúng
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm border-t border-slate-200/60 pt-3 mt-3">
                  <span className="text-slate-500 font-medium">🎯 Điểm đánh giá:</span>
                  <span className="text-amber-600 font-black text-base">
                    {(Number(modalDetails.score) / 10).toFixed(1)} điểm
                  </span>
                </div>
                {modalDetails.isPlacement ? (
                  <div className="flex justify-between items-center text-sm border-t border-slate-200/60 pt-3">
                    <span className="text-slate-500 font-medium">🏆 Trình độ xếp lớp:</span>
                    <span className="text-teal-605 text-teal-600 font-black text-base">
                      Hạng {modalDetails.assignedLevel}
                    </span>
                  </div>
                ) : (
                  <div className="flex justify-between items-center text-sm border-t border-slate-200/60 pt-3">
                    <span className="text-slate-500 font-medium">🏆 Trạng thái:</span>
                    <span className={`font-black text-base ${modalDetails.passed ? 'text-teal-600' : 'text-red-500'}`}>
                      {modalDetails.passed ? 'PASS' : 'NOT PASS'}
                    </span>
                  </div>
                )}
              </div>

              <button
                onClick={() => {
                  setShowResultModal(false);
                  window.dispatchEvent(new Event('placement:completed')); // Double-ensure layout updates
                  navigate('/dashboard'); // Navigate directly without full page reload
                }}
                className="w-full py-4 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm rounded-xl shadow-md shadow-teal-600/10 active:scale-[0.98] transition-all text-center block"
              >
                Về Bảng Điều Khiển
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default QuizSession;
