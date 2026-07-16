import React, { useState, useEffect, useCallback } from 'react';
import {
  ClipboardCheck, Search, Plus, X, HelpCircle,
  Filter, AlertCircle, Save, AlertTriangle, ArrowLeft,
  Edit2, Trash2, ChevronDown, ChevronUp, Check
} from 'lucide-react';
import apiClient from '../../api/apiClient';
import type { ApiResponse } from '../../types';

interface AnswerOption {
  id: number;
  optionText: string;
  isCorrect: boolean;
}

interface QuestionItem {
  id: number;
  quizId: number;
  content: string;
  readingText: string;
  skill: string;
  topic: string;
  level: string;
  correctAnswer: string;
  explanation: string;
  options: AnswerOption[];
  score: number;
}

interface QuizItem {
  id: number;
  title: string;
  description: string;
  durationMinutes: number;
  passingScore: number;
  maxScore: number;
  level: string;
}

interface BatchQuestionInput {
  content: string;
  readingText: string;
  skill: 'Grammar' | 'Vocabulary' | 'Reading';
  topic: string;
  optA: string;
  optB: string;
  optC: string;
  optD: string;
  correctIdx: number;
  explanation: string;
  score: number;
}

const skillMapping: Record<string, number> = {
  Listening: 0,
  Reading: 1,
  Speaking: 2,
  Writing: 3,
  Grammar: 4,
  Vocabulary: 5,
  General: 6
};

const levelMapping: Record<string, number> = {
  A1: 0,
  A2: 1,
  B1: 2,
  B2: 3,
  C1: 4,
  C2: 5,
  PlacementTest: 6,
};

const QuestionsList: React.FC = () => {
  // Data lists
  const [quizzes, setQuizzes] = useState<QuizItem[]>([]);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);

  // Navigation & UI control states
  const [selectedQuizId, setSelectedQuizId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSkill, setSelectedSkill] = useState<string>('All');

  // Modals visibility
  const [isQuizModalOpen, setIsQuizModalOpen] = useState(false);
  const [isQuestionModalOpen, setIsQuestionModalOpen] = useState(false);

  // Form states - Quiz Package
  const [newQuizTitle, setNewQuizTitle] = useState('');
  const [newQuizDesc, setNewQuizDesc] = useState('');
  const [newQuizTime, setNewQuizTime] = useState(30);
  const [newQuizPassing, setNewQuizPassing] = useState(50);
  const [newQuizMaxScore, setNewQuizMaxScore] = useState<number>(10);
  const [newQuizLevel, setNewQuizLevel] = useState<'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2' | 'PlacementTest'>('B1');
  const [quizFormError, setQuizFormError] = useState<string | null>(null);
  const [isQuizEditMode, setIsQuizEditMode] = useState(false);
  const [editingQuizId, setEditingQuizId] = useState<number | null>(null);

  // Form states - Single Question Edit
  const [newQText, setNewQText] = useState('');
  const [newQReadingText, setNewQReadingText] = useState('');
  const [newQLevel, setNewQLevel] = useState<'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2' | 'PlacementTest'>('B1');
  const [newQSkill, setNewQSkill] = useState<'Grammar' | 'Vocabulary' | 'Reading'>('Grammar');
  const [newQTopic, setNewQTopic] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctIdx, setCorrectIdx] = useState(0);
  const [explanation, setExplanation] = useState('');
  const [newQScore, setNewQScore] = useState<number>(1);
  const [qFormError, setQFormError] = useState<string | null>(null);
  const [isQuestionEditMode, setIsQuestionEditMode] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<number | null>(null);
  const [expandedQuestionId, setExpandedQuestionId] = useState<number | null>(null);

  // Form states - Batch Question Addition
  const [batchQuestions, setBatchQuestions] = useState<BatchQuestionInput[]>([
    {
      content: '',
      readingText: '',
      skill: 'Grammar',
      topic: '',
      optA: '',
      optB: '',
      optC: '',
      optD: '',
      correctIdx: 0,
      explanation: '',
      score: 1
    }
  ]);

  const loadAllData = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    setErrorMsg(null);
    try {
      const [quizzesRes, questionsRes] = await Promise.all([
        apiClient.get<ApiResponse<QuizItem[]>>('/quizzes'),
        apiClient.get<ApiResponse<QuestionItem[]>>('/questions')
      ]);

      if (quizzesRes.data.success && questionsRes.data.success) {
        setQuizzes(quizzesRes.data.data || []);
        setQuestions(questionsRes.data.data || []);
      } else {
        setErrorMsg('Lỗi phản hồi dữ liệu từ máy chủ.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại kết nối mạng.');
    } finally {
      if (showLoading) setIsLoading(false);
    }
  }, []);

  // Load initial data
  useEffect(() => {
    loadAllData(true);
  }, [loadAllData]);

  useEffect(() => {
    const handleCrudUpdate = (e: Event) => {
      const customEvent = e as CustomEvent;
      const { entity } = customEvent.detail || {};
      if (entity === 'Question' || entity === 'Quiz') {
        loadAllData(false);
      }
    };
    window.addEventListener('crud:update', handleCrudUpdate);
    return () => window.removeEventListener('crud:update', handleCrudUpdate);
  }, [loadAllData]);

  // Submit or update Quiz Package
  const handleSaveQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuizFormError(null);

    if (!newQuizTitle.trim() || !newQuizDesc.trim()) {
      setQuizFormError('Vui lòng nhập đầy đủ tên và mô tả bộ đề.');
      return;
    }

    const payload = {
      title: newQuizTitle.trim(),
      description: newQuizDesc.trim(),
      durationMinutes: Number(newQuizTime),
      passingScore: Number(newQuizPassing),
      maxScore: Number(newQuizMaxScore),
      level: levelMapping[newQuizLevel]
    };

    try {
      if (isQuizEditMode && editingQuizId !== null) {
        const res = await apiClient.put<ApiResponse<QuizItem>>(`/quizzes/${editingQuizId}`, {
          id: editingQuizId,
          ...payload
        });
        if (res.data.success && res.data.data) {
          setQuizzes(prev => prev.map(q => q.id === editingQuizId ? res.data.data! : q));
          resetQuizForm();
        } else {
          throw new Error(res.data.message || 'Lỗi cập nhật bộ đề');
        }
      } else {
        const res = await apiClient.post<ApiResponse<QuizItem>>('/quizzes', payload);
        if (res.data.success && res.data.data) {
          setQuizzes(prev => [...prev, res.data.data!]);
          resetQuizForm();
        } else {
          throw new Error(res.data.message || 'Lỗi thêm bộ đề');
        }
      }
    } catch (err: any) {
      console.error(err);
      const serverMsg = err.response?.data?.message;
      setQuizFormError(serverMsg || `Không thể ${isQuizEditMode ? 'cập nhật' : 'tạo'} bộ đề. Vui lòng kết nối mạng và thử lại.`);
    }
  };

  const handleDeleteQuiz = async (id: number) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa bộ đề này và tất cả câu hỏi liên quan?')) {
      return;
    }
    try {
      const res = await apiClient.delete<ApiResponse<boolean>>(`/quizzes/${id}`);
      if (res.data.success) {
        setQuizzes(prev => prev.filter(q => q.id !== id));
        if (selectedQuizId === id) {
          setSelectedQuizId(null);
        }
      } else {
        alert(res.data.message || 'Lỗi khi xóa bộ đề.');
      }
    } catch (err) {
      console.error(err);
      alert('Không thể kết nối đến máy chủ để xóa bộ đề.');
    }
  };

  const resetQuizForm = () => {
    setNewQuizTitle('');
    setNewQuizDesc('');
    setNewQuizTime(30);
    setNewQuizPassing(50);
    setNewQuizMaxScore(10);
    setNewQuizLevel('B1');
    setIsQuizEditMode(false);
    setEditingQuizId(null);
    setQuizFormError(null);
    setIsQuizModalOpen(false);
  };

  // Submit batch or update single Question inside Package
  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setQFormError(null);

    if (!selectedQuizId) return;

    if (isQuestionEditMode) {
      // Single question edit
      if (!newQText.trim() || !optA.trim() || !optB.trim() || !optC.trim() || !optD.trim() || !explanation.trim() || !newQTopic.trim()) {
        setQFormError('Vui lòng điền đầy đủ nội dung câu hỏi, chủ đề, đáp án và giải thích.');
        return;
      }
      if (newQSkill === 'Reading' && !newQReadingText.trim()) {
        setQFormError('Vui lòng nhập nội dung bài đọc cho câu hỏi đọc hiểu.');
        return;
      }

      const opts = [optA.trim(), optB.trim(), optC.trim(), optD.trim()];
      const correctAnswerText = opts[correctIdx];

      const payload = {
        quizId: selectedQuizId,
        content: newQText.trim(),
        readingText: newQSkill === 'Reading' ? newQReadingText.trim() : null,
        skill: skillMapping[newQSkill],
        topic: newQTopic.trim(),
        level: levelMapping[newQLevel],
        correctAnswer: correctAnswerText,
        explanation: explanation.trim(),
        options: opts,
        correctOptionIndex: correctIdx,
        score: Number(newQScore)
      };

      try {
        if (editingQuestionId !== null) {
          const response = await apiClient.put<ApiResponse<QuestionItem>>(`/questions/${editingQuestionId}`, {
            id: editingQuestionId,
            ...payload
          });
          if (response.data.success && response.data.data) {
            setQuestions(prev => prev.map(q => q.id === editingQuestionId ? response.data.data! : q));
            resetQuestionForm();
          } else {
            throw new Error(response.data.message || 'Lỗi cập nhật câu hỏi');
          }
        }
      } catch (err: any) {
        console.error(err);
        setQFormError(`Không thể cập nhật câu hỏi. Vui lòng thử lại.`);
      }
    } else {
      // Batch questions creation
      const hasInvalid = batchQuestions.some(bq =>
        !bq.content.trim() ||
        !bq.optA.trim() ||
        !bq.optB.trim() ||
        !bq.optC.trim() ||
        !bq.optD.trim() ||
        !bq.explanation.trim() ||
        !bq.topic.trim() ||
        (bq.skill === 'Reading' && !bq.readingText.trim())
      );

      if (hasInvalid) {
        setQFormError('Vui lòng điền đầy đủ tất cả các trường cho mọi câu hỏi trong danh sách (bao gồm bài đọc nếu là kỹ năng đọc hiểu).');
        return;
      }

      const payload = batchQuestions.map(bq => {
        const opts = [bq.optA.trim(), bq.optB.trim(), bq.optC.trim(), bq.optD.trim()];
        return {
          content: bq.content.trim(),
          readingText: bq.skill === 'Reading' ? bq.readingText.trim() : null,
          skill: skillMapping[bq.skill],
          topic: bq.topic.trim(),
          level: levelMapping[newQLevel],
          correctAnswer: opts[bq.correctIdx],
          explanation: bq.explanation.trim(),
          options: opts,
          correctOptionIndex: bq.correctIdx,
          score: Number(bq.score)
        };
      });

      try {
        const response = await apiClient.post<ApiResponse<boolean>>(`/quizzes/${selectedQuizId}/questions`, payload);
        if (response.data.success) {
          const questionsRes = await apiClient.get<ApiResponse<QuestionItem[]>>('/questions');
          if (questionsRes.data.success) {
            setQuestions(questionsRes.data.data || []);
          }
          resetQuestionForm();
        } else {
          throw new Error(response.data.message || 'Lỗi lưu loạt câu hỏi');
        }
      } catch (err: any) {
        console.error(err);
        setQFormError('Không thể thêm các câu hỏi vào bộ đề. Vui lòng thử lại.');
      }
    }
  };

  const openEditQuestionModal = (q: QuestionItem) => {
    setIsQuestionEditMode(true);
    setEditingQuestionId(q.id);
    setNewQText(q.content);
    setNewQReadingText(q.readingText || '');
    setNewQLevel(q.level as any);
    setNewQSkill(q.skill as any);
    setNewQTopic(q.topic);
    setExplanation(q.explanation);
    setNewQScore(q.score || 1);

    if (q.options && q.options.length >= 4) {
      setOptA(q.options[0].optionText);
      setOptB(q.options[1].optionText);
      setOptC(q.options[2].optionText);
      setOptD(q.options[3].optionText);

      const correctIndex = q.options.findIndex(o => o.isCorrect);
      setCorrectIdx(correctIndex !== -1 ? correctIndex : 0);
    } else {
      setOptA('');
      setOptB('');
      setOptC('');
      setOptD('');
      setCorrectIdx(0);
    }

    setIsQuestionModalOpen(true);
  };

  const handleDeleteQuestion = async (id: number) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa câu hỏi này khỏi bộ đề?')) {
      return;
    }
    try {
      const res = await apiClient.delete<ApiResponse<boolean>>(`/questions/${id}`);
      if (res.data.success) {
        setQuestions(prev => prev.filter(q => q.id !== id));
        if (expandedQuestionId === id) {
          setExpandedQuestionId(null);
        }
      } else {
        alert(res.data.message || 'Lỗi khi xóa câu hỏi.');
      }
    } catch (err) {
      console.error(err);
      alert('Không thể kết nối đến máy chủ để xóa câu hỏi.');
    }
  };

  const resetQuestionForm = () => {
    setNewQText('');
    setNewQReadingText('');
    setNewQLevel('B1');
    setNewQSkill('Grammar');
    setNewQTopic('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
    setCorrectIdx(0);
    setExplanation('');
    setNewQScore(1);
    setIsQuestionEditMode(false);
    setEditingQuestionId(null);
    setQFormError(null);
    setBatchQuestions([
      {
        content: '',
        readingText: '',
        skill: 'Grammar',
        topic: '',
        optA: '',
        optB: '',
        optC: '',
        optD: '',
        correctIdx: 0,
        explanation: '',
        score: 1
      }
    ]);
    setIsQuestionModalOpen(false);
  };

  const updateBatchQuestion = (index: number, key: keyof BatchQuestionInput, value: any) => {
    setBatchQuestions(prev => prev.map((q, idx) => idx === index ? { ...q, [key]: value } : q));
  };

  const getQuestionsCount = (quizId: number) => {
    return questions.filter(q => q.quizId === quizId).length;
  };

  // Filters for Level 2 (Questions)
  const currentQuiz = quizzes.find(q => q.id === selectedQuizId);
  const quizQuestions = questions.filter(q => q.quizId === selectedQuizId);

  const filteredQuestions = quizQuestions.filter((q) => {
    const contentText = q.content || '';
    const explanationText = q.explanation || '';
    const topicText = q.topic || '';

    const matchesSearch = contentText.toLowerCase().includes(searchQuery.toLowerCase()) ||
      explanationText.toLowerCase().includes(searchQuery.toLowerCase()) ||
      topicText.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSkill = selectedSkill === 'All' || q.skill === selectedSkill;

    return matchesSearch && matchesSkill;
  });

  const getCorrectLetter = (q: QuestionItem) => {
    if (!q.options) return '';
    const idx = q.options.findIndex(o => o.isCorrect);
    return idx !== -1 ? String.fromCharCode(65 + idx) : '';
  };

  const getSkillLabel = (skill: string) => {
    if (skill === 'Grammar') return 'Ngữ pháp';
    if (skill === 'Vocabulary' || skill === 'Vocab') return 'Từ vựng';
    if (skill === 'Reading') return 'Đọc hiểu';
    return skill;
  };

  // Score Validation Calculations
  const existingSum = quizQuestions.reduce((sum, q) => sum + (q.score || 0), 0);
  const newBatchSum = batchQuestions.reduce((sum, q) => sum + Number(q.score || 0), 0);
  const totalSum = existingSum + newBatchSum;

  const existingSumWithoutCurrent = quizQuestions.filter(q => q.id !== editingQuestionId).reduce((sum, q) => sum + (q.score || 0), 0);
  const editTotalSum = existingSumWithoutCurrent + Number(newQScore);

  const quizMaxScore = currentQuiz?.maxScore || 10;
  const isCurrentScoreValid = isQuestionEditMode
    ? Math.abs(editTotalSum - quizMaxScore) < 0.001
    : Math.abs(totalSum - quizMaxScore) < 0.001;

  const currentTotalSum = isQuestionEditMode ? editTotalSum : totalSum;

  if (isLoading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-slate-50 p-6 flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-slate-50 flex items-center justify-center p-6 font-sans">
        <div className="max-w-md w-full bg-white border border-slate-100 shadow-xl shadow-slate-200/50 rounded-3xl p-8 text-center">
          <div className="mx-auto w-16 h-16 bg-red-50 text-red-600 border border-red-100 rounded-2xl flex items-center justify-center mb-6">
            <AlertTriangle className="h-8 w-8" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Đã xảy ra lỗi</h2>
          <p className="text-slate-500 text-sm mt-2">{errorMsg}</p>
          <button
            onClick={loadAllData}
            className="mt-6 px-6 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-350 text-slate-700 rounded-xl text-xs font-bold transition-all duration-200 active:scale-[0.99]"
          >
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 p-6 md:p-12 relative font-sans">
      <div className="max-w-6xl mx-auto">

        {/* LEVEL 1: EXAM PACKAGES VIEW (Danh sách bộ đề) */}
        {selectedQuizId === null ? (
          <div>
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-teal-50 text-teal-600 rounded-2xl border border-teal-100">
                  <ClipboardCheck className="h-8 w-8" />
                </div>
                <div>
                  <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                    Quản Lý Bộ Đề & Đề Thi
                  </h1>
                  <p className="text-slate-500 mt-1">Quản lý danh sách các bộ đề học tập thích ứng theo từng trình độ.</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsQuizEditMode(false);
                  setEditingQuizId(null);
                  setNewQuizTitle('');
                  setNewQuizDesc('');
                  setNewQuizTime(30);
                  setNewQuizPassing(50);
                  setNewQuizMaxScore(10);
                  setNewQuizLevel('B1');
                  setIsQuizModalOpen(true);
                }}
                className="px-5 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition-all shadow-md shadow-teal-600/10 flex items-center gap-2 cursor-pointer active:scale-[0.98]"
              >
                <Plus className="h-4.5 w-4.5" /> Tạo bộ đề mới
              </button>
            </div>

            {/* Packages Grid */}
            {quizzes.length === 0 ? (
              <div className="text-center bg-white border border-slate-100 shadow-xl shadow-slate-200/50 rounded-3xl py-16 text-slate-500">
                Chưa có bộ đề thi nào được khởi tạo. Hãy tạo bộ đề đầu tiên!
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {quizzes.map((quiz) => {
                  const qCount = getQuestionsCount(quiz.id);
                  const levelLabel = quiz.level || 'Chung';
                  return (
                    <div
                      key={quiz.id}
                      className="bg-white border border-slate-100 shadow-xl shadow-slate-200/50 rounded-2xl p-6 flex flex-col justify-between hover:border-teal-500/30 transition-all duration-200 group relative overflow-hidden"
                    >
                      <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-teal-500 to-emerald-400"></div>

                      <div className="mb-4">
                        <div className="flex justify-between items-start gap-2 mb-3">
                          <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-teal-50 border border-teal-100 text-teal-600 uppercase">
                            Level: {levelLabel}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setIsQuizEditMode(true);
                                setEditingQuizId(quiz.id);
                                setNewQuizTitle(quiz.title);
                                setNewQuizDesc(quiz.description);
                                setNewQuizTime(quiz.durationMinutes || 30);
                                setNewQuizPassing(quiz.passingScore || 50);
                                setNewQuizMaxScore(quiz.maxScore || 10);
                                setNewQuizLevel((quiz.level || 'B1') as any);
                                setIsQuizModalOpen(true);
                              }}
                              title="Sửa bộ đề"
                              className="p-1 text-slate-400 hover:text-teal-600 hover:bg-slate-50 rounded transition-colors cursor-pointer"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteQuiz(quiz.id);
                              }}
                              title="Xóa bộ đề"
                              className="p-1 text-slate-400 hover:text-red-600 hover:bg-slate-50 rounded transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                            <span className="text-[10px] text-slate-400 font-semibold font-mono ml-1">
                              #{quiz.id}
                            </span>
                          </div>
                        </div>

                        <h3 className="text-lg font-bold text-slate-900 group-hover:text-teal-600 transition-colors">
                          {quiz.title}
                        </h3>

                        <p className="text-xs text-slate-500 mt-2 line-clamp-2 leading-relaxed h-8">
                          {quiz.description}
                        </p>

                        <div className="grid grid-cols-4 gap-2 my-6 p-3 bg-slate-50 rounded-xl border border-slate-100 text-center">
                          <div>
                            <span className="block text-[8px] font-bold text-slate-450 uppercase">Số câu hỏi</span>
                            <span className="block text-xs font-black text-slate-800 mt-1">{qCount} câu</span>
                          </div>
                          <div>
                            <span className="block text-[8px] font-bold text-slate-450 uppercase">Thời gian</span>
                            <span className="block text-xs font-black text-slate-800 mt-1">{quiz.durationMinutes || 30} m</span>
                          </div>
                          <div>
                            <span className="block text-[8px] font-bold text-slate-450 uppercase">Điểm đạt</span>
                            <span className="block text-xs font-black text-slate-800 mt-1">{quiz.passingScore || 50}%</span>
                          </div>
                          <div>
                            <span className="block text-[8px] font-bold text-slate-450 uppercase">Tối đa</span>
                            <span className="block text-xs font-black text-slate-800 mt-1">{quiz.maxScore || 10} đ</span>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          setSelectedQuizId(quiz.id);
                          setSearchQuery('');
                          setSelectedSkill('All');
                        }}
                        className="w-full py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-900 rounded-xl text-xs font-bold transition-all border border-slate-200/60 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        Quản lý câu hỏi &rarr;
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (

          /* LEVEL 2: DETAILED QUESTIONS LIST (Danh sách câu hỏi của bộ đề) */
          <div>
            {/* Breadcrumb / Navigation */}
            <button
              onClick={() => setSelectedQuizId(null)}
              className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 transition-colors mb-6 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4 text-slate-400" /> Quay lại danh sách bộ đề
            </button>

            {/* Header info */}
            <div className="bg-white border border-slate-100 shadow-xl shadow-slate-200/50 rounded-3xl p-6 md:p-8 mb-8 relative overflow-hidden">
              <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-teal-500 to-emerald-400"></div>

              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-teal-50 border border-teal-100 text-teal-600 uppercase">
                      Level: {currentQuiz?.level || 'Chung'}
                    </span>
                    <span className="text-xs text-slate-500 font-semibold">
                      Tổng số: {quizQuestions.length} câu hỏi (Đạt {existingSum} / {quizMaxScore} điểm)
                    </span>
                  </div>
                  <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">{currentQuiz?.title}</h1>
                  <p className="text-xs text-slate-550 mt-1.5 leading-relaxed max-w-2xl">{currentQuiz?.description}</p>
                </div>

                <button
                  onClick={() => {
                    setIsQuestionEditMode(false);
                    setEditingQuestionId(null);
                    setNewQLevel((currentQuiz?.level || 'B1') as any);
                    setBatchQuestions([
                      {
                        content: '',
                        readingText: '',
                        skill: 'Grammar',
                        topic: '',
                        optA: '',
                        optB: '',
                        optC: '',
                        optD: '',
                        correctIdx: 0,
                        explanation: '',
                        score: 1
                      }
                    ]);
                    setIsQuestionModalOpen(true);
                  }}
                  className="px-5 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition-all shadow-md shadow-teal-600/10 flex items-center gap-2 cursor-pointer shrink-0 self-start md:self-center active:scale-[0.98]"
                >
                  <Plus className="h-4.5 w-4.5" /> Thêm loạt câu hỏi mới
                </button>
              </div>
            </div>

            {/* Filters Toolbar */}
            <div className="bg-white border border-slate-100 shadow-xl shadow-slate-200/50 rounded-2xl p-4 mb-6 flex flex-col md:flex-row gap-4 items-center justify-between">
              <div className="relative w-full md:w-80">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Tìm kiếm nội dung, chủ đề câu hỏi..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all duration-200"
                />
              </div>

              <div className="flex items-center gap-2 bg-white border border-slate-200 px-3 py-1.5 rounded-xl text-xs">
                <Filter className="h-3.5 w-3.5 text-slate-400" />
                <span className="font-semibold text-slate-500">Bộ lọc kỹ năng:</span>
                <select
                  value={selectedSkill}
                  onChange={(e) => setSelectedSkill(e.target.value)}
                  className="bg-transparent border-none text-slate-700 focus:outline-none font-bold cursor-pointer"
                >
                  <option value="All">Tất cả</option>
                  <option value="Grammar">Ngữ pháp</option>
                  <option value="Vocabulary">Từ vựng</option>
                  <option value="Reading">Đọc hiểu</option>
                </select>
              </div>
            </div>

            {/* Questions Table */}
            {filteredQuestions.length === 0 ? (
              <div className="text-center bg-white border border-slate-100 shadow-xl shadow-slate-200/50 rounded-3xl py-12 text-slate-450">
                Không tìm thấy câu hỏi nào trong bộ đề này.
              </div>
            ) : (
              <div className="bg-white border border-slate-100 rounded-3xl overflow-hidden shadow-xl shadow-slate-200/50">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/50 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                        <th className="p-4 pl-6">ID</th>
                        <th className="p-4 w-4/12">Nội dung câu hỏi</th>
                        <th className="p-4">Cấp độ</th>
                        <th className="p-4">Chuyên đề / Chủ đề</th>
                        <th className="p-4">Điểm số</th>
                        <th className="p-4">Đáp án đúng</th>
                        <th className="p-4 pr-6 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="text-xs text-slate-650 divide-y divide-slate-100">
                      {filteredQuestions.map((q) => {
                        const correctLetter = getCorrectLetter(q);
                        const isExpanded = expandedQuestionId === q.id;
                        return (
                          <React.Fragment key={q.id}>
                            <tr className="hover:bg-slate-50/50 transition-colors">
                              <td className="p-4 pl-6 font-mono text-slate-400">#{q.id}</td>
                              <td className="p-4 pr-6 font-medium text-slate-800">
                                <div className="line-clamp-2" title={q.content}>{q.content}</div>
                              </td>
                              <td className="p-4">
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-50 border border-slate-200 text-slate-600 uppercase">
                                  {q.level}
                                </span>
                              </td>
                              <td className="p-4">
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 border border-teal-100 text-teal-600 uppercase mr-1">
                                  {getSkillLabel(q.skill)}
                                </span>
                                <span className="text-[10px] text-slate-450 font-bold italic">
                                  {q.topic}
                                </span>
                              </td>
                              <td className="p-4">
                                <span className="font-bold text-slate-700 bg-slate-50 px-2 py-0.5 rounded border border-slate-100">
                                  {q.score || 0} đ
                                </span>
                              </td>
                              <td className="p-4 font-semibold text-emerald-600">
                                {correctLetter ? `${correctLetter}. ` : ''}{q.correctAnswer}
                              </td>
                              <td className="p-4 pr-6 text-right text-slate-450">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    onClick={() => setExpandedQuestionId(isExpanded ? null : q.id)}
                                    title={isExpanded ? "Thu gọn" : "Xem chi tiết"}
                                    className="p-1 text-slate-400 hover:text-teal-600 hover:bg-slate-50 rounded transition-colors cursor-pointer"
                                  >
                                    {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                                  </button>
                                  <button
                                    onClick={() => openEditQuestionModal(q)}
                                    title="Sửa câu hỏi"
                                    className="p-1 text-slate-400 hover:text-teal-600 hover:bg-slate-50 rounded transition-colors cursor-pointer"
                                  >
                                    <Edit2 className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteQuestion(q.id)}
                                    title="Xóa câu hỏi"
                                    className="p-1 text-slate-400 hover:text-red-650 hover:bg-slate-50 rounded transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                            {isExpanded && (
                              <tr className="bg-slate-50/30">
                                <td colSpan={7} className="p-6 border-t border-b border-slate-100">
                                  <div className="bg-white border border-slate-100 rounded-2xl p-5 space-y-4 shadow-sm">
                                    <div>
                                      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">
                                        Danh sách đáp án lựa chọn
                                      </h4>
                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {q.options && q.options.map((opt, oIdx) => {
                                          const letter = String.fromCharCode(65 + oIdx);
                                          return (
                                            <div
                                              key={opt.id || oIdx}
                                              className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs transition-colors ${opt.isCorrect
                                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700 font-semibold'
                                                  : 'bg-white border-slate-200 text-slate-650'
                                                }`}
                                            >
                                              <span className={`inline-flex items-center justify-center w-5 h-5 rounded-md text-[10px] font-bold ${opt.isCorrect
                                                  ? 'bg-emerald-100 text-emerald-700'
                                                  : 'bg-slate-100 text-slate-400'
                                                }`}>
                                                {letter}
                                              </span>
                                              <span className="flex-1 break-words">{opt.optionText}</span>
                                              {opt.isCorrect && (
                                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8px] font-bold bg-emerald-100 text-emerald-700 uppercase tracking-wide">
                                                  <Check className="h-2.5 w-2.5" /> Đúng
                                                </span>
                                              )}
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>

                                    {q.readingText && (
                                      <div className="pb-3 mb-3 border-b border-slate-100">
                                        <h4 className="text-[10px] font-black text-slate-450 uppercase tracking-wider mb-1.5">
                                          Bài đọc (Reading Passage)
                                        </h4>
                                        <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200/50 whitespace-pre-line font-serif italic text-justify">
                                          {q.readingText}
                                        </p>
                                      </div>
                                    )}

                                    {q.explanation && (
                                      <div className="pt-3 border-t border-slate-100">
                                        <h4 className="text-[10px] font-black text-slate-450 uppercase tracking-wider mb-1.5">
                                          Giải thích đáp án
                                        </h4>
                                        <p className="text-xs text-slate-650 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200/50 whitespace-pre-line">
                                          {q.explanation}
                                        </p>
                                      </div>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* MODAL 1: CREATE OR EDIT EXAM PACKAGE (Tạo hoặc Sửa bộ đề) */}
        {isQuizModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm" onClick={resetQuizForm}></div>

            <div className="relative w-full max-w-md bg-white border border-slate-100 rounded-3xl overflow-hidden shadow-2xl z-10">
              <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <ClipboardCheck className="h-5 w-5 text-teal-600" /> {isQuizEditMode ? 'Chỉnh Sửa Bộ Đề Thi' : 'Tạo Bộ Đề Thi Mới'}
                </h3>
                <button onClick={resetQuizForm} className="text-slate-400 hover:text-slate-800">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSaveQuiz} className="p-6 space-y-4">
                {quizFormError && (
                  <div className="p-3 bg-red-50 border border-red-150 text-red-650 rounded-xl text-xs flex items-center gap-2">
                    <AlertCircle className="h-4.5 w-4.5" />
                    <span>{quizFormError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Tên bộ đề</label>
                  <input
                    type="text"
                    value={newQuizTitle}
                    onChange={(e) => setNewQuizTitle(e.target.value)}
                    placeholder="Ví dụ: Bộ đề ôn tập B1 số 1..."
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all duration-200"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Mô tả chi tiết</label>
                  <textarea
                    rows={2}
                    value={newQuizDesc}
                    onChange={(e) => setNewQuizDesc(e.target.value)}
                    placeholder="Nhập mục đích, yêu cầu của bộ đề..."
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all duration-200"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Trình độ / Cấp độ</label>
                    <select
                      value={newQuizLevel}
                      onChange={(e) => setNewQuizLevel(e.target.value as any)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-700 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all duration-200 font-bold cursor-pointer"
                    >
                      <option value="A1">A1 Beginner</option>
                      <option value="A2">A2 Elementary</option>
                      <option value="B1">B1 Intermediate</option>
                      <option value="B2">B2 Upper-Intermediate</option>
                      <option value="C1">C1 Advanced</option>
                      <option value="C2">C2 Proficiency</option>
                      <option value="PlacementTest">⭐ Bài kiểm tra đầu vào</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Điểm số tối đa</label>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="10"
                      value={newQuizMaxScore}
                      onChange={(e) => setNewQuizMaxScore(Number(e.target.value))}
                      className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all duration-200"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Thời gian (phút)</label>
                    <input
                      type="number"
                      value={newQuizTime}
                      min={5}
                      max={180}
                      onChange={(e) => setNewQuizTime(Number(e.target.value))}
                      className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2 text-xs text-slate-900 font-bold focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all duration-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Tỷ lệ đạt (%)</label>
                    <input
                      type="number"
                      value={newQuizPassing}
                      min={10}
                      max={100}
                      onChange={(e) => setNewQuizPassing(Number(e.target.value))}
                      className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2 text-xs text-slate-900 font-bold focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all duration-200"
                    />
                  </div>
                </div>

                <div className="flex gap-3 pt-4 border-t border-slate-100">
                  <button
                    type="submit"
                    className="flex-1 py-3 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-teal-600/10 flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98]"
                  >
                    <Save className="h-4.5 w-4.5" /> {isQuizEditMode ? 'Lưu thay đổi' : 'Tạo bộ đề'}
                  </button>
                  <button
                    type="button"
                    onClick={resetQuizForm}
                    className="flex-1 py-3 bg-white hover:bg-slate-50 text-slate-500 border border-slate-200 rounded-xl text-xs font-bold transition-all duration-200 active:scale-[0.99]"
                  >
                    Hủy bỏ
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 2: BATCH ADD OR EDIT QUESTION (Thêm loạt hoặc Sửa câu hỏi) */}
        {isQuestionModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm" onClick={resetQuestionForm}></div>

            <div className="relative w-full max-w-4xl bg-white border border-slate-100 rounded-3xl overflow-hidden shadow-2xl z-10 max-h-[90vh] flex flex-col">
              {/* Modal header */}
              <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <HelpCircle className="h-5 w-5 text-teal-600" /> {isQuestionEditMode ? 'Chỉnh Sửa Câu Hỏi' : 'Thêm Loạt Câu Hỏi Vào Đề Thi'}
                </h3>
                <button onClick={resetQuestionForm} className="text-slate-400 hover:text-slate-800">
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Form body */}
              <form onSubmit={handleSaveQuestion} className="p-6 space-y-4 overflow-y-auto flex-1 bg-slate-50/30">
                {qFormError && (
                  <div className="p-3 bg-red-50 border border-red-150 text-red-650 rounded-xl text-xs flex items-center gap-2">
                    <AlertCircle className="h-4.5 w-4.5" />
                    <span>{qFormError}</span>
                  </div>
                )}

                {isQuestionEditMode ? (
                  /* SINGLE QUESTION EDIT VIEW */
                  <div className="space-y-4 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
                    {newQSkill === 'Reading' && (
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Bài đọc (Reading Passage)</label>
                        <textarea
                          rows={6}
                          value={newQReadingText}
                          onChange={(e) => setNewQReadingText(e.target.value)}
                          placeholder="Nhập nội dung bài đọc tổng quan ở đây..."
                          className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all duration-200 font-serif italic"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Câu hỏi</label>
                      <textarea
                        rows={2}
                        value={newQText}
                        onChange={(e) => setNewQText(e.target.value)}
                        placeholder="Nhập nội dung câu hỏi..."
                        className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all duration-200"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Mức độ khó (CEFR)</label>
                        <select
                          value={newQLevel}
                          onChange={(e) => setNewQLevel(e.target.value as any)}
                          disabled={true}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-400 focus:outline-none cursor-not-allowed font-bold"
                        >
                          <option value="A1">A1 Beginner</option>
                          <option value="A2">A2 Elementary</option>
                          <option value="B1">B1 Intermediate</option>
                          <option value="B2">B2 Upper-Intermediate</option>
                          <option value="C1">C1 Advanced</option>
                          <option value="C2">C2 Proficiency</option>
                          <option value="PlacementTest">⭐ Bài kiểm tra đầu vào</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Chuyên đề kỹ năng</label>
                        <select
                          value={newQSkill}
                          onChange={(e) => setNewQSkill(e.target.value as any)}
                          className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-700 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 font-bold cursor-pointer"
                        >
                          <option value="Grammar">Ngữ pháp</option>
                          <option value="Vocabulary">Từ vựng</option>
                          <option value="Reading">Đọc hiểu</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Chủ đề (Topic)</label>
                        <input
                          type="text"
                          value={newQTopic}
                          onChange={(e) => setNewQTopic(e.target.value)}
                          placeholder="Ví dụ: Past Simple..."
                          className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all duration-200"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Điểm số</label>
                        <input
                          type="number"
                          step="any"
                          min="0.1"
                          value={newQScore}
                          onChange={(e) => setNewQScore(Number(e.target.value))}
                          className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 font-bold focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 transition-all duration-200"
                        />
                      </div>
                    </div>

                    <div className="space-y-3">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Tùy chọn câu trả lời</label>
                      <div className="space-y-2">
                        <div className="flex gap-2 items-center">
                          <span className="text-xs font-bold text-slate-400 w-4">A</span>
                          <input
                            type="text"
                            value={optA}
                            onChange={(e) => setOptA(e.target.value)}
                            placeholder="Nội dung đáp án A..."
                            className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600"
                          />
                        </div>
                        <div className="flex gap-2 items-center">
                          <span className="text-xs font-bold text-slate-400 w-4">B</span>
                          <input
                            type="text"
                            value={optB}
                            onChange={(e) => setOptB(e.target.value)}
                            placeholder="Nội dung đáp án B..."
                            className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600"
                          />
                        </div>
                        <div className="flex gap-2 items-center">
                          <span className="text-xs font-bold text-slate-400 w-4">C</span>
                          <input
                            type="text"
                            value={optC}
                            onChange={(e) => setOptC(e.target.value)}
                            placeholder="Nội dung đáp án C..."
                            className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600"
                          />
                        </div>
                        <div className="flex gap-2 items-center">
                          <span className="text-xs font-bold text-slate-400 w-4">D</span>
                          <input
                            type="text"
                            value={optD}
                            onChange={(e) => setOptD(e.target.value)}
                            placeholder="Nội dung đáp án D..."
                            className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Đáp án đúng</label>
                        <select
                          value={correctIdx}
                          onChange={(e) => setCorrectIdx(Number(e.target.value))}
                          className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-700 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 font-bold"
                        >
                          <option value={0}>Tùy chọn A</option>
                          <option value={1}>Tùy chọn B</option>
                          <option value={2}>Tùy chọn C</option>
                          <option value={3}>Tùy chọn D</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Giải thích đáp án</label>
                      <textarea
                        rows={2}
                        value={explanation}
                        onChange={(e) => setExplanation(e.target.value)}
                        placeholder="Giải thích tại sao đáp án lựa chọn là chính xác..."
                        className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600"
                      />
                    </div>
                  </div>
                ) : (
                  /* BATCH QUESTIONS CREATION WORKSPACE */
                  <div className="space-y-6">
                    <div className="space-y-4">
                      {batchQuestions.map((bq, index) => (
                        <div key={index} className="bg-white border border-slate-100 shadow-sm rounded-2xl p-5 space-y-4 relative">
                          <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                            <span className="text-xs font-bold text-slate-450">Câu hỏi #{index + 1}</span>
                            {batchQuestions.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setBatchQuestions(prev => prev.filter((_, i) => i !== index));
                                }}
                                className="text-[10px] font-extrabold text-red-600 hover:text-red-700 transition-colors uppercase tracking-wider"
                              >
                                Xóa câu hỏi này
                              </button>
                            )}
                          </div>

                          {bq.skill === 'Reading' && (
                            <div>
                              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Bài đọc (Reading Passage)</label>
                              <textarea
                                rows={4}
                                value={bq.readingText}
                                onChange={(e) => updateBatchQuestion(index, 'readingText', e.target.value)}
                                placeholder="Nhập nội dung bài đọc tổng quan cho câu hỏi này..."
                                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 font-serif italic"
                              />
                            </div>
                          )}

                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Nội dung câu hỏi</label>
                            <textarea
                              rows={2}
                              value={bq.content}
                              onChange={(e) => updateBatchQuestion(index, 'content', e.target.value)}
                              placeholder="Nhập nội dung câu hỏi..."
                              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600"
                            />
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <div>
                              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Kỹ năng chuyên đề</label>
                              <select
                                value={bq.skill}
                                onChange={(e) => updateBatchQuestion(index, 'skill', e.target.value as any)}
                                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 font-bold"
                              >
                                <option value="Grammar">Ngữ pháp</option>
                                <option value="Vocabulary">Từ vựng</option>
                                <option value="Reading">Đọc hiểu</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Chủ đề (Topic)</label>
                              <input
                                type="text"
                                value={bq.topic}
                                onChange={(e) => updateBatchQuestion(index, 'topic', e.target.value)}
                                placeholder="Ví dụ: Past Simple"
                                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Điểm số câu này</label>
                              <input
                                type="number"
                                step="any"
                                min="0.1"
                                value={bq.score}
                                onChange={(e) => updateBatchQuestion(index, 'score', Number(e.target.value))}
                                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-bold focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600"
                              />
                            </div>
                          </div>

                          <div className="space-y-2">
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Các tùy chọn đáp án</label>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              <div className="flex gap-2 items-center">
                                <span className="text-[10px] font-bold text-slate-400 w-3">A</span>
                                <input
                                  type="text"
                                  value={bq.optA}
                                  onChange={(e) => updateBatchQuestion(index, 'optA', e.target.value)}
                                  placeholder="Đáp án A"
                                  className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600"
                                />
                              </div>
                              <div className="flex gap-2 items-center">
                                <span className="text-[10px] font-bold text-slate-400 w-3">B</span>
                                <input
                                  type="text"
                                  value={bq.optB}
                                  onChange={(e) => updateBatchQuestion(index, 'optB', e.target.value)}
                                  placeholder="Đáp án B"
                                  className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600"
                                />
                              </div>
                              <div className="flex gap-2 items-center">
                                <span className="text-[10px] font-bold text-slate-400 w-3">C</span>
                                <input
                                  type="text"
                                  value={bq.optC}
                                  onChange={(e) => updateBatchQuestion(index, 'optC', e.target.value)}
                                  placeholder="Đáp án C"
                                  className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600"
                                />
                              </div>
                              <div className="flex gap-2 items-center">
                                <span className="text-[10px] font-bold text-slate-400 w-3">D</span>
                                <input
                                  type="text"
                                  value={bq.optD}
                                  onChange={(e) => updateBatchQuestion(index, 'optD', e.target.value)}
                                  placeholder="Đáp án D"
                                  className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600"
                                />
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Đáp án đúng</label>
                              <select
                                value={bq.correctIdx}
                                onChange={(e) => updateBatchQuestion(index, 'correctIdx', Number(e.target.value))}
                                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 font-bold"
                              >
                                <option value={0}>Tùy chọn A</option>
                                <option value={1}>Tùy chọn B</option>
                                <option value={2}>Tùy chọn C</option>
                                <option value={3}>Tùy chọn D</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Giải thích lý do đúng</label>
                              <input
                                type="text"
                                value={bq.explanation}
                                onChange={(e) => updateBatchQuestion(index, 'explanation', e.target.value)}
                                placeholder="Giải thích lý do lựa chọn chính xác..."
                                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setBatchQuestions(prev => [
                        ...prev,
                        {
                          content: '',
                          readingText: '',
                          skill: 'Grammar',
                          topic: '',
                          optA: '',
                          optB: '',
                          optC: '',
                          optD: '',
                          correctIdx: 0,
                          explanation: '',
                          score: 1
                        }
                      ])}
                      className="w-full py-3 bg-white hover:bg-slate-50 border border-dashed border-slate-200 text-slate-600 hover:text-slate-900 rounded-2xl text-xs font-bold transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" /> + Thêm câu hỏi mới
                    </button>
                  </div>
                )}

                {/* Score validation and submission buttons (Sticky Footer Area) */}
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mt-6 shadow-sm">
                  <div className="text-xs">
                    <div className="font-bold text-slate-800">
                      Tổng điểm hiện tại: <span className={isCurrentScoreValid ? 'text-emerald-600 font-extrabold' : 'text-amber-600 font-extrabold'}>{currentTotalSum}</span> / Điểm tối đa của bộ đề: <span className="text-slate-900">{quizMaxScore}</span>
                    </div>
                    {!isCurrentScoreValid && (
                      <div className="text-[10px] text-amber-600 mt-1">
                        * Tổng điểm của các câu hỏi (Cũ: {existingSum} đ + Mới: {isQuestionEditMode ? newQScore : newBatchSum} đ) phải bằng chính xác điểm tối đa của bộ đề ({quizMaxScore} đ).
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2 w-full md:w-auto shrink-0 justify-end">
                    <button
                      type="submit"
                      disabled={!isCurrentScoreValid}
                      className={`px-6 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-1.5 cursor-pointer ${isCurrentScoreValid
                          ? 'bg-teal-600 hover:bg-teal-700 text-white shadow-teal-600/10 active:scale-[0.98]'
                          : 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none'
                        }`}
                    >
                      <Save className="h-4.5 w-4.5" /> {isQuestionEditMode ? 'Cập nhật câu hỏi' : 'Lưu toàn bộ câu hỏi'}
                    </button>
                    <button
                      type="button"
                      onClick={resetQuestionForm}
                      className="px-6 py-2.5 bg-white border border-slate-200 text-slate-500 hover:bg-slate-50 rounded-xl text-xs font-bold transition-all duration-200 active:scale-[0.99]"
                    >
                      Hủy bỏ
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default QuestionsList;
