// Shared types used by both API and Web

export type ReactionType = 'like' | 'love' | 'laugh' | 'wow' | 'sad' | 'angry';
export type BuddyStatus = 'pending' | 'accepted' | 'blocked';
export type NotificationType = 'like' | 'comment' | 'follow' | 'message' | 'mention';
export type UserStatus = 'online' | 'away' | 'offline';

export interface UserPublic {
  id: string;
  email: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string | null;
  status: UserStatus;
  lastSeen: string;
  createdAt: string;
}

export interface UserProfile extends UserPublic {
  buddiesCount: number;
  postsCount: number;
  isBuddy: boolean;
  buddyRequestStatus?: BuddyStatus;
}

export interface PostWithDetails {
  id: string;
  authorId: string;
  author: UserPublic;
  content: string;
  mediaUrl: string | null;
  mediaType: string | null;
  createdAt: string;
  updatedAt: string;
  reactions: ReactionSummary[];
  commentsCount: number;
  userReaction?: ReactionType;
}

export interface ReactionSummary {
  type: ReactionType;
  count: number;
}

export interface StoryData {
  id: string;
  authorId: string;
  author: UserPublic;
  mediaUrl: string;
  expiresAt: string;
  createdAt: string;
}

export interface MessageData {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  read: boolean;
  createdAt: string;
}

export interface NotificationData {
  id: string;
  userId: string;
  type: NotificationType;
  actorId: string;
  actor: UserPublic;
  targetId: string | null;
  read: boolean;
  createdAt: string;
}

export interface BuddyWithUser {
  id: string;
  userId: string;
  buddyId: string;
  status: BuddyStatus;
  createdAt: string;
  buddy: UserPublic;
}