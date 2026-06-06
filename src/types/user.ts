export interface User {
  username: string;
  role: string;
  userId?: number;
  level?: string;
}

export interface LearnerProfile {
  id?: string | number;
  userId?: string | number;
  currentLevel?: string;
  targetScore?: number;
  dailyGoalMinutes?: number;
  totalXP?: number;
  streakDays?: number;
}

export interface LoginResponseData {
  token: string;
  username: string;
  role: string;
  userId?: number;
  level?: string;
}
