export interface UserSummary {
  id: string;
  username: string;
  email: string;
  fullName: string;
  headline?: string | null;
  badgeTitle: string;
  statusText?: string | null;
  bio?: string | null;
  organization?: string | null;
  location?: string | null;
  skillsText?: string | null;
  githubUrl?: string | null;
  websiteUrl?: string | null;
  avatarUrl?: string | null;
  coverBannerUrl?: string | null;
  coverGradient?: string | null;
  reputationPoints: number;
  roles: string[];
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  user: UserSummary;
}

export interface UpdateProfilePayload {
  username?: string;
  fullName?: string;
  headline?: string;
  badgeTitle?: string;
  statusText?: string;
  bio?: string;
  organization?: string;
  location?: string;
  skillsText?: string;
  githubUrl?: string;
  websiteUrl?: string;
  avatarUrl?: string;
  coverBannerUrl?: string;
  coverGradient?: string;
}

export interface TocItem {
  id: string;
  num: string;
  title: string;
}

export interface MediaUploadItem {
  id: string;
  url: string;
  originalFilename: string;
  mimeType: string;
  fileSizeBytes: number;
  sha256Checksum: string;
  createdAt: string;
}

export interface PostItem {
  id: string;
  authorId: string;
  authorUsername: string;
  authorFullName: string;
  authorBadge: string;
  categorySlug: string;
  postType: string;
  audienceTier: 'GENERAL' | 'STUDENT' | 'APPLIED' | 'ENGINEER';
  isAdminFoundation: boolean;
  slug: string;
  title: string;
  titleEn?: string | null;
  summary: string;
  summaryEn?: string | null;
  contentMarkdown: string;
  contentMarkdownEn?: string | null;
  coverMediaId?: string | null;
  coverImageUrl?: string | null;
  coverCaptionVi?: string | null;
  coverCaptionEn?: string | null;
  sharedUrl?: string | null;
  topicTags?: string[];
  modBadge?: string | null;
  tocJson: string;
  readingTimeMinutes: number;
  viewCount: number;
  reactionCount: number;
  commentCount: number;
  createdAt: string;
}

export interface PostCommentItem {
  id: string;
  postId: string;
  authorId: string;
  authorFullName: string;
  authorBadge: string;
  content: string;
  createdAt: string;
}

export interface SavedBookmarkItem {
  id: string;
  userId: string;
  postId?: string | null;
  resourceId?: string | null;
  bookmarked: boolean;
  readingProgressPct: number;
  personalNote: string;
  updatedAt?: string;
}

export interface AiResourceItem {
  id: string;
  ownerId: string;
  linkedPostId?: string | null;
  ownerName?: string;
  slug: string;
  resourceType: 'PROMPT' | 'PLUGIN' | 'MCP_SERVER' | 'AGENT_HARNESS' | 'GENERAL_PACKAGE';
  supportedPlatforms: string[];
  title: string;
  description: string;
  currentVersion: string;
  inlineSnippet?: string;
  moderationStatus: 'PENDING' | 'APPROVED' | 'FLAGGED' | 'REJECTED';
  copyCount: number;
  downloadCount: number;
  forkCount: number;
  sha256Checksum?: string | null;
  zipSizeBytes?: number | null;
  createdAt: string;
}

export interface ResourceVersionItem {
  versionNumber: string;
  changelog: string;
  inlineSnippet: string;
  createdAt: string;
}

export interface QaQuestionItem {
  id: string;
  authorId?: string;
  authorFullName?: string;
  author?: { id?: string; username?: string; profile?: { fullName?: string } };
  categoryTag?: string;
  title: string;
  titleEn?: string | null;
  bodyMarkdown?: string;
  bodyMarkdownEn?: string | null;
  resolved?: boolean;
  isResolved?: boolean;
  answersCount: number;
  createdAt: string;
}

export interface QaAnswerItem {
  id: string;
  authorId?: string;
  authorFullName?: string;
  authorBadge?: string;
  author?: { id?: string; username?: string; profile?: { fullName?: string; badgeTitle?: string } };
  bodyMarkdown: string;
  bodyMarkdownEn?: string | null;
  accepted?: boolean;
  isAccepted?: boolean;
  voteScore: number;
  createdAt: string;
}

export interface ChatRoomItem {
  community: boolean;
  memberIds: string[];
  id: string;
  roomType: 'DIRECT' | 'GROUP';
  name: string;
  nameEn?: string | null;
  topic: string;
  topicEn?: string | null;
  iconCode: string;
  avatarGradient?: string | null;
}

export interface ChatMessageItem {
  id: string;
  roomId: string;
  sender: { id: string; username: string; profile?: { fullName?: string; badgeTitle?: string } };
  content: string;
  replyToId?: string | null;
  attachedMcpResourceId?: string | null;
  originPostId?: string | null;
  isPinned?: boolean;
  pinned?: boolean;
  sentAt: string;
}

export interface ChatPollOptionItem {
  id: string;
  optionLabel: string;
  displayOrder: number;
  voteCount: number;
}

export interface ChatPollItem {
  id: string;
  roomId: string;
  messageId: string;
  creatorId: string;
  question: string;
  allowMultiple: boolean;
  options: ChatPollOptionItem[];
}

export interface ContributorItem {
  id: string;
  username: string;
  email?: string;
  fullName: string;
  headline: string;
  badgeTitle: string;
  statusText?: string | null;
  bio?: string | null;
  organization?: string | null;
  location?: string | null;
  skillsText?: string | null;
  githubUrl?: string | null;
  websiteUrl?: string | null;
  avatarUrl?: string | null;
  coverBannerUrl?: string | null;
  coverGradient?: string | null;
  reputationPoints: number;
  isAdmin?: boolean;
}

export interface FriendshipItem {
  id: string;
  requesterId: string;
  addresseeId: string;
  status: string;
}

export interface UserUiPreferenceItem {
  userId: string;
  themeMode: string;
  locale: string;
  ultraWide: boolean;
  cityCode: string;
  timezone: string;
  liquidGlassJson: string;
  vueGlassJson: string;
  updatedAt?: string;
}
