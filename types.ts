
export enum UserRole {
  EMPLOYER = 'EMPLOYER',
  WORKER = 'WORKER',
  ADMIN = 'ADMIN'
}

export enum JobType {
  DIGITAL = 'DIGITAL',
  PHYSICAL = 'PHYSICAL'
}

export enum JobStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

export interface User {
  id: string;
  name: string;
  role: UserRole;
  skills: string[];
  bio: string;
  rating: number;
  avatar: string;
  location?: string;
}

export interface Job {
  id: string;
  employerId: string;
  title: string;
  description: string;
  type: JobType;
  budget: number;
  skillsRequired: string[];
  status: JobStatus;
  location?: string;
  createdAt: string;
  matchScore?: number;
}

export interface Bid {
  id: string;
  jobId: string;
  workerId: string;
  amount: number;
  message: string;
  createdAt: string;
}

export interface MatchResult {
  jobId: string;
  score: number;
  reason: string;
}
