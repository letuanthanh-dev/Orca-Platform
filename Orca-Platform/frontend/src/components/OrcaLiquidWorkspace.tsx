'use client';

import React, { useEffect, useRef } from 'react';
import { ORCA_APPROVED_BODY_HTML, ORCA_APPROVED_ENGINE_JS } from '@/lib/orca-approved-template';
import { installOrcaLocalIconRenderer } from '@/lib/orca-lucide-icons';
import { OrcaApi, OrcaHttpError, resolveMediaUrl } from '@/lib/api-client';
import { OrcaRealtimeSocket } from '@/lib/stomp-client';
import {
  AiResourceItem,
  ChatMessageItem,
  ChatPollItem,
  ChatRoomItem,
  ContributorItem,
  PostCommentItem,
  PostItem,
  QaQuestionItem,
  ResourceVersionItem,
  SavedBookmarkItem,
  UserSummary,
} from '@/lib/types';

function mapBackendCategory(slug?: string, postType?: string): string {
  if (slug === 'du-an-open-source' || postType === 'OPEN_SOURCE_PROJECT') return 'project';
  if (slug === 'chia-se-web-cong-nghe' || postType === 'WEB_TECH_SHARE') return 'webdev';
  if (slug === 'bai-dang-khac' || postType === 'GENERAL_DISCUSSION') return 'other';
  if (slug === 'kho-mcp-tai-nguyen') return 'mcp';
  if (slug === 'khoa-hoc-may-tinh' || postType === 'ACADEMIC_LECTURE') return 'academic';
  return 'news';
}

function mapFrontendCategoryToBackend(cat: string, isFoundationOfficial: boolean): { categoryId: number; postType: string } {
  if (isFoundationOfficial) {
    return { categoryId: 1, postType: 'FOUNDATION_GUIDE' };
  }
  switch (cat) {
    case 'project':
      return { categoryId: 5, postType: 'OPEN_SOURCE_PROJECT' };
    case 'webdev':
      return { categoryId: 6, postType: 'WEB_TECH_SHARE' };
    case 'other':
      return { categoryId: 7, postType: 'GENERAL_DISCUSSION' };
    case 'academic':
      return { categoryId: 4, postType: 'ACADEMIC_LECTURE' };
    case 'mcp':
    case 'prompt':
    case 'plugin':
      return { categoryId: 3, postType: 'ENGINEERING_DEEP_DIVE' };
    default:
      return { categoryId: 2, postType: 'AI_NEWS' };
  }
}

function mapBackendAudience(tier?: string): string {
  if (tier === 'GENERAL') return 'general';
  if (tier === 'STUDENT') return 'student';
  if (tier === 'ENGINEER') return 'engineer';
  return 'applied';
}

function mapFrontendAudienceToBackend(lvl: string): string {
  if (lvl === 'general') return 'GENERAL';
  if (lvl === 'student') return 'STUDENT';
  if (lvl === 'engineer') return 'ENGINEER';
  return 'APPLIED';
}

// Canonical mapping across all 8 ORCA accounts + dynamic newly registered accounts
const USERNAME_TO_ACCOUNT_ID: Record<string, string> = {
  orca_admin: 'orca_admin',
  minh_quan_dev: 'minhquan',
  lan_anh_scholar: 'lananh',
  hoang_nam_pm: 'hoangnam',
  duc_huy_sv: 'duchuy',
  thu_ha_fe: 'thuha',
  quoc_bao_sec: 'quocbao',
  khanh_linh_data: 'khanhlinh',
};

function resolveUiAccountId(username?: string, fullName?: string): string {
  const u = (username || '').trim().toLowerCase();
  if (Object.prototype.hasOwnProperty.call(USERNAME_TO_ACCOUNT_ID, u)) return USERNAME_TO_ACCOUNT_ID[u];
  return 'user_' + (u || fullName || 'unknown');
}

const KNOWN_AI_AGENTS = ['Antigravity', 'Claude', 'Gemini', 'ChatGPT', 'Codex', 'DeepSeek', 'VS Code', 'Đa nền tảng AI'];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function OrcaLiquidWorkspace() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const bootedRef = useRef<boolean>(false);
  const stompRef = useRef<OrcaRealtimeSocket | null>(null);

  useEffect(() => {
    if (bootedRef.current || !containerRef.current) return;
    bootedRef.current = true;
    containerRef.current.setAttribute("inert", "");

    installOrcaLocalIconRenderer();

    // Execute the 100% approved ORCA Liquid Glass V7 + Vue Glass + Profile + 3-Tier RBAC runtime
    const runApprovedEngine = new Function(ORCA_APPROVED_ENGINE_JS);
    runApprovedEngine();

    const app = (window as any).__ORCA_APP__;
    if (!app) return;

    let activeLiveRoomId = '';
    const contributorUuidByAccountId: Record<string, string> = {};
    const accountIdByBackendUuid: Record<string, string> = {};
    let scratchpadTimer: any = null;
    let prefSyncTimer: any = null;

    function upsertUiAccountFromBackend(payload: {
      backendUuid: string;
      username: string;
      email?: string;
      fullName: string;
      badgeTitle?: string;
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
      reputationPoints?: number;
      isAdmin?: boolean;
    }): string {
      const uiId = accountIdByBackendUuid[payload.backendUuid] ||
        (Object.prototype.hasOwnProperty.call(USERNAME_TO_ACCOUNT_ID, payload.username)
          ? USERNAME_TO_ACCOUNT_ID[payload.username] : 'user_' + payload.backendUuid);
      contributorUuidByAccountId[uiId] = payload.backendUuid;
      accountIdByBackendUuid[payload.backendUuid] = uiId;

      const accounts: any[] = app.state.accounts || [];
      let acc = accounts.find((a) => a.id === uiId || a.backendUuid === payload.backendUuid);
      const skillsArr = payload.skillsText
        ? payload.skillsText.split(',').map((x) => x.trim()).filter(Boolean)
        : undefined;

      if (!acc) {
        acc = {
          id: uiId,
          backendUuid: payload.backendUuid,
          username: payload.username,
          email: payload.email || '',
          role: payload.isAdmin ? 'ADMIN' : 'MEMBER',
          name: payload.fullName || payload.username,
          displayName: payload.fullName || payload.username,
          badge: payload.badgeTitle || (payload.isAdmin ? 'QUẢN TRỊ VIÊN · ADMIN' : 'Community AI Builder'),
          points: payload.reputationPoints ?? 100,
          avatarBg: payload.isAdmin ? 'from-amber-400 via-orange-500 to-rose-600' : 'from-cyan-400 to-indigo-600',
          coverGradient: payload.coverGradient || 'from-cyan-500 via-sky-600 to-indigo-700',
        };
        accounts.push(acc);
      }

      acc.backendUuid = payload.backendUuid;
      acc.username = payload.username;
      acc.email = payload.email || '';
      acc.role = payload.isAdmin ? 'ADMIN' : 'MEMBER';
      if (payload.fullName) {
        acc.name = payload.fullName;
        acc.displayName = payload.fullName;
      }
      if (payload.badgeTitle) acc.badge = payload.badgeTitle;
      if (payload.reputationPoints != null) acc.points = payload.reputationPoints;
      if (payload.statusText != null && payload.statusText !== '') acc.statusText = payload.statusText;
      if (payload.bio != null && payload.bio !== '') acc.bio = payload.bio;
      if (payload.organization != null && payload.organization !== '') acc.organization = payload.organization;
      if (payload.location != null && payload.location !== '') acc.location = payload.location;
      if (skillsArr && skillsArr.length > 0) acc.skills = skillsArr;
      if (payload.githubUrl != null && payload.githubUrl !== '') acc.githubUrl = payload.githubUrl;
      if (payload.websiteUrl != null && payload.websiteUrl !== '') acc.websiteUrl = payload.websiteUrl;
      if (payload.avatarUrl) acc.avatarUrl = resolveMediaUrl(payload.avatarUrl);
      if (payload.coverBannerUrl) acc.coverBannerUrl = resolveMediaUrl(payload.coverBannerUrl);
      if (payload.coverGradient) acc.coverGradient = payload.coverGradient;

      if (app.syncContributorsFromAccounts) app.syncContributorsFromAccounts();
      return uiId;
    }

    function applyUserSessionToUi(user: UserSummary | null) {
      if (!user) {
        app.state.currentUser = null;
      } else {
        const isAdmin = Boolean(user.roles?.includes('ROLE_ADMIN') || user.roles?.includes('ROLE_MODERATOR'));
        const uiId = upsertUiAccountFromBackend({
          backendUuid: user.id,
          username: user.username,
          email: user.email,
          fullName: user.fullName || user.username,
          badgeTitle: user.badgeTitle,
          statusText: user.statusText,
          bio: user.bio,
          organization: user.organization,
          location: user.location,
          skillsText: user.skillsText,
          githubUrl: user.githubUrl,
          websiteUrl: user.websiteUrl,
          avatarUrl: user.avatarUrl,
          coverBannerUrl: user.coverBannerUrl,
          coverGradient: user.coverGradient,
          reputationPoints: user.reputationPoints,
          isAdmin,
        });

        app.state.currentUser = {
          id: uiId,
          backendUuid: user.id,
          username: user.username,
          displayName: user.fullName || user.username,
          email: user.email,
          role: isAdmin ? 'ADMIN' : 'MEMBER',
          roles: user.roles || [],
          badge: isAdmin ? 'QUẢN TRỊ VIÊN · ADMIN' : user.badgeTitle || 'Verified Member',
        };
        try {
          window.localStorage.setItem('orca_user', JSON.stringify(user));
        } catch {}
      }
      if (app.syncAuthHeaderUi) app.syncAuthHeaderUi();
      app.renderAll();
    }

    async function convertPostAndResources(
      livePosts: PostItem[],
      liveResources: AiResourceItem[],
      bookmarks: SavedBookmarkItem[]
    ) {
      const usedResourceIds = new Set<string>();
      const bookmarkByPostId = new Map<string, SavedBookmarkItem>();
      const curAccId = app.state.currentUser?.id || null;

      if (curAccId && !app.state.bookmarksByUser[curAccId]) {
        app.state.bookmarksByUser[curAccId] = {};
      }

      bookmarks.forEach((b) => {
        if (b.postId) {
          bookmarkByPostId.set(b.postId, b);
          if (b.personalNote) {
            app.state.notes[b.postId] = b.personalNote;
            if (curAccId) {
              if (!app.state.notesByUser[curAccId]) app.state.notesByUser[curAccId] = {};
              app.state.notesByUser[curAccId][b.postId] = b.personalNote;
            }
          }
          if (curAccId && b.bookmarked) {
            app.state.bookmarksByUser[curAccId][b.postId] = true;
          }
        }
      });

      const versionsByResId: Record<string, ResourceVersionItem[]> = {};
      const commentsByPostId: Record<string, PostCommentItem[]> = {};

      await Promise.all([
        ...liveResources.map(async (r) => {
          versionsByResId[r.id] = await OrcaApi.fetchResourceVersions(r.id).catch(() => []);
        }),
        ...livePosts.map(async (p) => {
          if ((p.commentCount || 0) > 0) {
            commentsByPostId[p.id] = await OrcaApi.fetchPostComments(p.id).catch(() => []);
          } else {
            commentsByPostId[p.id] = [];
          }
        }),
      ]);

      function buildVersionsMap(r: AiResourceItem): Record<string, { noteVi: string; noteEn: string; code: string }> {
        const list = versionsByResId[r.id] || [];
        if (!list.length) {
          return {
            [r.currentVersion || 'v1.0.0']: {
              noteVi: 'Bản phát hành xác thực SHA-256 trên PostgreSQL 16',
              noteEn: 'SHA-256 Verified PostgreSQL 16 Release',
              code: r.inlineSnippet || '// ORCA Verified Resource',
            },
          };
        }
        const out: Record<string, { noteVi: string; noteEn: string; code: string }> = {};
        list.forEach((v) => {
          out[v.versionNumber] = {
            noteVi: v.changelog || 'Bản phát hành xác thực SHA-256',
            noteEn: v.changelog || 'SHA-256 Verified Release',
            code: v.inlineSnippet || '// ORCA Verified Resource',
          };
        });
        return out;
      }

      const mappedPosts = livePosts.map((p) => {
        const rawMediaUrl = resolveMediaUrl(p.coverImageUrl);
        const isVideoMedia = Boolean(rawMediaUrl && /\.(mp4|webm|ogg)$/i.test(p.coverCaptionVi || ''));
        const coverUrl = !isVideoMedia ? rawMediaUrl : null;
        const videoSrc = isVideoMedia ? rawMediaUrl : null;

        const anyUrl =
          p.sharedUrl ||
          (app.extractOrcaAnyUrl ? app.extractOrcaAnyUrl(`${p.contentMarkdown || ''} ${p.summary || ''}`) : '');
        const parsedLink = app.parseOrcaSharedLink ? app.parseOrcaSharedLink(anyUrl) : null;
        const rawTags = Array.isArray(p.topicTags) ? p.topicTags : [];
        const agents = rawTags.filter((t) => KNOWN_AI_AGENTS.includes(t));
        const customTags = rawTags.filter((t) => !KNOWN_AI_AGENTS.includes(t));

        const matchedRes =
          liveResources.find((r) => !usedResourceIds.has(r.id) && r.linkedPostId === p.id) ||
          liveResources.find(
            (r) =>
              !usedResourceIds.has(r.id) &&
              !r.linkedPostId &&
              ((p.slug && r.slug && p.slug.includes('mcp') && r.slug.includes('mcp')) || r.title === p.title)
          );
        if (matchedRes) usedResourceIds.add(matchedRes.id);

        const mergedAgents = matchedRes
          ? Array.from(new Set([...agents, ...(matchedRes.supportedPlatforms || [])]))
          : agents;

        const defaultTab = videoSrc
          ? 'video'
          : coverUrl
            ? 'image'
            : parsedLink && parsedLink.type === 'youtube'
              ? 'youtube'
              : parsedLink
                ? 'link'
                : 'image';

        const postComments = (commentsByPostId[p.id] || []).map((c) => ({
          id: c.id,
          user: c.authorFullName || 'Thành viên ORCA',
          text: c.content,
          textVi: c.content,
          textEn: c.content,
          best: c.authorBadge?.includes('ADMIN') || false,
        }));

        const hasCloneResource = !matchedRes && Boolean(parsedLink && parsedLink.cloneCmd);
        const bm = bookmarkByPostId.get(p.id);
        const resolvedTitleEn = p.titleEn || p.title;
        const resolvedSummaryEn = p.summaryEn || p.summary;
        const authorUiId = accountIdByBackendUuid[p.authorId] || resolveUiAccountId(p.authorUsername, p.authorFullName);

        const derivedCategory =
          matchedRes && matchedRes.resourceType === 'PROMPT'
            ? 'prompt'
            : matchedRes && matchedRes.resourceType === 'PLUGIN'
              ? 'plugin'
              : mapBackendCategory(p.categorySlug, p.postType);

        return {
          id: p.id,
          isBackendLive: true,
          isAdminFoundation: Boolean(p.isAdminFoundation),
          coverImg: coverUrl || undefined,
          videoSrc: videoSrc || null,
          videoMime: videoSrc ? 'video/mp4' : null,
          videoName: videoSrc ? p.coverCaptionVi : null,
          coverCaptionVi: p.coverCaptionVi || p.title,
          coverCaptionEn: p.coverCaptionEn || resolvedTitleEn,
          youtubeUrl: parsedLink && parsedLink.type === 'youtube' ? parsedLink.url : null,
          sharedUrl: parsedLink ? parsedLink.url : p.sharedUrl || null,
          youtubeTitleVi: p.title,
          youtubeTitleEn: resolvedTitleEn,
          activeMediaTab: defaultTab,
          category: derivedCategory,
          level: mapBackendAudience(p.audienceTier),
          readTimeVi: `${p.readingTimeMinutes || 4} phút đọc`,
          readTimeEn: `${p.readingTimeMinutes || 4} min read`,
          agents: mergedAgents,
          topicTags: customTags,
          authorId: authorUiId,
          backendAuthorId: p.authorId,
          authorName: p.authorFullName || p.authorUsername || 'Thành viên ORCA',
          authorBadge: p.isAdminFoundation ? 'ORCA OFFICIAL · ADMIN' : p.authorBadge || 'Registered Member',
          timeAgoVi: p.isAdminFoundation ? 'Bài viết Nền tảng' : new Date(p.createdAt).toLocaleDateString('vi-VN'),
          timeAgoEn: p.isAdminFoundation ? 'Foundation Guide' : new Date(p.createdAt).toLocaleDateString('en-GB'),
          modBadge: p.modBadge || (p.isAdminFoundation ? 'ORCA Official Release' : 'Bài viết cộng đồng'),
          titleVi: p.title,
          titleEn: resolvedTitleEn,
          summaryVi: p.summary,
          summaryEn: resolvedSummaryEn,
          contentMarkdown: p.contentMarkdown,
          contentMarkdownEn: p.contentMarkdownEn || p.contentMarkdown,
          tocJson: p.tocJson,
          attachment:
            matchedRes && (matchedRes.sha256Checksum || matchedRes.slug)
              ? {
                  name: `${matchedRes.slug}.zip`,
                  size: matchedRes.zipSizeBytes
                    ? `${Math.max(0.1, matchedRes.zipSizeBytes / (1024 * 1024)).toFixed(2)} MB`
                    : 'Verified Lab Bundle',
                  sha256: matchedRes.sha256Checksum || undefined,
                  downloadUrl: matchedRes.sha256Checksum ? OrcaApi.getResourceDownloadUrl(matchedRes.id) : undefined,
                  tree: matchedRes.sha256Checksum
                    ? ['Magic Bytes 0x504B0304 · SHA-256 Verified']
                    : ['README.md', `${matchedRes.slug}.json`],
                }
              : null,
          sha256Checksum: matchedRes?.sha256Checksum || null,
          downloadUrl: matchedRes?.sha256Checksum ? OrcaApi.getResourceDownloadUrl(matchedRes.id) : null,
          backendResourceId: matchedRes?.id || null,
          isResource: Boolean(matchedRes) || hasCloneResource,
          activeVersion: matchedRes?.currentVersion || (hasCloneResource ? 'v1.0' : null),
          forks: matchedRes?.forkCount || 0,
          copies: matchedRes?.copyCount || 0,
          upvotes: p.reactionCount ?? 0,
          upvoted: false,
          saved: Boolean(bm?.bookmarked),
          aiTranslated: false,
          versions: matchedRes
            ? buildVersionsMap(matchedRes)
            : hasCloneResource
              ? {
                  'v1.0': {
                    noteVi: 'Lệnh sao chép nhanh GitHub Repository',
                    noteEn: 'Quick GitHub Repo Clone Command',
                    code: parsedLink.cloneCmd,
                  },
                }
              : null,
          qa: postComments,
        };
      });

      const standaloneResources = liveResources
        .filter((r) => !usedResourceIds.has(r.id))
        .map((r) => ({
          id: r.id,
          isBackendLive: true,
          isAdminFoundation: false,
          coverImg: null,
          coverCaptionVi: r.title,
          coverCaptionEn: r.title,
          youtubeUrl: null,
          sharedUrl: null,
          youtubeTitleVi: r.title,
          youtubeTitleEn: r.title,
          activeMediaTab: 'image',
          category: r.resourceType === 'PROMPT' ? 'prompt' : r.resourceType === 'PLUGIN' ? 'plugin' : 'mcp',
          level: 'engineer',
          readTimeVi: `Gói ${r.resourceType}`,
          readTimeEn: `${r.resourceType} Package`,
          agents: r.supportedPlatforms || [],
          topicTags: [],
          authorId: accountIdByBackendUuid[r.ownerId] || resolveUiAccountId(r.ownerName, r.ownerName),
          authorName: r.ownerName || 'ORCA Builder',
          authorBadge: 'MCP Builder',
          timeAgoVi: 'Kho Tài nguyên 3 Lớp',
          timeAgoEn: '3-Layer Resource Hub',
          modBadge: `${r.moderationStatus} · SHA-256`,
          titleVi: r.title,
          titleEn: r.title,
          summaryVi: r.description,
          summaryEn: r.description,
          attachment: r.sha256Checksum
            ? {
                name: `${r.slug}.zip`,
                size: r.zipSizeBytes
                  ? `${Math.max(0.1, r.zipSizeBytes / (1024 * 1024)).toFixed(2)} MB`
                  : 'ZIP Verified',
                sha256: r.sha256Checksum,
                downloadUrl: OrcaApi.getResourceDownloadUrl(r.id),
                tree: ['PK 0x504B0304 · Approved'],
              }
            : null,
          sha256Checksum: r.sha256Checksum || null,
          downloadUrl: r.sha256Checksum ? OrcaApi.getResourceDownloadUrl(r.id) : null,
          backendResourceId: r.id,
          isResource: true,
          activeVersion: r.currentVersion || 'v1.0.0',
          forks: r.forkCount || 0,
          copies: r.copyCount || 0,
          upvotes: 0,
          upvoted: false,
          saved: false,
          aiTranslated: false,
          versions: buildVersionsMap(r),
          qa: [],
        }));

      return [...mappedPosts, ...standaloneResources];
    }

    async function hydrateModerationQueueIfAdmin() {
      const u = app.state.currentUser;
      const isAdmin =
        u &&
        (u.role === 'ADMIN' ||
          (u.roles && (u.roles.includes('ROLE_ADMIN') || u.roles.includes('ROLE_MODERATOR'))));
      if (!isAdmin) return;
      try {
        const pending = await OrcaApi.fetchFlaggedModerationQueue();
        if (app.state.currentUser?.backendUuid !== u.backendUuid) return;
        app.state.modQueue = pending.map((item) => ({
          id: item.id,
          isBackendLive: true,
          title: item.title,
          author: item.ownerName || 'Thành viên',
          agent: (item.supportedPlatforms && item.supportedPlatforms[0]) || 'General',
          aiEngine: 'ORCA File & ZIP Security Guard',
          reasonVi: `${item.description} — Trạng thái: ${item.moderationStatus} (Tạm khóa tải công khai HTTP 403 chờ Admin duyệt).`,
          reasonEn: `${item.description} — Status: ${item.moderationStatus} (Public download locked with HTTP 403).`,
          category: 'plugin',
          level: 'engineer',
        }));
        app.renderAll();
      } catch {}
    }

    function mapBackendRoomToMessengerState(
      room: ChatRoomItem,
      msgs: ChatMessageItem[],
      polls: ChatPollItem[],
      replaceTemplateGroups: boolean,
      idxInDb: number
    ) {
      const pollByMsgId = new Map<string, ChatPollItem>();
      polls.forEach((pl) => {
        if (pl.messageId) pollByMsgId.set(pl.messageId, pl);
      });
      const msgById = new Map<string, ChatMessageItem>();
      msgs.forEach((m) => msgById.set(m.id, m));

      let latestPinnedId: string | null = null;

      const mappedGroupMsgs = msgs.map((m) => {
        const senderName = m.sender?.profile?.fullName || m.sender?.username || 'Thành viên ORCA';
        const senderBadge =
          m.sender?.profile?.badgeTitle ||
          (m.sender?.username === 'orca_admin' ? 'QUẢN TRỊ VIÊN · ADMIN' : 'Verified Member');
        const isMe = Boolean(app.state.currentUser && m.sender?.username === app.state.currentUser.username);
        const isPinned = Boolean(m.isPinned || m.pinned);
        if (isPinned) latestPinnedId = m.id;

        const linkedPoll = pollByMsgId.get(m.id);
        const rawText = linkedPoll && m.content?.startsWith('[POLL]') ? '' : m.content;

        let replyToObj: any = null;
        if (m.replyToId && msgById.has(m.replyToId)) {
          const parent = msgById.get(m.replyToId)!;
          const pSender = parent.sender?.profile?.fullName || parent.sender?.username || 'Thành viên';
          const pSnip = (parent.content || '').slice(0, 72);
          replyToObj = {
            domId: `grp-msg-${parent.id}`,
            senderName: pSender,
            snippet: pSnip,
            snippetVi: pSnip,
            snippetEn: pSnip,
          };
        }

        let sharedPostId: string | null = null;
        if (m.originPostId) {
          sharedPostId = m.originPostId;
        } else if (m.attachedMcpResourceId && Array.isArray(app.state.posts)) {
          const matchedPost = app.state.posts.find(
            (p: any) => p.backendResourceId === m.attachedMcpResourceId || p.id === m.attachedMcpResourceId
          );
          if (matchedPost) sharedPostId = matchedPost.id;
        }

        return {
          id: m.id,
          isBackendLive: true,
          from: isMe ? 'me' : 'member',
          senderId: resolveUiAccountId(m.sender?.username, senderName),
          senderName,
          badge: senderBadge,
          time: new Date(m.sentAt || Date.now()).toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          text: rawText,
          textVi: rawText,
          textEn: rawText,
          replyTo: replyToObj,
          sharedPostId,
          likes: 0,
          liked: false,
          poll: linkedPoll
            ? {
                backendPollId: linkedPoll.id,
                question: linkedPoll.question,
                questionVi: linkedPoll.question,
                questionEn: linkedPoll.question,
                allowMulti: Boolean(linkedPoll.allowMultiple),
                options: (linkedPoll.options || []).map((opt) => ({
                  backendOptionId: opt.id,
                  label: opt.optionLabel,
                  labelVi: opt.optionLabel,
                  labelEn: opt.optionLabel,
                  votes: opt.voteCount || 0,
                  voted: false,
                })),
              }
            : undefined,
        };
      });

      const members = room.community ? Object.keys(contributorUuidByAccountId)
        : (room.memberIds || []).map((id) => accountIdByBackendUuid[id]).filter(Boolean);
      const grpObj = {
        id: room.id,
        isBackendLive: true,
        nameVi: room.name || 'Cộng đồng ORCA',
        nameEn: room.nameEn || room.name || 'ORCA Community Room',
        topicVi: room.topic || 'Kênh thảo luận trực tuyến STOMP + PostgreSQL 16',
        topicEn: room.topicEn || room.topic || 'Real-time STOMP + PostgreSQL 16 Community Room',
        membersCount: members.length,
        joined: Boolean(window.localStorage.getItem('orca_access_token')),
        unread: 0,
        avatarBg: room.avatarGradient || 'from-sky-400 via-blue-500 to-indigo-600',
        iconText: (room.iconCode || 'OR').slice(0, 2).toUpperCase(),
        members,
      };

      if (replaceTemplateGroups && idxInDb === 0) {
        app.state.groups = [grpObj];
      } else {
        const existingIdx = app.state.groups.findIndex((g: any) => g.id === room.id);
        if (existingIdx >= 0) app.state.groups[existingIdx] = grpObj;
        else app.state.groups.push(grpObj);
      }

      app.state.groupChats[room.id] = mappedGroupMsgs;
      app.state.groupPinnedMsgs[room.id] = latestPinnedId;
    }

    async function hydrateContributorsAndFriends() {
      try {
        const contribs: ContributorItem[] = await OrcaApi.fetchContributors();
        contribs.forEach((c) => {
          upsertUiAccountFromBackend({
            backendUuid: c.id,
            username: c.username,
            email: c.email,
            fullName: c.fullName,
            badgeTitle: c.badgeTitle,
            statusText: c.statusText,
            bio: c.bio,
            organization: c.organization,
            location: c.location,
            skillsText: c.skillsText,
            githubUrl: c.githubUrl,
            websiteUrl: c.websiteUrl,
            avatarUrl: c.avatarUrl,
            coverBannerUrl: c.coverBannerUrl,
            coverGradient: c.coverGradient,
            reputationPoints: c.reputationPoints,
            isAdmin: c.isAdmin,
          });
        });
        if (window.localStorage.getItem('orca_access_token') && app.makeDmPairKey) {
          const friends = await OrcaApi.fetchFriends().catch(() => []);
          friends.forEach((f) => {
            const uiA = accountIdByBackendUuid[f.requesterId];
            const uiB = accountIdByBackendUuid[f.addresseeId];
            if (uiA && uiB && f.status === 'ACCEPTED') {
              app.state.friendPairs[app.makeDmPairKey(uiA, uiB)] = true;
            }
          });
        }
      } catch {}
    }

    async function hydrateLiveRoomsAndStomp() {
      try {
        const initialToken = window.localStorage.getItem('orca_access_token');
        if (!initialToken || !app.state.currentUser) return;
        const stillSignedIn = () => initialToken === window.localStorage.getItem('orca_access_token');
        const rooms = await OrcaApi.fetchRooms();
        if (!stillSignedIn()) return;
        const groupRooms = (rooms || []).filter((r) => r.roomType === 'GROUP');
        const directRooms = (rooms || []).filter((r) => r.roomType === 'DIRECT');

        // Hydrate 2-way manual 1-on-1 DM messages from PostgreSQL 16 DIRECT rooms
        await Promise.all(
          directRooms.map(async (dmRoom) => {
            const msgs = await OrcaApi.fetchMessages(dmRoom.id).catch(() => []);
            if (stillSignedIn() && msgs.length > 0 && app.makeDmPairKey) {
              const participantSet = new Set<string>((dmRoom.memberIds || []).map(id => accountIdByBackendUuid[id]).filter(Boolean));
              msgs.forEach((m) => {
                const sid = accountIdByBackendUuid[m.sender?.id] || resolveUiAccountId(m.sender?.username, m.sender?.profile?.fullName);
                if (sid) participantSet.add(sid);
              });
              if (participantSet.size === 1 && app.state.currentUser?.id) {
                participantSet.add(app.state.currentUser.id);
              }
              const parts = Array.from(participantSet);
              if (parts.length >= 2) {
                const pairKey = app.makeDmPairKey(parts[0], parts[1]);
                app.state.dmThreads[pairKey] = msgs.map((m) => {
                  const sid = accountIdByBackendUuid[m.sender?.id] || resolveUiAccountId(m.sender?.username, m.sender?.profile?.fullName);
                  const sName = m.sender?.profile?.fullName || m.sender?.username || 'Thành viên ORCA';
                  return {
                    id: m.id,
                    isBackendLive: true,
                    senderId: sid,
                    senderName: sName,
                    time: new Date(m.sentAt || Date.now()).toLocaleTimeString('vi-VN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    }),
                    text: m.content,
                    textVi: m.content,
                    textEn: m.content,
                    sharedPostId: m.originPostId || null,
                    likes: 0,
                    liked: false,
                  };
                });
              }
            }
          })
        );

        if (!groupRooms.length) return;

        const replaceStatic = true;
        const roomPayloads = await Promise.all(
          groupRooms.map(async (room) => {
            const [msgs, polls] = await Promise.all([
              OrcaApi.fetchMessages(room.id).catch(() => []),
              OrcaApi.fetchRoomPolls(room.id).catch(() => []),
            ]);
            return { room, msgs, polls };
          })
        );

        if (!stillSignedIn()) return;
        roomPayloads.forEach(({ room, msgs, polls }, idx) => {
          mapBackendRoomToMessengerState(room, msgs, polls, replaceStatic, idx);
        });

        const primaryRoom = groupRooms.find(r => r.id === app.state.activeThreadId) || groupRooms[0];
        activeLiveRoomId = primaryRoom.id;
        if (
          app.state.activeThreadType === 'group' &&
          !groupRooms.some((r) => r.id === app.state.activeThreadId)
        ) {
          app.state.activeThreadId = primaryRoom.id;
        }
        app.renderAll();

        const token = window.localStorage.getItem('orca_access_token');
        if (!stompRef.current) stompRef.current = new OrcaRealtimeSocket();
        stompRef.current.connect(
          primaryRoom.id,
          token,
          () => {
            Promise.all([
              OrcaApi.fetchMessages(primaryRoom.id).catch(() => []),
              OrcaApi.fetchRoomPolls(primaryRoom.id).catch(() => []),
            ]).then(([msgs, polls]) => {
              mapBackendRoomToMessengerState(primaryRoom, msgs, polls, false, 0);
              if (app.renderMessengerWorkspace) app.renderMessengerWorkspace();
            });
          },
          (pinnedMsg) => {
            if (!app.state.groupPinnedMsgs) app.state.groupPinnedMsgs = {};
            const isPinned = Boolean(pinnedMsg.isPinned || pinnedMsg.pinned);
            app.state.groupPinnedMsgs[primaryRoom.id] = isPinned ? pinnedMsg.id : null;
            if (app.renderMessengerWorkspace) app.renderMessengerWorkspace();
          },
          () => {
            Promise.all([
              OrcaApi.fetchMessages(primaryRoom.id).catch(() => []),
              OrcaApi.fetchRoomPolls(primaryRoom.id).catch(() => []),
            ]).then(([msgs, polls]) => {
              mapBackendRoomToMessengerState(primaryRoom, msgs, polls, false, 0);
              if (app.renderMessengerWorkspace) app.renderMessengerWorkspace();
            });
          }
        );
      } catch {}
    }

    async function hydrateQaFromBackend() {
      try {
        const liveQa = await OrcaApi.fetchQuestions();
        if (!Array.isArray(liveQa) || liveQa.length === 0) return;

        const threadsWithAnswers = await Promise.all(
          liveQa.map(async (q: QaQuestionItem) => {
            const answers = await OrcaApi.fetchAnswers(q.id).catch(() => []);
            const qAuthor =
              q.authorFullName || q.author?.profile?.fullName || q.author?.username || 'Thành viên ORCA';
            const qAuthorUiId =
              (q.authorId && accountIdByBackendUuid[q.authorId]) ||
              resolveUiAccountId(q.author?.username, qAuthor);
            return {
              id: q.id,
              isBackendLive: true,
              tag: q.categoryTag || 'Full-Stack & AI',
              author: qAuthor,
              authorId: qAuthorUiId,
              timeVi: 'Trên PostgreSQL 16',
              timeEn: 'PostgreSQL 16 Live',
              resolved: Boolean(q.resolved || q.isResolved),
              titleVi: q.title,
              titleEn: q.titleEn || q.title,
              bodyVi: q.bodyMarkdown || q.title,
              bodyEn: q.bodyMarkdownEn || q.bodyMarkdown || q.titleEn || q.title,
              answers: answers.map((a) => ({
                id: a.id,
                isBackendLive: true,
                author:
                  a.authorFullName || a.author?.profile?.fullName || a.author?.username || 'Chuyên gia ORCA',
                badge: a.authorBadge || a.author?.profile?.badgeTitle || 'Verified Responder',
                accepted: Boolean(a.accepted || a.isAccepted),
                votes: a.voteScore || 0,
                voted: false,
                textVi: a.bodyMarkdown,
                textEn: a.bodyMarkdownEn || a.bodyMarkdown,
              })),
            };
          })
        );
        app.state.qaThreads = threadsWithAnswers;
      } catch {}
    }

    function scheduleSaveUiPreferences() {
      if (!window.localStorage.getItem('orca_access_token')) return;
      if (prefSyncTimer) clearTimeout(prefSyncTimer);
      prefSyncTimer = setTimeout(() => {
        const liquidRaw = window.localStorage.getItem('orca_glass_config_v7') || JSON.stringify(app.state.glassConfig || {});
        const vueRaw = window.localStorage.getItem('orca_vue_glass_v1') || '{}';
        OrcaApi.saveUiPreferences({
          themeMode: app.state.dark ? 'dark' : 'light',
          locale: app.state.lang || 'vi',
          ultraWide: Boolean(app.state.ultraWide),
          cityCode: app.state.city?.id || 'quynhon',
          timezone: app.state.city?.tz || 'Asia/Ho_Chi_Minh',
          liquidGlassJson: liquidRaw,
          vueGlassJson: vueRaw,
        }).catch(() => {});
      }, 650);
    }

    async function hydrateAllFromBackend(freshLogin = false) {
      let tok = window.localStorage.getItem('orca_access_token');
      const sessionUnchanged = () => window.localStorage.getItem('orca_access_token') === tok;
      await hydrateContributorsAndFriends();
      if (!sessionUnchanged()) return;
      if (tok && !freshLogin) {
        try {
          const user = await OrcaApi.fetchMe();
          if (window.localStorage.getItem('orca_access_token') !== tok) return;
          applyUserSessionToUi(user);
        } catch (error) {
          if (!sessionUnchanged()) return;
          // Navigation aborts in-flight reads. Only an explicit denial ends a session.
          if (error instanceof OrcaHttpError && [401, 403].includes(error.status)) {
            handleLiveLogout();
            applyUserSessionToUi(null);
            tok = null;
          } else {
            app.showToast('Chưa thể xác nhận phiên. Vui lòng tải lại trang khi kết nối ổn định.');
          }
        }
      }

      try {
        const [livePosts, liveResources, bookmarks] = await Promise.all([
          OrcaApi.fetchPosts(),
          OrcaApi.fetchResources(),
          tok ? OrcaApi.fetchMyBookmarks().catch(() => []) : Promise.resolve([]),
        ]);

        if (Array.isArray(livePosts) && livePosts.length > 0) {
          const prevActiveId = app.state.activePostId;
          const combined = await convertPostAndResources(
            livePosts,
            Array.isArray(liveResources) ? liveResources : [],
            bookmarks
          );
          if (!sessionUnchanged()) return;
          app.state.posts = combined;
          if (!combined.some((x) => x.id === prevActiveId)) {
            app.state.activePostId = combined[0].id;
          }
        }

        await hydrateQaFromBackend();
        if (!sessionUnchanged()) return;
        app.renderAll();
        await Promise.all([hydrateLiveRoomsAndStomp(), hydrateModerationQueueIfAdmin()]);
      } catch {
        app.showToast('Không tải được dữ liệu ORCA. Vui lòng kiểm tra kết nối.');
      }
    }

    window.localStorage.removeItem('orca_refresh_token');
    hydrateAllFromBackend().then(() => {
      if (!containerRef.current) return;
      const message = document.getElementById('orcaStartupStatus');
      if (app.state.posts?.some((post: any) => post.isBackendLive)) {
        containerRef.current.removeAttribute('inert');
        containerRef.current.dataset.orcaReady = 'true';
        message?.remove();
      } else if (message) {
        message.textContent = 'Chưa kết nối được ORCA. Tải lại trang để thử lại.';
      }
    });

    // -------------------------------------------------------------------
    // CAPTURE-PHASE LIVE POSTGRESQL 16 MUTATION HANDLERS
    // -------------------------------------------------------------------
    const loginForm = document.getElementById('orcaLoginForm') as HTMLFormElement | null;
    const handleLiveLogin = async (ev: Event) => {
      const idInp = document.getElementById('loginIdentifierInput') as HTMLInputElement | null;
      const pwInp = document.getElementById('loginPasswordInput') as HTMLInputElement | null;
      if (!idInp || !pwInp) return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      try {
        const res = await OrcaApi.login({ identifier: idInp.value.trim(), password: pwInp.value });
        window.localStorage.setItem('orca_access_token', res.accessToken);
        applyUserSessionToUi(res.user);
        document.getElementById('authModal')?.classList.add('hidden');
        loginForm?.reset();
        app.showToast(`Chào mừng ${res.user.fullName} đã đăng nhập (JWT xác thực)!`);
        await hydrateAllFromBackend(true);
      } catch (err: any) {
        app.showToast(err?.message || 'Sai tên đăng nhập/email hoặc mật khẩu!');
      }
    };
    loginForm?.addEventListener('submit', handleLiveLogin, true);

    const regForm = document.getElementById('orcaRegisterForm') as HTMLFormElement | null;
    const handleLiveRegister = async (ev: Event) => {
      const fullName = (document.getElementById('regFullNameInput') as HTMLInputElement | null)?.value.trim() || '';
      const username = (document.getElementById('regUsernameInput') as HTMLInputElement | null)?.value.trim() || '';
      const email = (document.getElementById('regEmailInput') as HTMLInputElement | null)?.value.trim() || '';
      const password = (document.getElementById('regPasswordInput') as HTMLInputElement | null)?.value || '';
      const confirmPw = (document.getElementById('regConfirmPasswordInput') as HTMLInputElement | null)?.value || '';
      if (password.length < 8) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        app.showToast('Mật khẩu cần tối thiểu 8 ký tự!');
        return;
      }
      if (password !== confirmPw) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        app.showToast('Mật khẩu nhập lại không khớp!');
        return;
      }
      ev.preventDefault();
      ev.stopImmediatePropagation();
      try {
        const res = await OrcaApi.register({
          username,
          email,
          password,
          fullName,
          headline: 'ORCA Community Member',
        });
        window.localStorage.setItem('orca_access_token', res.accessToken);
        applyUserSessionToUi(res.user);
        document.getElementById('authModal')?.classList.add('hidden');
        regForm?.reset();
        app.showToast(`Đăng ký thành công tài khoản ${res.user.fullName} trên PostgreSQL 16!`);
        await hydrateAllFromBackend(true);
      } catch (err: any) {
        app.showToast(err?.message || 'Không thể đăng ký tài khoản (Username hoặc Email đã tồn tại).');
      }
    };
    regForm?.addEventListener('submit', handleLiveRegister, true);

    const logoutBtn = document.getElementById('headerLogoutBtn');
    function handleLiveLogout() {
      if (scratchpadTimer) clearTimeout(scratchpadTimer);
      if (prefSyncTimer) clearTimeout(prefSyncTimer);
      app.state.bookmarksByUser = {};
      app.state.dmThreads = {};
      app.state.friendPairs = {};
      app.state.groupChats = {};
      app.state.groups = [];
      app.state.modQueue = [];
      app.state.pendingReply = null;
      stompRef.current?.disconnect();
      window.localStorage.removeItem('orca_access_token');
      window.localStorage.removeItem('orca_refresh_token');
      window.localStorage.removeItem('orca_user');
      if (app.resetComposerFormUiState) app.resetComposerFormUiState();
    }
    logoutBtn?.addEventListener('click', handleLiveLogout, true);

    // Personal Profile Customizer Persistence (#editProfileForm & quick Avatar/Cover pickers)
    const editProfileForm = document.getElementById('editProfileForm') as HTMLFormElement | null;
    const handleLiveEditProfileSync = () => {
      if (!window.localStorage.getItem('orca_access_token')) return;
      setTimeout(async () => {
        const cur = app.state.currentUser;
        if (!cur) return;
        const acc = app.findAccountById ? app.findAccountById(cur.id) : null;
        if (!acc) return;
        try {
          const updated = await OrcaApi.updateProfile({
            username: acc.username,
            fullName: acc.displayName || acc.name,
            badgeTitle: acc.badge,
            headline: acc.badge,
            statusText: acc.statusText || '',
            bio: acc.bio || '',
            organization: acc.organization || '',
            location: acc.location || '',
            skillsText: Array.isArray(acc.skills) ? acc.skills.join(', ') : '',
            githubUrl: acc.githubUrl || '',
            websiteUrl: acc.websiteUrl || '',
            avatarUrl: acc.avatarUrl || '',
            coverBannerUrl: acc.coverBannerUrl || '',
            coverGradient: acc.coverGradient || 'from-cyan-500 via-sky-600 to-indigo-700',
          });
          window.localStorage.setItem('orca_access_token', updated.accessToken);
          window.localStorage.setItem('orca_user', JSON.stringify(updated.user));
        } catch (err: any) {
          app.showToast(err?.message || 'Không thể đồng bộ hồ sơ cá nhân lên máy chủ.');
        }
      }, 80);
    };
    editProfileForm?.addEventListener('submit', handleLiveEditProfileSync);

    const quickAvatarInp = document.getElementById('quickProfileAvatarFileInput') as HTMLInputElement | null;
    const quickBannerInp = document.getElementById('quickProfileBannerFileInput') as HTMLInputElement | null;
    const handleQuickProfileMediaUpload = async (ev: Event, targetField: 'avatar' | 'banner') => {
      if (!window.localStorage.getItem('orca_access_token')) return;
      const inp = ev.target as HTMLInputElement | null;
      const file = inp?.files?.[0];
      if (!file) return;
      try {
        const uploaded = await OrcaApi.uploadMedia(file);
        const mediaUrl = resolveMediaUrl(uploaded.url) || uploaded.url;
        const cur = app.state.currentUser;
        const acc = cur && app.findAccountById ? app.findAccountById(cur.id) : null;
        if (acc) {
          if (targetField === 'avatar') acc.avatarUrl = mediaUrl;
          else acc.coverBannerUrl = mediaUrl;
        }
        const updated = await OrcaApi.updateProfile(
          targetField === 'avatar' ? { avatarUrl: uploaded.url } : { coverBannerUrl: uploaded.url }
        );
        window.localStorage.setItem('orca_access_token', updated.accessToken);
        window.localStorage.setItem('orca_user', JSON.stringify(updated.user));
        applyUserSessionToUi(updated.user);
      } catch {}
    };
    const onQuickAvatar = (e: Event) => handleQuickProfileMediaUpload(e, 'avatar');
    const onQuickBanner = (e: Event) => handleQuickProfileMediaUpload(e, 'banner');
    quickAvatarInp?.addEventListener('change', onQuickAvatar, true);
    quickBannerInp?.addEventListener('change', onQuickBanner, true);

    // Quick Universal Link (GitHub / Website / YouTube) Paste Studio
    const quickPubBtn = document.getElementById('publishQuickYtBtn');
    const handleLiveQuickLinkPublish = async (ev: Event) => {
      if (!window.localStorage.getItem('orca_access_token')) return;
      const quickInp = document.getElementById('quickYtPasteInput') as HTMLInputElement | null;
      const quickTitleInp = document.getElementById('quickYtCustomTitleInput') as HTMLInputElement | null;
      const raw = quickInp?.value.trim() || '';
      const parsed = app.parseOrcaSharedLink ? app.parseOrcaSharedLink(raw) : null;
      if (!parsed) return;

      ev.preventDefault();
      ev.stopImmediatePropagation();

      const defaultTitleVi =
        parsed.type === 'github'
          ? `Chia sẻ Dự án GitHub: ${parsed.owner}/${parsed.repo}`
          : parsed.type === 'youtube'
            ? `Chia sẻ Video Kỹ thuật & Demo trực quan (${parsed.videoId})`
            : `Chia sẻ Website & Tài liệu: ${parsed.hostname}`;
      const defaultTitleEn =
        parsed.type === 'github'
          ? `GitHub Open Source Share: ${parsed.owner}/${parsed.repo}`
          : parsed.type === 'youtube'
            ? `Technical Video Spotlight (${parsed.videoId})`
            : `Website & Documentation Share: ${parsed.hostname}`;

      const finalTitle = quickTitleInp?.value.trim() || defaultTitleVi;
      const postCat = parsed.type === 'github' ? 'project' : parsed.type === 'website' ? 'webdev' : 'other';
      const { categoryId, postType } = mapFrontendCategoryToBackend(postCat, false);
      const autoTags = parsed.type === 'github' ? ['GitHub', parsed.repo] : [parsed.hostname];

      try {
        const mdVi = [
          '## 01. Tổng quan Liên kết Chia sẻ',
          `Liên kết gốc đã xác thực: ${parsed.url}`,
          parsed.cloneCmd ? `## 02. Sao chép Nhanh Kho Mã Nguồn\n\`\`\`bash\n${parsed.cloneCmd}\n\`\`\`` : '',
        ]
          .filter(Boolean)
          .join('\n\n');

        const mdEn = [
          '## 01. Shared Resource Overview',
          `Verified target URL: ${parsed.url}`,
          parsed.cloneCmd ? `## 02. Quick Repository Clone\n\`\`\`bash\n${parsed.cloneCmd}\n\`\`\`` : '',
        ]
          .filter(Boolean)
          .join('\n\n');

        const created = await OrcaApi.createPost({
          categoryId,
          postType,
          audienceTier: 'GENERAL',
          title: finalTitle.length >= 5 ? finalTitle : `${finalTitle} — ORCA`,
          titleEn: quickTitleInp?.value.trim() || defaultTitleEn,
          summary: `Chia sẻ liên kết trực tiếp (${parsed.url}). Bạn có thể mở liên kết gốc, sao chép nhanh đường dẫn hoặc thảo luận cùng cộng đồng ngay bên dưới.`,
          summaryEn: `Direct link share (${parsed.url}). Open the target resource, copy the link in one click, or discuss below.`,
          contentMarkdown: mdVi,
          contentMarkdownEn: mdEn,
          sharedUrl: parsed.url,
          topicTags: autoTags,
          modBadge: 'Link Verified',
        });
        if (quickInp) quickInp.value = '';
        if (quickTitleInp) quickTitleInp.value = '';
        document.getElementById('quickYtPreviewContainer')?.classList.add('hidden');
        document.getElementById('clearQuickYtBtn')?.classList.add('hidden');
        app.state.filterAgent = 'All';
        app.state.activePostId = created.id;
        await hydrateAllFromBackend();
        app.showToast('Đã đăng bài chia sẻ Liên kết lên PostgreSQL 16!');
      } catch (err: any) {
        app.showToast(err?.message || 'Không thể lưu liên kết chia sẻ.');
      }
    };
    quickPubBtn?.addEventListener('click', handleLiveQuickLinkPublish, true);

    // Unified Drag-and-Drop Composer Modal (#composerForm + state.composerAttachments) -> PostgreSQL 16
    const composerForm = document.getElementById('composerForm') as HTMLFormElement | null;
    const handleLiveComposerSubmit = async (ev: Event) => {
      const token = window.localStorage.getItem('orca_access_token');
      if (!token) return;

      const title = (document.getElementById('compTitle') as HTMLInputElement | null)?.value.trim() || '';
      const summary = (document.getElementById('compSummary') as HTMLTextAreaElement | null)?.value.trim() || '';
      const code = (document.getElementById('compCode') as HTMLInputElement | HTMLTextAreaElement | null)?.value.trim() || '';
      const cat = (document.getElementById('compCategory') as HTMLSelectElement | null)?.value || 'other';
      const lvl = (document.getElementById('compLevel') as HTMLSelectElement | null)?.value || 'general';
      const ag = (document.getElementById('compAgent') as HTMLSelectElement | null)?.value || 'none';
      const customTagsRaw = (document.getElementById('compCustomTagsInput') as HTMLInputElement | null)?.value.trim() || '';
      const rawLink = (document.getElementById('compYoutubeUrl') as HTMLInputElement | null)?.value.trim() || '';
      const isAdminUser = Boolean(app.state.currentUser?.role === 'ADMIN');
      const isFoundationOfficial = Boolean(
        isAdminUser && (document.getElementById('compIsFoundationChk') as HTMLInputElement | null)?.checked
      );

      if (!title || !summary) return;
      ev.preventDefault();
      ev.stopImmediatePropagation();

      const staged: any[] = Array.isArray(app.state.composerAttachments) ? app.state.composerAttachments.slice() : [];
      const imgAtt = staged.find((x) => x.kind === 'image' && x.rawFile) || null;
      const vidAtt = staged.find((x) => x.kind === 'video' && x.rawFile) || null;
      const zipAtt = staged.find((x) => x.kind === 'zip' && x.rawFile) || null;

      const scanBox = document.getElementById('modScanStatusBox');
      if (scanBox) {
        scanBox.classList.remove('hidden');
        scanBox.innerHTML = '<div class="text-sky-400">⟳ Đang kiểm tra chữ ký nhị phân SHA-256 &amp; lưu dữ liệu lên PostgreSQL 16...</div>';
      }

      try {
        let coverMediaId: string | null = null;
        let coverCaptionVi = title;
        if (vidAtt?.rawFile) {
          const uploadedVid = await OrcaApi.uploadMedia(vidAtt.rawFile);
          coverMediaId = uploadedVid.id;
          coverCaptionVi = vidAtt.name;
        } else if (imgAtt?.rawFile) {
          const uploadedImg = await OrcaApi.uploadMedia(imgAtt.rawFile);
          coverMediaId = uploadedImg.id;
          coverCaptionVi = `${imgAtt.name} · ${title}`;
        }

        const customTags = customTagsRaw
          ? customTagsRaw.split(/[,;#]+/).map((s) => s.trim()).filter(Boolean).slice(0, 6)
          : [];
        const selectedPlatforms =
          !ag || ag === 'none' ? [] : ag === 'Multi-Platform' ? ['Claude', 'Gemini', 'Codex'] : [ag];
        const allTopicTags = Array.from(new Set([...selectedPlatforms, ...customTags]));

        const detectedUrl = rawLink || (app.extractOrcaAnyUrl ? app.extractOrcaAnyUrl(summary) : '');
        const { categoryId, postType } = mapFrontendCategoryToBackend(cat, isFoundationOfficial);
        const audienceTier = mapFrontendAudienceToBackend(lvl);

        // Pre-scan & upload ZIP archive through 3-layer security guard
        let pendingResourceMeta: any = null;
        if (zipAtt?.rawFile || (code && (cat === 'mcp' || cat === 'prompt' || cat === 'plugin'))) {
          const resType =
            cat === 'prompt'
              ? 'PROMPT'
              : cat === 'plugin'
                ? 'PLUGIN'
                : cat === 'mcp'
                  ? 'MCP_SERVER'
                  : 'GENERAL_PACKAGE';
          pendingResourceMeta = {
            resourceType: resType,
            supportedPlatforms: selectedPlatforms,
            title: title.length >= 5 ? title : `${title} Package`,
            description: summary,
            versionNumber: 'v1.0.0',
            changelog: 'Xuất bản trực tiếp từ giao diện ORCA WEB',
            inlineSnippet: code || '// ORCA Verified Package',
          };

          if (zipAtt?.rawFile) {
            const preUploadedRes = await OrcaApi.uploadResourceWithZip(pendingResourceMeta, zipAtt.rawFile);
            pendingResourceMeta = null;
            if (preUploadedRes.moderationStatus === 'FLAGGED') {
              if (scanBox) {
                scanBox.innerHTML +=
                  '<div class="text-amber-400">⚠ Phát hiện tệp thực thi trong gói ZIP → Đã chuyển tự động sang Hàng đợi Quản trị viên (HTTP 403 khóa tải công khai)!</div>';
              }
              await hydrateModerationQueueIfAdmin();
              setTimeout(() => {
                document.getElementById('composerModal')?.classList.add('hidden');
                if (app.resetComposerFormUiState) app.resetComposerFormUiState();
                // Strict 3-tier RBAC: NEVER open Admin Console modal for non-Admin Members!
                if (isAdminUser) {
                  document.getElementById('modQueueModal')?.classList.remove('hidden');
                }
                app.showToast('Gói tệp chứa script thực thi đã được chuyển tới Hàng đợi Admin để kiểm duyệt an toàn.');
              }, 650);
              return;
            }
          }
        }

        const mdContent = [
          '## 01. Nội dung chi tiết',
          summary,
          detectedUrl ? `Liên kết đính kèm: ${detectedUrl}` : '',
          code ? `## 02. Mã nguồn & Cấu hình\n\`\`\`\n${code}\n\`\`\`` : '',
        ]
          .filter(Boolean)
          .join('\n\n');

        const createdPost = await OrcaApi.createPost({
          categoryId,
          postType,
          audienceTier,
          title: title.length >= 5 ? title : `${title} — ORCA`,
          titleEn: title.length >= 5 ? title : `${title} — ORCA`,
          summary,
          summaryEn: summary,
          contentMarkdown: mdContent,
          contentMarkdownEn: mdContent,
          coverMediaId,
          coverCaptionVi,
          coverCaptionEn: coverCaptionVi,
          sharedUrl: detectedUrl || null,
          topicTags: allTopicTags,
          modBadge: isFoundationOfficial ? 'ORCA Official Release' : 'ORCA Auto-Guard Verified',
        });

        if (pendingResourceMeta) {
          await OrcaApi.uploadResourceWithZip(
            { ...pendingResourceMeta, linkedPostId: createdPost.id },
            null
          );
        }

        if (selectedPlatforms.length === 0) app.state.filterAgent = 'All';
        app.state.activePostId = createdPost.id;
        app.state.view = 'explore';
        await hydrateAllFromBackend();
        setTimeout(() => {
          document.getElementById('composerModal')?.classList.add('hidden');
          if (app.resetComposerFormUiState) app.resetComposerFormUiState();
          app.showToast('Đã xuất bản bài đăng mới lên PostgreSQL 16!');
        }, 320);
      } catch (err: any) {
        scanBox?.classList.add('hidden');
        app.showToast(err?.message || 'Lỗi khi lưu bài đăng lên máy chủ.');
      }
    };
    composerForm?.addEventListener('submit', handleLiveComposerSubmit, true);

    // Article Discussion Comment under Deep Reader (#qaSubmitForm)
    const articleQaForm = document.getElementById('qaSubmitForm') as HTMLFormElement | null;
    const handleLiveArticleComment = async (ev: Event) => {
      if (!window.localStorage.getItem('orca_access_token')) return;
      const inp = document.getElementById('qaInputBox') as HTMLInputElement | null;
      const val = inp?.value.trim() || '';
      const activePost = (app.state.posts || []).find((p: any) => p.id === app.state.activePostId);
      if (!val || !activePost || !activePost.isBackendLive || activePost.backendResourceId === activePost.id) return;

      ev.preventDefault();
      ev.stopImmediatePropagation();
      try {
        const saved = await OrcaApi.addPostComment(activePost.id, val);
        activePost.qa.unshift({
          id: saved.id,
          user: saved.authorFullName || 'Thành viên ORCA',
          text: saved.content,
          textVi: saved.content,
          textEn: saved.content,
          best: false,
        });
        if (inp) inp.value = '';
        if (app.renderReaderView) app.renderReaderView();
        app.showToast('Đã lưu thảo luận bài viết lên PostgreSQL 16!');
      } catch (err: any) {
        app.showToast(err?.message || 'Không thể gửi bình luận.');
      }
    };
    articleQaForm?.addEventListener('submit', handleLiveArticleComment, true);

    // Deep Reader Scratchpad Notes -> Debounced sync to PostgreSQL saved_bookmarks
    const scratchpadInp = document.getElementById('readerScratchpadInput') as HTMLTextAreaElement | null;
    const handleScratchpadSync = () => {
      if (!window.localStorage.getItem('orca_access_token') || !scratchpadInp) return;
      const activePost = (app.state.posts || []).find((p: any) => p.id === app.state.activePostId);
      if (!activePost || !UUID_RE.test(activePost.id) || activePost.backendResourceId === activePost.id) return;
      if (scratchpadTimer) clearTimeout(scratchpadTimer);
      const noteVal = scratchpadInp.value;
      scratchpadTimer = setTimeout(() => {
        const pctTxt = document.getElementById('tocMiniPctBadge')?.textContent || '0%';
        const pct = Math.min(100, Math.max(0, parseInt(pctTxt, 10) || 0));
        OrcaApi.saveReadingProgress(activePost.id, pct, noteVal).catch(() => {});
      }, 700);
    };
    scratchpadInp?.addEventListener('input', handleScratchpadSync);

    // AI Copilot Custom Ask, Quick Prompt Lab & Focus Timer -> Persist to Subsystem 6 tables
    const copilotForm = document.getElementById('copilotAskForm') as HTMLFormElement | null;
    const handleCopilotFormLog = () => {
      setTimeout(() => {
        const resp = document.getElementById('copilotResponseBox')?.textContent?.trim() || '';
        const pid = UUID_RE.test(app.state.activePostId || '') ? app.state.activePostId : null;
        if (resp) {
          OrcaApi.recordCopilotAnalysis({
            postId: pid,
            analysisMode: 'CUSTOM',
            promptQuery: 'Custom Reader Query',
            responseText: resp,
          }).catch(() => {});
        }
      }, 60);
    };
    copilotForm?.addEventListener('submit', handleCopilotFormLog);

    const quickPromptBtn = document.getElementById('runQuickPromptBtn');
    const handleQuickPromptLog = () => {
      setTimeout(() => {
        const topic = (document.getElementById('quickLabTopic') as HTMLInputElement | null)?.value.trim() || 'PostgreSQL Query Tuning';
        const targetAgent = (document.getElementById('quickLabAgent') as HTMLSelectElement | null)?.value || 'Claude';
        const compiled = document.getElementById('quickLabPreview')?.textContent?.trim() || '';
        if (compiled) {
          OrcaApi.recordPromptLab({ targetAgent, topic, compiledPrompt: compiled }).catch(() => {});
        }
      }, 50);
    };
    quickPromptBtn?.addEventListener('click', handleQuickPromptLog);

    const focusBtn = document.getElementById('focusStartPauseBtn');
    const handleFocusLog = () => {
      if (!window.localStorage.getItem('orca_access_token')) return;
      setTimeout(() => {
        if (app.state.focusRunning) {
          const pid = UUID_RE.test(app.state.activePostId || '') ? app.state.activePostId : null;
          const mins = Math.round((app.state.focusDuration || 1500) / 60);
          OrcaApi.recordFocusSession({ relatedPostId: pid, durationMinutes: mins, completed: false }).catch(() => {});
        }
      }, 50);
    };
    focusBtn?.addEventListener('click', handleFocusLog);

    const handleUiPrefChange = (ev: Event) => {
      const t = ev.target as HTMLElement | null;
      if (!t) return;
      if (
        t.closest('#glassCustomizerPopover, #vueGlassStudioPopover, #themeToggleBtn, #langToggleBtn, #wideModeToggleBtn, #clockPopover')
      ) {
        scheduleSaveUiPreferences();
      }
    };
    document.body.addEventListener('change', handleUiPrefChange);

    // Delegated Clicks: Admin Moderation, Delete Post, Copy/Fork/Upvote/Bookmark, Copilot, Friendship, Q&A, Messenger
    const handleLiveBodyClick = async (ev: MouseEvent) => {
      const target = ev.target as HTMLElement | null;
      if (!target) return;
      const hasToken = Boolean(window.localStorage.getItem('orca_access_token'));

      if (target.closest('#themeToggleBtn, #langToggleBtn, #wideModeToggleBtn, .orca-palette-btn, .city-pick-btn')) {
        scheduleSaveUiPreferences();
      }

      const copBtn = target.closest<HTMLElement>('.copilot-action-btn');
      if (copBtn) {
        const mode = (copBtn.getAttribute('data-copilot-mode') || 'SUMMARY').toUpperCase();
        setTimeout(() => {
          const resp = document.getElementById('copilotResponseBox')?.textContent?.trim() || '';
          const pid = UUID_RE.test(app.state.activePostId || '') ? app.state.activePostId : null;
          if (resp) {
            OrcaApi.recordCopilotAnalysis({ postId: pid, analysisMode: mode, responseText: resp }).catch(() => {});
          }
        }, 60);
      }

      // 1. Admin Console Direct Delete Post ([data-admin-del-post])
      const adminDelBtn = target.closest<HTMLElement>('[data-admin-del-post]');
      if (adminDelBtn && hasToken && app.state.currentUser?.role === 'ADMIN') {
        const delPid = adminDelBtn.getAttribute('data-admin-del-post') || '';
        const postObj = (app.state.posts || []).find((p: any) => p.id === delPid);
        if (postObj && postObj.isBackendLive && UUID_RE.test(delPid)) {
          OrcaApi.deletePost(delPid).catch(() => {});
        }
      }

      // 2. Admin Moderation Approve / Reject
      const modBtn = target.closest<HTMLElement>('[data-mod-action]');
      if (modBtn && hasToken) {
        const modId = modBtn.getAttribute('data-mod-id') || '';
        const action = modBtn.getAttribute('data-mod-action');
        const item = (app.state.modQueue || []).find((m: any) => m.id === modId);
        if (item && item.isBackendLive) {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          try {
            await OrcaApi.reviewResource(
              modId,
              action === 'approve' ? 'APPROVED' : 'REJECTED',
              action === 'approve' ? 'Admin phê duyệt công khai từ giao diện ORCA.' : 'Admin từ chối gói nghi vấn.'
            );
            await hydrateAllFromBackend();
            app.showToast(
              action === 'approve' ? 'Đã phê duyệt gói tài nguyên lên Kho MCP!' : 'Đã từ chối gói tài nguyên nghi vấn.'
            );
          } catch (err: any) {
            app.showToast(err?.message || 'Không có quyền thực hiện kiểm duyệt Admin.');
          }
          return;
        }
      }

      // 3. Post / Resource Card Actions (Copy, Fork, Upvote, Bookmark, 2-Click Delete)
      const actEl = target.closest<HTMLElement>('[data-action]');
      if (actEl) {
        const action = actEl.getAttribute('data-action');
        const pid = actEl.getAttribute('data-post-id') || '';
        const post = (app.state.posts || []).find((p: any) => p.id === pid);

        if (action === 'delete-post' && hasToken && post?.isBackendLive && UUID_RE.test(pid)) {
          if (app.state.pendingDeletePostId === pid) {
            OrcaApi.deletePost(pid).catch(() => {});
          }
          return;
        }

        if (action === 'copy-code' && post?.backendResourceId) {
          OrcaApi.copyResource(post.backendResourceId).catch(() => {});
          return;
        }

        if (action === 'fork-post' && hasToken && post?.backendResourceId) {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          try {
            const forked = await OrcaApi.forkResource(post.backendResourceId);
            await hydrateAllFromBackend();
            app.showToast(`Đã tạo nhánh Fork ${forked.currentVersion} trên PostgreSQL 16!`);
          } catch (err: any) {
            app.showToast(err?.message || 'Không thể tạo nhánh Fork.');
          }
          return;
        }

        if (action === 'upvote' && hasToken && post?.isBackendLive && post.backendResourceId !== post.id) {
          OrcaApi.toggleUpvotePost(post.id).catch(() => {});
          return;
        }

        if (action === 'bookmark' && hasToken && post?.isBackendLive && post.backendResourceId !== post.id) {
          OrcaApi.toggleBookmarkPost(post.id).catch(() => {});
          return;
        }
      }

      // 4. 1-on-1 Friendship Persistence ([data-toggle-friend])
      const friendBtn = target.closest<HTMLElement>('[data-toggle-friend]');
      if (friendBtn && hasToken) {
        const uiId = friendBtn.getAttribute('data-toggle-friend') || '';
        const targetUid = contributorUuidByAccountId[uiId];
        if (targetUid && targetUid !== app.state.currentUser?.backendUuid) {
          OrcaApi.toggleFriend(targetUid).catch(() => {});
        }
      }

      // 5. Q&A Forum Vote & Accept Best Answer
      const qVoteBtn = target.closest<HTMLElement>('[data-qa-vote]');
      if (qVoteBtn && hasToken) {
        const thId = qVoteBtn.getAttribute('data-qa-vote') || '';
        const ansId = qVoteBtn.getAttribute('data-ans-id') || '';
        const th = (app.state.qaThreads || []).find((x: any) => x.id === thId);
        const ans = th?.answers?.find((a: any) => a.id === ansId);
        if (ans && ans.isBackendLive) {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          try {
            const updated = await OrcaApi.voteAnswer(ansId, 1);
            ans.voted = true;
            ans.votes = updated.voteScore;
            if (app.renderQaForumWorkspace) app.renderQaForumWorkspace();
          } catch {}
          return;
        }
      }

      const qAcceptBtn = target.closest<HTMLElement>('[data-qa-accept]');
      if (qAcceptBtn && hasToken) {
        const thId = qAcceptBtn.getAttribute('data-qa-accept') || '';
        const ansId = qAcceptBtn.getAttribute('data-ans-id') || '';
        const th = (app.state.qaThreads || []).find((x: any) => x.id === thId);
        const ans = th?.answers?.find((a: any) => a.id === ansId);
        if (ans && ans.isBackendLive) {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          try {
            await OrcaApi.acceptAnswer(ansId);
            await hydrateQaFromBackend();
            if (app.renderQaForumWorkspace) app.renderQaForumWorkspace();
            app.showToast('✓ Đã lưu Best Answer trên PostgreSQL 16!');
          } catch (err: any) {
            app.showToast(err?.message || 'Chỉ người đặt câu hỏi hoặc Admin mới có quyền chọn Best Answer.');
          }
          return;
        }
      }

      // 6. Messenger Pin / Unpin & Poll Option Vote on Live PostgreSQL Group
      const pinBtn = target.closest<HTMLElement>('[data-pin-grp-msg]');
      if (pinBtn && hasToken && app.state.activeThreadType === 'group') {
        const gid = app.state.activeThreadId;
        const grp = (app.state.groups || []).find((g: any) => g.id === gid);
        const mid = pinBtn.getAttribute('data-pin-grp-msg') || '';
        if (grp?.isBackendLive && mid) {
          const willPin = app.state.groupPinnedMsgs?.[gid] !== mid;
          OrcaApi.togglePinMessage(mid, willPin).catch(() => {});
        }
      }

      const unpinHdrBtn = target.closest<HTMLElement>('[data-unpin-group]');
      if (unpinHdrBtn && hasToken) {
        const gid = unpinHdrBtn.getAttribute('data-unpin-group') || '';
        const curMid = app.state.groupPinnedMsgs?.[gid];
        const grp = (app.state.groups || []).find((g: any) => g.id === gid);
        if (grp?.isBackendLive && curMid) {
          OrcaApi.togglePinMessage(curMid, false).catch(() => {});
        }
      }

      const votePollBtn = target.closest<HTMLElement>('[data-vote-poll-msg]');
      if (votePollBtn && hasToken && app.state.activeThreadType === 'group') {
        const gid = app.state.activeThreadId;
        const mIdx = Number(votePollBtn.getAttribute('data-vote-poll-msg'));
        const oIdx = Number(votePollBtn.getAttribute('data-vote-opt'));
        const msgObj = (app.state.groupChats?.[gid] || [])[mIdx];
        const pollId = msgObj?.poll?.backendPollId;
        const optId = msgObj?.poll?.options?.[oIdx]?.backendOptionId;
        if (pollId && optId) {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          try {
            await OrcaApi.votePoll(pollId, optId);
            await hydrateLiveRoomsAndStomp();
          } catch {}
        }
      }
    };
    document.body.addEventListener('click', handleLiveBodyClick, true);

    const handleLiveBodySubmit = async (ev: Event) => {
      const target = ev.target as HTMLElement | null;
      if (!target || !window.localStorage.getItem('orca_access_token')) return;
      const replyForm = target.closest<HTMLFormElement>('[data-qa-reply-form]');
      if (!replyForm) return;
      const thId = replyForm.getAttribute('data-qa-reply-form') || '';
      const th = (app.state.qaThreads || []).find((x: any) => x.id === thId);
      if (!th || !th.isBackendLive) return;

      const inp = replyForm.querySelector<HTMLInputElement>('.qa-reply-inp');
      const val = inp?.value.trim() || '';
      if (!val) return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      try {
        await OrcaApi.postAnswer(thId, val, val);
        if (inp) inp.value = '';
        await hydrateQaFromBackend();
        if (app.renderQaForumWorkspace) app.renderQaForumWorkspace();
        app.showToast('Đã đăng câu trả lời kỹ thuật lên PostgreSQL 16!');
      } catch (err: any) {
        app.showToast(err?.message || 'Không thể gửi câu trả lời.');
      }
    };
    document.body.addEventListener('submit', handleLiveBodySubmit, true);

    const qaForm = document.getElementById('newQaThreadForm') as HTMLFormElement | null;
    const handleLiveQaSubmit = async (ev: Event) => {
      if (!window.localStorage.getItem('orca_access_token')) return;
      const tInp = document.getElementById('newQaTitleInput') as HTMLInputElement | null;
      const tagSel = document.getElementById('newQaTagSelect') as HTMLSelectElement | null;
      const bInp = document.getElementById('newQaBodyInput') as HTMLTextAreaElement | null;
      if (!tInp?.value.trim() || !bInp?.value.trim()) return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      try {
        await OrcaApi.createQuestion({
          categoryTag: tagSel?.value || 'Full-Stack & AI',
          title: tInp.value.trim(),
          titleEn: tInp.value.trim(),
          bodyMarkdown: bInp.value.trim(),
          bodyMarkdownEn: bInp.value.trim(),
        });
        qaForm?.reset();
        qaForm?.classList.add('hidden');
        await hydrateQaFromBackend();
        if (app.renderQaForumWorkspace) app.renderQaForumWorkspace();
        app.showToast('Đã đăng câu hỏi mới lên Sảnh Hỏi đáp Q&A!');
      } catch (err: any) {
        app.showToast(err?.message || 'Không thể gửi câu hỏi.');
      }
    };
    qaForm?.addEventListener('submit', handleLiveQaSubmit, true);

    const createGrpForm = document.getElementById('createGroupForm') as HTMLFormElement | null;
    const handleLiveCreateGroup = async (ev: Event) => {
      if (!window.localStorage.getItem('orca_access_token')) return;
      const nameVal = (document.getElementById('newGroupNameInput') as HTMLInputElement | null)?.value.trim() || '';
      const iconVal = ((document.getElementById('newGroupIconInput') as HTMLInputElement | null)?.value.trim() || 'OR')
        .toUpperCase()
        .slice(0, 2);
      const colorVal =
        (document.getElementById('newGroupColorSelect') as HTMLSelectElement | null)?.value ||
        'from-sky-400 via-blue-500 to-indigo-600';
      const topicVal = (document.getElementById('newGroupTopicInput') as HTMLTextAreaElement | null)?.value.trim() || '';
      if (!nameVal || !topicVal) return;

      ev.preventDefault();
      ev.stopImmediatePropagation();
      try {
        const createdRoom = await OrcaApi.createGroup({
          name: nameVal,
          topic: topicVal,
          iconCode: iconVal,
          avatarGradient: colorVal,
        });
        await OrcaApi.sendMessage({
          roomId: createdRoom.id,
          content: `Chào mừng các thành viên đến với nhóm "${nameVal}" trên ORCA Messenger!`,
        });
        document.getElementById('createGroupModal')?.classList.add('hidden');
        createGrpForm?.reset();
        await hydrateLiveRoomsAndStomp();
        if (app.openGroupChat) app.openGroupChat(createdRoom.id);
        app.showToast(`Đã tạo Group Cộng đồng "${nameVal}" trên PostgreSQL 16!`);
      } catch (err: any) {
        app.showToast(err?.message || 'Không thể tạo Group mới.');
      }
    };
    createGrpForm?.addEventListener('submit', handleLiveCreateGroup, true);

    const createPollForm = document.getElementById('createPollForm') as HTMLFormElement | null;
    const handleLiveCreatePoll = async (ev: Event) => {
      if (!window.localStorage.getItem('orca_access_token')) return;
      const activeGid = app.state.activeThreadType === 'group' ? app.state.activeThreadId : activeLiveRoomId;
      const activeGrp = (app.state.groups || []).find((g: any) => g.id === activeGid);
      if (!activeGrp?.isBackendLive) return;

      const qVal = (document.getElementById('pollQuestionInput') as HTMLInputElement | null)?.value.trim() || '';
      const rawOpts = Array.from(document.querySelectorAll<HTMLInputElement>('.poll-opt-input'))
        .map((el) => el.value.trim())
        .filter(Boolean);
      if (!qVal || rawOpts.length < 2) return;

      const allowMultiple = Boolean((document.getElementById('pollAllowMultiChk') as HTMLInputElement | null)?.checked);
      const autoPin = Boolean((document.getElementById('pollAutoPinChk') as HTMLInputElement | null)?.checked);

      ev.preventDefault();
      ev.stopImmediatePropagation();
      try {
        await OrcaApi.createPoll({
          roomId: activeGrp.id,
          question: qVal,
          allowMultiple,
          autoPin,
          options: rawOpts,
        });
        document.getElementById('createPollModal')?.classList.add('hidden');
        createPollForm?.reset();
        await hydrateLiveRoomsAndStomp();
        if (app.openGroupChat) app.openGroupChat(activeGrp.id);
        app.showToast('Đã tạo Bình chọn thời gian thực trên PostgreSQL 16!');
      } catch (err: any) {
        app.showToast(err?.message || 'Không thể tạo Bình chọn.');
      }
    };
    createPollForm?.addEventListener('submit', handleLiveCreatePoll, true);

    // Authentic 2-Way Manual 1-on-1 DM & Group Chat Send (Zero Fake Bot Auto-Replies!)
    const msgForm = document.getElementById('messengerSendForm') as HTMLFormElement | null;
    const handleLiveMsgSubmit = async (ev: Event) => {
      if (!window.localStorage.getItem('orca_access_token')) return;

      if (app.state.activeThreadType === 'dm') {
        const dmInp = document.getElementById('messengerInputBox') as HTMLInputElement | null;
        const dmText = dmInp?.value.trim() || '';
        const targetUid = contributorUuidByAccountId[app.state.activeThreadId];
        ev.preventDefault();
        ev.stopImmediatePropagation();
        if (!dmText || !targetUid || targetUid === app.state.currentUser?.backendUuid) return;
        try {
          const room = await OrcaApi.openDirectRoom(targetUid);
          await OrcaApi.sendMessage({ roomId: room.id, content: dmText });
          if (dmInp) dmInp.value = '';
          await hydrateLiveRoomsAndStomp();
        } catch {
          app.showToast('Không gửi được tin nhắn. Vui lòng thử lại.');
        }
        return;
      }

      const gid = app.state.activeThreadId;
      const activeGrp = (app.state.groups || []).find((g: any) => g.id === gid);
      if (!activeGrp?.isBackendLive) return;

      const inp = document.getElementById('messengerInputBox') as HTMLInputElement | null;
      const content = inp?.value.trim() || '';
      const pendingPostId = app.state.pendingChatPostId as string | null;
      if (!content && !pendingPostId && !app.state.pendingChatFile) return;

      ev.preventDefault();
      ev.stopImmediatePropagation();

      const rawDomReplyId = app.state.pendingReply?.domId as string | undefined;
      const replyUuid =
        rawDomReplyId && rawDomReplyId.startsWith('grp-msg-') ? rawDomReplyId.slice('grp-msg-'.length) : undefined;
      const validReplyId = replyUuid && UUID_RE.test(replyUuid) ? replyUuid : undefined;

      const sharedPost = pendingPostId ? (app.state.posts || []).find((p: any) => p.id === pendingPostId) : null;
      const attachedMcpResourceId = sharedPost?.backendResourceId || undefined;
      const originPostId =
        sharedPost?.isBackendLive && sharedPost.backendResourceId !== sharedPost.id ? sharedPost.id : undefined;

      const finalText =
        content ||
        (app.state.pendingChatFile
          ? `[Tệp đính kèm an toàn: ${app.state.pendingChatFile.name} (${app.state.pendingChatFile.size})]`
          : `Chia sẻ tài nguyên: ${sharedPost?.titleVi || 'ORCA Resource'}`);

      try {
        await OrcaApi.sendMessage({
          roomId: gid,
          content: finalText,
          replyToId: validReplyId,
          attachedMcpResourceId,
          originPostId,
        });
        if (inp) inp.value = '';
        app.state.pendingReply = null;
        app.state.pendingChatFile = null;
        app.state.pendingChatPostId = null;
        document.getElementById('messengerPendingAttachBar')?.classList.add('hidden');
        document.getElementById('messengerReplyPreviewBar')?.classList.add('hidden');
        await hydrateLiveRoomsAndStomp();
      } catch (err: any) {
        app.showToast(err?.message || 'Không thể gửi tin nhắn.');
      }
    };
    msgForm?.addEventListener('submit', handleLiveMsgSubmit, true);

    return () => {
      stompRef.current?.disconnect();
      loginForm?.removeEventListener('submit', handleLiveLogin, true);
      regForm?.removeEventListener('submit', handleLiveRegister, true);
      logoutBtn?.removeEventListener('click', handleLiveLogout, true);
      editProfileForm?.removeEventListener('submit', handleLiveEditProfileSync);
      quickAvatarInp?.removeEventListener('change', onQuickAvatar, true);
      quickBannerInp?.removeEventListener('change', onQuickBanner, true);
      quickPubBtn?.removeEventListener('click', handleLiveQuickLinkPublish, true);
      composerForm?.removeEventListener('submit', handleLiveComposerSubmit, true);
      articleQaForm?.removeEventListener('submit', handleLiveArticleComment, true);
      scratchpadInp?.removeEventListener('input', handleScratchpadSync);
      copilotForm?.removeEventListener('submit', handleCopilotFormLog);
      quickPromptBtn?.removeEventListener('click', handleQuickPromptLog);
      focusBtn?.removeEventListener('click', handleFocusLog);
      document.body.removeEventListener('change', handleUiPrefChange);
      document.body.removeEventListener('click', handleLiveBodyClick, true);
      document.body.removeEventListener('submit', handleLiveBodySubmit, true);
      qaForm?.removeEventListener('submit', handleLiveQaSubmit, true);
      createGrpForm?.removeEventListener('submit', handleLiveCreateGroup, true);
      createPollForm?.removeEventListener('submit', handleLiveCreatePoll, true);
      msgForm?.removeEventListener('submit', handleLiveMsgSubmit, true);
    };
  }, []);

  return (
    <>
    <div id="orcaStartupStatus" role="status">Đang tải ORCA…</div>
    <div
      ref={containerRef}
      data-orca-ready="false"
      className="min-h-screen flex flex-col"
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: ORCA_APPROVED_BODY_HTML }}
    />
    </>
  );
}
