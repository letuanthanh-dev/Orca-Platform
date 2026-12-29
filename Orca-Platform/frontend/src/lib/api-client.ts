import {
  AiResourceItem,
  AuthResponse,
  ChatMessageItem,
  ChatPollItem,
  ChatRoomItem,
  ContributorItem,
  FriendshipItem,
  MediaUploadItem,
  PostCommentItem,
  PostItem,
  QaAnswerItem,
  QaQuestionItem,
  ResourceVersionItem,
  SavedBookmarkItem,
  UpdateProfilePayload,
  UserSummary,
  UserUiPreferenceItem,
} from './types';

export function getApiOrigin(): string {
  if (typeof window !== 'undefined') return '';
  return 'http://orca-backend:8080';
}

export function getApiBase(): string {
  if (process.env.NEXT_PUBLIC_API_BASE_URL) return process.env.NEXT_PUBLIC_API_BASE_URL;
  return `${getApiOrigin()}/api/v1`;
}

export function resolveMediaUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://') || rawUrl.startsWith('data:') || rawUrl.startsWith('blob:')) {
    return rawUrl;
  }
  if (rawUrl.startsWith('/api/')) {
    return `${getApiOrigin()}${rawUrl}`;
  }
  return rawUrl;
}

function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem('orca_access_token');
}

export class OrcaHttpError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = 'OrcaHttpError';
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getAccessToken();
  const headers = new Headers(init.headers || {});
  if (!(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${getApiBase()}${path}`, {
    ...init,
    headers,
    cache: 'no-store',
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({ message: response.statusText }));
    throw new OrcaHttpError(response.status, errBody.message || `HTTP ${response.status}`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const OrcaApi = {
  register: (payload: { username: string; email: string; password: string; fullName: string; headline?: string }) =>
    request<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),

  login: (payload: { identifier: string; password: string }) =>
    request<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),

  fetchMe: () => request<UserSummary>('/auth/me'),

  updateProfile: (payload: UpdateProfilePayload) =>
    request<AuthResponse>('/auth/profile', { method: 'PUT', body: JSON.stringify(payload) }),

  uploadMedia: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return request<MediaUploadItem>('/media/upload', { method: 'POST', body: fd });
  },

  fetchPosts: (query?: string) =>
    request<PostItem[]>(query ? `/posts?q=${encodeURIComponent(query)}` : '/posts'),

  fetchPostById: (id: string) => request<PostItem>(`/posts/${id}`),

  createPost: (payload: {
    categoryId: number;
    postType: string;
    audienceTier: string;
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
  }) => request<PostItem>('/posts', { method: 'POST', body: JSON.stringify(payload) }),

  updatePostCover: (id: string, payload: { coverMediaId?: string | null; coverImageUrl?: string | null }) =>
    request<PostItem>(`/posts/${id}/cover`, { method: 'PATCH', body: JSON.stringify(payload) }),

  toggleUpvotePost: (id: string) =>
    request<PostItem>(`/posts/${id}/upvote`, { method: 'POST' }),

  fetchMyBookmarks: () => request<SavedBookmarkItem[]>('/posts/bookmarks/me'),

  toggleBookmarkPost: (id: string) =>
    request<SavedBookmarkItem>(`/posts/${id}/bookmark`, { method: 'POST' }),

  fetchPostComments: (postId: string) =>
    request<PostCommentItem[]>(`/posts/${postId}/comments`),

  addPostComment: (postId: string, content: string) =>
    request<PostCommentItem>(`/posts/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),

  deletePost: (id: string) => request<void>(`/posts/${id}`, { method: 'DELETE' }),

  saveReadingProgress: (postId: string, readingProgressPct: number, personalNote: string) =>
    request<SavedBookmarkItem>(`/posts/${postId}/reading-progress`, {
      method: 'PUT',
      body: JSON.stringify({ readingProgressPct, personalNote }),
    }),

  fetchResources: (platform?: string, q?: string) => {
    const params = new URLSearchParams();
    if (platform && platform !== 'All') params.set('platform', platform);
    if (q) params.set('q', q);
    const qs = params.toString();
    return request<AiResourceItem[]>(`/resources${qs ? `?${qs}` : ''}`);
  },

  fetchResourceVersions: (resourceId: string) =>
    request<ResourceVersionItem[]>(`/resources/${resourceId}/versions`),

  uploadResourceWithZip: async (
    metadata: {
      resourceType: string;
      supportedPlatforms: string[];
      title: string;
      description: string;
      versionNumber: string;
      changelog: string;
      inlineSnippet: string;
      linkedPostId?: string | null;
    },
    zipFile?: File | null
  ) => {
    const fd = new FormData();
    fd.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    if (zipFile) {
      fd.append('zipArchive', zipFile);
    }
    return request<AiResourceItem>('/resources', { method: 'POST', body: fd });
  },

  copyResource: (id: string) => request<AiResourceItem>(`/resources/${id}/copy`, { method: 'POST' }),

  forkResource: (id: string, payload?: { changelog?: string; inlineSnippet?: string }) =>
    request<AiResourceItem>(`/resources/${id}/fork`, {
      method: 'POST',
      body: JSON.stringify(payload || {}),
    }),

  getResourceDownloadUrl: (id: string) => `${getApiBase()}/resources/${id}/download`,

  fetchFlaggedModerationQueue: () => request<AiResourceItem[]>('/admin/moderation/pending'),

  reviewResource: (resourceId: string, decision: 'APPROVED' | 'REJECTED', reviewNotes: string) =>
    request<AiResourceItem>(`/admin/moderation/${resourceId}/review`, {
      method: 'POST',
      body: JSON.stringify({ decision, reviewNotes }),
    }),

  fetchQuestions: () => request<QaQuestionItem[]>('/qa/questions'),

  createQuestion: (payload: {
    relatedPostId?: string;
    categoryTag?: string;
    title: string;
    titleEn?: string;
    bodyMarkdown: string;
    bodyMarkdownEn?: string;
  }) => request<QaQuestionItem>('/qa/questions', { method: 'POST', body: JSON.stringify(payload) }),

  fetchAnswers: (questionId: string) => request<QaAnswerItem[]>(`/qa/questions/${questionId}/answers`),

  postAnswer: (questionId: string, bodyMarkdown: string, bodyMarkdownEn?: string) =>
    request<QaAnswerItem>(`/qa/questions/${questionId}/answers`, {
      method: 'POST',
      body: JSON.stringify({ bodyMarkdown, bodyMarkdownEn }),
    }),

  voteAnswer: (answerId: string, voteValue: 1 | -1) =>
    request<QaAnswerItem>(`/qa/answers/${answerId}/vote`, {
      method: 'POST',
      body: JSON.stringify({ voteValue }),
    }),

  acceptAnswer: (answerId: string) =>
    request<QaAnswerItem>(`/qa/answers/${answerId}/accept`, { method: 'POST' }),

  fetchContributors: () => request<ContributorItem[]>('/messenger/contributors'),

  fetchRooms: () => request<ChatRoomItem[]>('/messenger/rooms'),

  openDirectRoom: (targetUserId: string) =>
    request<ChatRoomItem>(`/messenger/direct/${targetUserId}`, { method: 'POST' }),

  createGroup: (payload: {
    name: string;
    topic: string;
    iconCode?: string;
    avatarGradient?: string;
    memberIds?: string[];
  }) => request<ChatRoomItem>('/messenger/groups', { method: 'POST', body: JSON.stringify(payload) }),

  fetchFriends: () => request<FriendshipItem[]>('/messenger/friends'),

  toggleFriend: (targetUserId: string) =>
    request<FriendshipItem>(`/messenger/friends/${targetUserId}`, { method: 'POST' }),

  fetchRoomPolls: (roomId: string) => request<ChatPollItem[]>(`/messenger/rooms/${roomId}/polls`),

  createPoll: (payload: { roomId: string; question: string; allowMultiple: boolean; autoPin: boolean; options: string[] }) =>
    request<ChatPollItem>('/messenger/polls', { method: 'POST', body: JSON.stringify(payload) }),

  votePoll: (pollId: string, optionId: string) =>
    request<ChatPollItem>(`/messenger/polls/${pollId}/options/${optionId}/vote`, { method: 'POST' }),

  fetchMessages: (roomId: string, q?: string) =>
    request<ChatMessageItem[]>(`/messenger/rooms/${roomId}/messages${q ? `?q=${encodeURIComponent(q)}` : ''}`),

  sendMessage: (payload: {
    roomId: string;
    content: string;
    replyToId?: string;
    attachedMcpResourceId?: string;
    originPostId?: string;
  }) => request<ChatMessageItem>('/messenger/messages', { method: 'POST', body: JSON.stringify(payload) }),

  togglePinMessage: (messageId: string, pinned: boolean) =>
    request<ChatMessageItem>(`/messenger/messages/${messageId}/pin?pinned=${pinned}`, { method: 'PATCH' }),

  fetchUiPreferences: () => request<UserUiPreferenceItem>('/workspace/preferences'),

  saveUiPreferences: (payload: Partial<UserUiPreferenceItem>) =>
    request<UserUiPreferenceItem>('/workspace/preferences', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  recordCopilotAnalysis: (payload: {
    postId?: string | null;
    analysisMode: string;
    promptQuery?: string | null;
    responseText: string;
  }) => request('/workspace/copilot', { method: 'POST', body: JSON.stringify(payload) }),

  recordPromptLab: (payload: { targetAgent: string; topic: string; compiledPrompt: string }) =>
    request('/workspace/prompt-lab', { method: 'POST', body: JSON.stringify(payload) }),

  recordFocusSession: (payload: { relatedPostId?: string | null; durationMinutes: number; completed: boolean }) =>
    request('/workspace/focus-sessions', { method: 'POST', body: JSON.stringify(payload) }),
};
