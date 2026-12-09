// Types partagés entre frontend, backend et mobile

import type { ModelType, TrackType, MilestoneType, CommitteeTypeCode } from '../constants/governance-matrix';

export type { ModelType, TrackType, MilestoneType, CommitteeTypeCode };

// ==================== ENUMS ====================

export type UserRole = 'OWNER' | 'COMMITTEE_MEMBER' | 'ADMIN' | 'OBSERVER';
export type ProjectStatus =
  | 'DRAFT'
  | 'AWAITING_DOCUMENTATION'
  | 'SUBMITTED_TO_COMMITTEE'
  | 'IN_SESSION'
  | 'VALIDATED'
  | 'REJECTED'
  | 'INPUTS_REQUESTED'
  | 'CLOSED'
  | 'ARCHIVED';
export type VoteDecision = 'GO' | 'NOGO' | 'INPUTS';
export type CommitteeType = CommitteeTypeCode;
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type NotificationType =
  | 'NEW_PROJECT_SUBMITTED'
  | 'VOTE_REQUIRED'
  | 'DECISION_MADE'
  | 'INPUTS_REQUESTED'
  | 'SESSION_SCHEDULED'
  | 'SESSION_REMINDER'
  | 'MILESTONE_OVERDUE'
  | 'WEEKLY_SUMMARY';

// ==================== USER ====================

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  function?: string;
  department: string;
  n1Name?: string;
  n1Email?: string;
  avatarUrl?: string;
  role: UserRole;
  committeeTypes?: CommitteeType[];
  isActive: boolean;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ==================== PROJECT ====================

export interface Project {
  id: string;
  name: string;
  description: string;
  model: ModelType;
  trackOption: TrackType;
  currentMilestone: MilestoneType;
  status: ProjectStatus;
  progress: number;
  priority: Priority;
  estimatedEndDate?: string;
  actualEndDate?: string;
  ownerId: string;
  owner: Pick<User, 'id' | 'firstName' | 'lastName' | 'fullName' | 'department' | 'avatarUrl'>;
  milestones?: Milestone[];
  createdAt: string;
  updatedAt: string;
}

// ==================== MILESTONE ====================

export interface Milestone {
  id: string;
  code: MilestoneType;
  status: ProjectStatus;
  decision?: VoteDecision;
  committeeType: CommitteeType;
  startedAt?: string;
  completedAt?: string;
  dueDate?: string;
  order: number;
  isRequired: boolean;
  quorumPercent?: number;
  projectId: string;
  votes?: Vote[];
  createdAt: string;
  updatedAt: string;
}

// ==================== VOTE ====================

export interface Vote {
  id: string;
  decision: VoteDecision;
  comment?: string;
  votedAt: string;
  milestoneId: string;
  userId: string;
  user: Pick<User, 'id' | 'firstName' | 'lastName' | 'fullName' | 'avatarUrl'>;
}

export interface VoteSummary {
  total: number;
  go: number;
  nogo: number;
  inputs: number;
  quorumReached: boolean;
  currentDecision?: VoteDecision;
}

// ==================== DELIVERABLE ====================

export interface Deliverable {
  id: string;
  title: string;
  contentHtml?: string;
  contentJson?: Record<string, unknown>;
  version: number;
  isSubmitted: boolean;
  projectId: string;
  milestoneId?: string;
  files?: DeliverableFile[];
  comments?: DeliverableComment[];
  createdAt: string;
  updatedAt: string;
}

export interface DeliverableFile {
  id: string;
  fileName: string;
  fileUrl: string;
  fileSize: number;
  mimeType: string;
  uploadedAt: string;
  deliverableId: string;
}

export interface DeliverableComment {
  id: string;
  content: string;
  createdAt: string;
  deliverableId: string;
  userId: string;
  user: Pick<User, 'id' | 'firstName' | 'lastName' | 'fullName' | 'avatarUrl'>;
}

// ==================== COMMITTEE ====================

export interface Committee {
  id: string;
  name: string;
  type: CommitteeType;
  description?: string;
  quorumPercent: number;
  majorityRule: string;
  isActive: boolean;
  members?: CommitteeMember[];
  createdAt: string;
  updatedAt: string;
}

export interface CommitteeMember {
  id: string;
  isPermanent: boolean;
  joinedAt: string;
  userId: string;
  user: Pick<User, 'id' | 'firstName' | 'lastName' | 'fullName' | 'department' | 'avatarUrl'>;
  committeeId: string;
}

// ==================== SESSION ====================

export interface Session {
  id: string;
  scheduledAt: string;
  startedAt?: string;
  endedAt?: string;
  durationMin: number;
  recordingUrl?: string;
  pvGenerated: boolean;
  pvContent?: string;
  inviteLink?: string;
  projectId: string;
  project?: Pick<Project, 'id' | 'name' | 'model' | 'trackOption'>;
  milestoneId: string;
  milestone?: Pick<Milestone, 'id' | 'code' | 'committeeType'>;
  participants?: SessionParticipant[];
  createdAt: string;
}

export interface SessionParticipant {
  id: string;
  joinedAt?: string;
  leftAt?: string;
  isPresenter: boolean;
  sessionId: string;
  userId: string;
  user: Pick<User, 'id' | 'firstName' | 'lastName' | 'fullName' | 'avatarUrl'>;
}

// ==================== RISK ====================

export interface Risk {
  id: string;
  description: string;
  probability: RiskLevel;
  impact: RiskLevel;
  mitigation?: string;
  status: 'OPEN' | 'MITIGATED' | 'CLOSED' | 'ACCEPTED';
  milestoneCode?: MilestoneType;
  projectId: string;
  createdAt: string;
  updatedAt: string;
}

// ==================== NOTIFICATION ====================

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  content: string;
  isRead: boolean;
  link?: string;
  createdAt: string;
  userId: string;
}

// ==================== API RESPONSES ====================

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ==================== AUTH ====================

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginResponse {
  user: User;
  tokens: AuthTokens;
}

// ==================== ANALYTICS ====================

export interface DashboardKpi {
  totalProjects: number;
  activeProjects: number;
  projectsThisMonth: number;
  avgProgressPercent: number;
  projectsByStatus: Record<ProjectStatus, number>;
  projectsByModel: Record<ModelType, number>;
  avgTtmDays: number;
}
