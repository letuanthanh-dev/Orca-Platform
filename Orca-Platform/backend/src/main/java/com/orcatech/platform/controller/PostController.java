package com.orcatech.platform.controller;

import com.orcatech.platform.dto.PostDtos.*;
import com.orcatech.platform.entity.SavedBookmark;
import com.orcatech.platform.security.OrcaUserPrincipal;
import com.orcatech.platform.service.PostService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/posts")
public class PostController {
    private final PostService postService;

    public PostController(PostService postService) {
        this.postService = postService;
    }

    @GetMapping
    public List<PostResponse> listPosts(@RequestParam(required = false) String q) {
        return postService.listFeed(q);
    }

    @GetMapping("/bookmarks/me")
    public List<SavedBookmark> listMyBookmarks(@AuthenticationPrincipal OrcaUserPrincipal principal) {
        return postService.listUserBookmarks(principal);
    }

    @GetMapping("/{id}")
    public PostResponse getPostDetail(@PathVariable UUID id) {
        return postService.getAndIncrementView(id);
    }

    @PostMapping
    public ResponseEntity<PostResponse> createPost(
            @AuthenticationPrincipal OrcaUserPrincipal principal,
            @Valid @RequestBody CreatePostRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(postService.createPost(principal, request));
    }

    @PatchMapping("/{id}/cover")
    public PostResponse updateCover(
            @AuthenticationPrincipal OrcaUserPrincipal principal,
            @PathVariable UUID id,
            @RequestBody UpdatePostCoverRequest request
    ) {
        return postService.updatePostCover(principal, id, request);
    }

    @PostMapping("/{id}/upvote")
    public PostResponse upvotePost(
            @AuthenticationPrincipal OrcaUserPrincipal principal,
            @PathVariable UUID id
    ) {
        return postService.toggleUpvote(principal, id);
    }

    @PostMapping("/{id}/bookmark")
    public SavedBookmark toggleBookmark(
            @AuthenticationPrincipal OrcaUserPrincipal principal,
            @PathVariable UUID id
    ) {
        return postService.toggleBookmark(principal, id);
    }

    @GetMapping("/{id}/comments")
    public List<PostCommentResponse> listComments(@PathVariable UUID id) {
        return postService.listComments(id);
    }

    @PostMapping("/{id}/comments")
    public ResponseEntity<PostCommentResponse> addComment(
            @AuthenticationPrincipal OrcaUserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody CommentRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(postService.addComment(principal, id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePost(
            @AuthenticationPrincipal OrcaUserPrincipal principal,
            @PathVariable UUID id
    ) {
        postService.deletePost(principal, id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}/reading-progress")
    public SavedBookmark updateReadingProgress(
            @AuthenticationPrincipal OrcaUserPrincipal principal,
            @PathVariable UUID id,
            @RequestBody BookmarkProgressRequest request
    ) {
        return postService.saveReadingProgress(principal, id, request);
    }
}
