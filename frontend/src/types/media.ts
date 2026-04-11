export interface GalleryImage {
  id: number;
  title: string;
  imageURL: string;
  category: string;
  tags: string[];
  uploadedBy: number;
  uploaderName: string;
  date: string;
  isApproved: boolean;
  fileSize: number;
  dimensions: { width: number; height: number };
}

export interface AIPoster {
  id: number;
  prompt: string;
  style: PosterStyle;
  template?: string;
  design?: PosterDesignJson;
  imageURL: string;
  thumbnailURL: string;
  createdBy: number;
  creatorName: string;
  date: string;
  isApproved: boolean;
}

export type PosterStyle =
  | 'modern'
  | 'vintage'
  | 'minimalist'
  | 'bold'
  | 'gradient'
  | 'academic';

export interface WebsiteAsset {
  id: number;
  assetType: 'hero' | 'banner' | 'thumbnail';
  imageURL: string;
  section: string;
  isActive: boolean;
  updatedAt: string;
  updatedBy: number;
}

export interface MediaMember {
  id: number;
  name: string;
  avatar: string;
  role: 'Coordinator' | 'Photographer' | 'Designer' | 'Member';
  uploadCount: number;
  postersCreated: number;
  lastActive: string;
  joinedAt: string;
}

export interface MediaStats {
  totalImages: number;
  totalPosters: number;
  pendingApprovals: number;
  storageUsed: string;
  monthlyUploads: number;
  activeMembers: number;
}

export interface UploadPayload {
  file: File;
  title: string;
  category: string;
  tags: string[];
}

export interface UpdatePayload {
  file?: File;
  title: string;
  category: string;
  tags: string[];
}

export interface PosterGenerationPayload {
  prompt: string;
  style: PosterStyle;
  templateId?: number;
}

export interface PosterTemplate {
  id: number;
  name: string;
  desc: string;
  layoutType: string;
  defaultTextFields: string[];
  colorPalette: string[];
}

export interface PosterDesignJson {
  template: string;
  style: string;
  colors: string[];
  elements: PosterDesignElement[];
}

export interface PosterDesignElement {
  id: string;
  type: 'text' | 'image' | 'shape' | 'html';
  x: number;
  y: number;
  width: number;
  height: number;
  properties: PosterElementProperties;
}

export interface PosterElementProperties {
  content?: string;
  fontSize?: number;
  color?: string;
  imageUrl?: string;
  shape?: string;
}

export interface ActivityItem {
  id: number;
  type: 'upload' | 'poster' | 'hero' | 'approval';
  message: string;
  user: string;
  time: string;
  avatar: string;
}

export interface UploadTrend {
  date: string;
  uploads: number;
  posters: number;
}

export interface CategoryBreakdown {
  name: string;
  value: number;
}

// Member Management Types
export interface MediaClubMember {
  membershipId: number;
  userId: number;
  fullName: string;
  email: string;
  studentId?: string;
  department?: string;
  position: string;
  positionDisplayName: string;
  isLeadership: boolean;
  joinedAt: string;
  positionUpdatedAt?: string;
}

export interface MediaMemberRequest {
  id: number;
  userId: number;
  userName: string;
  userEmail: string;
  requestedPosition: string;
  reason: string;
  status: string;
  requestedAt: string;
}

export interface MediaUserSearchItem {
  userId: number;
  fullName: string;
  email: string;
  studentId?: string;
  department?: string;
  alreadyMember: boolean;
  hasPendingRequest: boolean;
}

export interface MediaMemberSummary {
  totalMembers: number;
  leadershipCount: number;
  regularMemberCount: number;
  pendingRequests: number;
  president?: MediaClubMember;
  vicePresident?: MediaClubMember;
  secretary?: MediaClubMember;
  treasurer?: MediaClubMember;
  presidentAvailable: boolean;
  vicePresidentAvailable: boolean;
  secretaryAvailable: boolean;
  treasurerAvailable: boolean;
}

export interface CreateMediaMemberRequestPayload {
  userId: number;
  requestedPosition: string;
  reason: string;
}

export interface MediaMembershipStatus {
  isMember: boolean;
  hasPendingRequest: boolean;
}
