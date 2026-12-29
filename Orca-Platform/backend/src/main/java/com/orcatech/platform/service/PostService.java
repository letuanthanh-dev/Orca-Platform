package com.orcatech.platform.service;

import com.orcatech.platform.dto.PostDtos.*;
import com.orcatech.platform.entity.*;
import com.orcatech.platform.exception.ForbiddenOperationException;
import com.orcatech.platform.exception.ResourceNotFoundException;
import com.orcatech.platform.repository.*;
import com.orcatech.platform.security.OrcaUserPrincipal;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class PostService {
    private static final Pattern HEADING_PATTERN = Pattern.compile("^##\\s+(.+)$", Pattern.MULTILINE);
    private static final Pattern URL_PATTERN = Pattern.compile("https?://[^\\s\"'<>]+", Pattern.CASE_INSENSITIVE);

    private final PostRepository postRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final PostCommentRepository commentRepository;
    private final SavedBookmarkRepository bookmarkRepository;
    private final MediaAssetRepository mediaAssetRepository;
    private final PostReactionRepository reactionRepository;

    @Autowired
    public PostService(
            PostRepository postRepository,
            CategoryRepository categoryRepository,
            UserRepository userRepository,
            PostCommentRepository commentRepository,
            SavedBookmarkRepository bookmarkRepository,
            MediaAssetRepository mediaAssetRepository,
            PostReactionRepository reactionRepository
    ) {
        this.postRepository = postRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.commentRepository = commentRepository;
        this.bookmarkRepository = bookmarkRepository;
        this.mediaAssetRepository = mediaAssetRepository;
        this.reactionRepository = reactionRepository;
    }

    public PostService(
            PostRepository postRepository,
            CategoryRepository categoryRepository,
            UserRepository userRepository,
            PostCommentRepository commentRepository,
            SavedBookmarkRepository bookmarkRepository,
            MediaAssetRepository mediaAssetRepository
    ) {
        this(postRepository, categoryRepository, userRepository, commentRepository, bookmarkRepository, mediaAssetRepository, null);
    }

    public PostService(
            PostRepository postRepository,
            CategoryRepository categoryRepository,
            UserRepository userRepository,
            PostCommentRepository commentRepository,
            SavedBookmarkRepository bookmarkRepository
    ) {
        this(postRepository, categoryRepository, userRepository, commentRepository, bookmarkRepository, null, null);
    }

    @Transactional(readOnly = true)
    public List<PostResponse> listFeed(String query) {
        List<Post> posts = (query == null || query.isBlank())
                ? postRepository.findAllPublishedOrdered()
                : postRepository.searchFullText(query.trim());
        return posts.stream().map(this::toDto).toList();
    }

    @Transactional
    public PostResponse getAndIncrementView(UUID id) {
        Post post = postRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bài viết: " + id));
        post.setViewCount(post.getViewCount() + 1);
        return toDto(postRepository.save(post));
    }

    @Transactional
    public PostResponse createPost(OrcaUserPrincipal actor, CreatePostRequest req) {
        User author = userRepository.findById(actor.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng."));
        Category cat = categoryRepository.findById(req.categoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Danh mục không hợp lệ."));

        boolean isFoundation = actor.isAdmin() && "FOUNDATION_GUIDE".equalsIgnoreCase(req.postType());

        Post post = new Post();
        post.setAuthor(author);
        post.setCategory(cat);
        post.setPostType(req.postType());
        post.setAudienceTier(req.audienceTier());
        post.setAdminFoundation(isFoundation);
        post.setTitle(req.title().trim());
        post.setTitleEn(req.titleEn() != null && !req.titleEn().isBlank() ? req.titleEn().trim() : req.title().trim());
        post.setSummary(req.summary().trim());
        post.setSummaryEn(req.summaryEn() != null && !req.summaryEn().isBlank() ? req.summaryEn().trim() : req.summary().trim());
        post.setContentMarkdown(req.contentMarkdown());
        post.setContentMarkdownEn(req.contentMarkdownEn() != null && !req.contentMarkdownEn().isBlank() ? req.contentMarkdownEn() : req.contentMarkdown());
        applyCoverMedia(post, req.coverMediaId(), req.coverImageUrl());
        post.setCoverCaptionVi(req.coverCaptionVi() != null && !req.coverCaptionVi().isBlank() ? req.coverCaptionVi().trim() : req.title().trim());
        post.setCoverCaptionEn(req.coverCaptionEn() != null && !req.coverCaptionEn().isBlank()
                ? req.coverCaptionEn().trim()
                : (post.getTitleEn() != null ? post.getTitleEn() : req.title().trim()));

        String resolvedSharedUrl = (req.sharedUrl() != null && !req.sharedUrl().isBlank())
                ? req.sharedUrl().trim()
                : extractFirstUrl(req.contentMarkdown() + " " + req.summary());
        post.setSharedUrl(DisplayInput.link(resolvedSharedUrl, false));

        if (req.topicTags() != null && !req.topicTags().isEmpty()) {
            post.setTopicTags(req.topicTags().stream()
                    .filter(t -> t != null && !t.isBlank())
                    .map(String::trim)
                    .toArray(String[]::new));
        } else {
            post.setTopicTags(new String[0]);
        }

        if (actor.isAdminOrModerator() && req.modBadge() != null && !req.modBadge().isBlank()) {
            post.setModBadge(req.modBadge().trim());
        } else {
            post.setModBadge(isFoundation ? "ORCA Foundation Verified" : "Bài viết cộng đồng");
        }

        post.setSlug(slugify(req.title()) + "-" + UUID.randomUUID().toString().substring(0, 6));
        post.setTocJson(extractTocJson(req.contentMarkdown()));
        int words = Math.max(1, req.contentMarkdown().split("\\s+").length);
        post.setReadingTimeMinutes((short) Math.max(2, Math.round(words / 180.0f)));

        return toDto(postRepository.save(post));
    }

    @Transactional
    public PostResponse updatePostCover(OrcaUserPrincipal actor, UUID postId, UpdatePostCoverRequest req) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Bài viết không tồn tại."));
        boolean isOwner = post.getAuthor().getId().equals(actor.getId());
        if (!isOwner && !actor.isAdminOrModerator()) {
            throw new ForbiddenOperationException("Bạn không có quyền cập nhật ảnh bìa của bài viết này.");
        }
        applyCoverMedia(post, req.coverMediaId(), req.coverImageUrl());
        return toDto(postRepository.save(post));
    }

    private void applyCoverMedia(Post post, UUID coverMediaId, String coverImageUrl) {
        if (coverMediaId != null) {
            if (mediaAssetRepository != null && !mediaAssetRepository.existsById(coverMediaId)) {
                throw new ResourceNotFoundException("Không tìm thấy tệp hình ảnh trong cơ sở dữ liệu: " + coverMediaId);
            }
            post.setCoverMediaId(coverMediaId);
            post.setCoverImageUrl("/api/v1/media/" + coverMediaId);
        } else if (coverImageUrl != null && !coverImageUrl.isBlank()) {
            post.setCoverImageUrl(DisplayInput.link(coverImageUrl, true));
            post.setCoverMediaId(null);
        }
    }

    @Transactional
    public PostResponse toggleUpvote(OrcaUserPrincipal actor, UUID postId) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Bài viết không tồn tại."));
        if (reactionRepository != null) {
            PostReaction.PostReactionId rid = new PostReaction.PostReactionId(postId, actor.getId());
            int baseCount = Math.max(1, post.getReactionCount());
            if (reactionRepository.existsById(rid)) {
                reactionRepository.deleteById(rid);
                post.setReactionCount(Math.max(0, baseCount - 1));
            } else {
                reactionRepository.save(new PostReaction(postId, actor.getId(), "UPVOTE"));
                post.setReactionCount(baseCount + 1);
            }
        } else {
            post.setReactionCount(post.getReactionCount() + 1);
        }
        return toDto(postRepository.save(post));
    }

    @Transactional(readOnly = true)
    public List<PostCommentResponse> listComments(UUID postId) {
        return commentRepository.findAllByPostIdOrderByCreatedAtAsc(postId).stream()
                .map(this::toCommentDto)
                .toList();
    }

    @Transactional
    public PostCommentResponse addComment(OrcaUserPrincipal actor, UUID postId, CommentRequest req) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Bài viết không tồn tại."));
        User author = userRepository.findById(actor.getId()).orElseThrow();
        PostComment c = new PostComment();
        c.setPost(post);
        c.setAuthor(author);
        c.setContent(req.content().trim());
        PostComment saved = commentRepository.save(c);
        post.setCommentCount(post.getCommentCount() + 1);
        postRepository.save(post);
        return toCommentDto(saved);
    }

    private PostCommentResponse toCommentDto(PostComment c) {
        User u = c.getAuthor();
        return new PostCommentResponse(
                c.getId(),
                c.getPost().getId(),
                u.getId(),
                u.getProfile() != null ? u.getProfile().getFullName() : u.getUsername(),
                u.getProfile() != null ? u.getProfile().getBadgeTitle() : "Member",
                c.getContent(),
                c.getCreatedAt()
        );
    }

    @Transactional
    public void deletePost(OrcaUserPrincipal actor, UUID postId) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Bài viết không tồn tại."));
        boolean isOwner = post.getAuthor().getId().equals(actor.getId());
        if (!isOwner && !actor.isAdminOrModerator()) {
            throw new ForbiddenOperationException("Bạn không có quyền xóa bài viết của người khác.");
        }
        postRepository.delete(post);
    }

    @Transactional(readOnly = true)
    public List<SavedBookmark> listUserBookmarks(OrcaUserPrincipal actor) {
        return bookmarkRepository.findAllByUserId(actor.getId());
    }

    @Transactional
    public SavedBookmark toggleBookmark(OrcaUserPrincipal actor, UUID postId) {
        if (!postRepository.existsById(postId)) {
            throw new ResourceNotFoundException("Bài viết không tồn tại.");
        }
        SavedBookmark bm = bookmarkRepository.findByUserIdAndPostId(actor.getId(), postId)
                .map(existing -> {
                    existing.setBookmarked(!existing.isBookmarked());
                    existing.setUpdatedAt(OffsetDateTime.now());
                    return existing;
                })
                .orElseGet(() -> {
                    SavedBookmark created = new SavedBookmark();
                    created.setUserId(actor.getId());
                    created.setPostId(postId);
                    created.setBookmarked(true);
                    return created;
                });
        return bookmarkRepository.save(bm);
    }

    @Transactional
    public SavedBookmark saveReadingProgress(OrcaUserPrincipal actor, UUID postId, BookmarkProgressRequest req) {
        if (!postRepository.existsById(postId)) {
            throw new ResourceNotFoundException("Bài viết không tồn tại.");
        }
        SavedBookmark bm = bookmarkRepository.findByUserIdAndPostId(actor.getId(), postId)
                .orElseGet(() -> {
                    SavedBookmark created = new SavedBookmark();
                    created.setUserId(actor.getId());
                    created.setPostId(postId);
                    created.setBookmarked(false);
                    return created;
                });
        short clamped = (short) Math.max(0, Math.min(100, req.readingProgressPct()));
        bm.setReadingProgressPct(clamped);
        if (req.personalNote() != null) {
            bm.setPersonalNote(req.personalNote());
        }
        bm.setUpdatedAt(OffsetDateTime.now());
        return bookmarkRepository.save(bm);
    }

    public String extractTocJson(String markdown) {
        Matcher matcher = HEADING_PATTERN.matcher(markdown == null ? "" : markdown);
        List<String> items = new ArrayList<>();
        int idx = 1;
        while (matcher.find()) {
            String rawTitle = matcher.group(1).trim().replace("\"", "\\\"");
            String num = String.format("%02d", idx);
            items.add(String.format("{\"id\":\"sec-%s\",\"num\":\"%s\",\"title\":\"%s\"}", num, num, rawTitle));
            idx++;
        }
        return "[" + String.join(",", items) + "]";
    }

    private String slugify(String input) {
        String norm = Normalizer.normalize(input, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .replace('đ', 'd').replace('Đ', 'd')
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-|-$)", "");
        return norm.length() > 80 ? norm.substring(0, 80) : norm;
    }

    private String extractFirstUrl(String text) {
        if (text == null || text.isBlank()) return null;
        Matcher m = URL_PATTERN.matcher(text);
        if (m.find()) {
            return m.group(0).replaceAll("[),.;!?]+$", "");
        }
        return null;
    }

    private PostResponse toDto(Post p) {
        User u = p.getAuthor();
        List<String> tags = p.getTopicTags() != null ? Arrays.asList(p.getTopicTags()) : List.of();
        return new PostResponse(
                p.getId(),
                u.getId(),
                u.getUsername(),
                u.getProfile() != null ? u.getProfile().getFullName() : u.getUsername(),
                u.getProfile() != null ? u.getProfile().getBadgeTitle() : "Member",
                p.getCategory() != null ? p.getCategory().getSlug() : "tin-tuc-cong-nghe",
                p.getPostType(),
                p.getAudienceTier(),
                p.isAdminFoundation(),
                p.getSlug(),
                p.getTitle(),
                p.getTitleEn() != null ? p.getTitleEn() : p.getTitle(),
                p.getSummary(),
                p.getSummaryEn() != null ? p.getSummaryEn() : p.getSummary(),
                p.getContentMarkdown(),
                p.getContentMarkdownEn() != null ? p.getContentMarkdownEn() : p.getContentMarkdown(),
                p.getCoverMediaId(),
                p.getCoverImageUrl(),
                p.getCoverCaptionVi() != null ? p.getCoverCaptionVi() : p.getTitle(),
                p.getCoverCaptionEn() != null ? p.getCoverCaptionEn() : (p.getTitleEn() != null ? p.getTitleEn() : p.getTitle()),
                p.getSharedUrl(),
                tags,
                p.getModBadge(),
                p.getTocJson(),
                p.getReadingTimeMinutes(),
                p.getViewCount(),
                p.getReactionCount(),
                p.getCommentCount(),
                p.getCreatedAt()
        );
    }
}
