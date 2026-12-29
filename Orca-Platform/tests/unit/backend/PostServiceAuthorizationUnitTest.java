package com.orcatech.platform;

import com.orcatech.platform.dto.PostDtos.*;
import com.orcatech.platform.entity.*;
import com.orcatech.platform.exception.ForbiddenOperationException;
import com.orcatech.platform.repository.*;
import com.orcatech.platform.security.OrcaUserPrincipal;
import com.orcatech.platform.service.PostService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PostServiceAuthorizationUnitTest {
    @Mock private PostRepository postRepository;
    @Mock private CategoryRepository categoryRepository;
    @Mock private UserRepository userRepository;
    @Mock private PostCommentRepository commentRepository;
    @Mock private SavedBookmarkRepository bookmarkRepository;

    private PostService postService;

    @BeforeEach
    void setUp() {
        postService = new PostService(postRepository, categoryRepository, userRepository, commentRepository, bookmarkRepository);
    }

    private User makeUser(UUID id, String username, String roleCode) {
        User u = new User();
        u.setId(id);
        u.setUsername(username);
        u.setEmail(username + "@orcatech.vn");
        u.setPasswordHash("hash");
        u.setRoles(Set.of(new Role((short) 1, roleCode, roleCode)));
        return u;
    }

    @Test
    void createPost_adminFoundationFlagTrueOnlyForAdmin() {
        UUID adminId = UUID.randomUUID();
        User admin = makeUser(adminId, "orca_admin", "ROLE_ADMIN");
        Category cat = new Category();
        when(userRepository.findById(adminId)).thenReturn(Optional.of(admin));
        when(categoryRepository.findById(1)).thenReturn(Optional.of(cat));
        when(postRepository.save(any(Post.class))).thenAnswer(i -> i.getArgument(0));

        PostResponse res = postService.createPost(
                new OrcaUserPrincipal(admin),
                new CreatePostRequest(1, "FOUNDATION_GUIDE", "STUDENT", "Bài nền tảng Admin chuẩn", "Tóm tắt", "## Mục 1\nNội dung")
        );
        assertTrue(res.isAdminFoundation());
        assertTrue(res.tocJson().contains("Mục 1"));
    }

    @Test
    void createPost_memberCannotForgeAdminFoundationFlag() {
        UUID memberId = UUID.randomUUID();
        User member = makeUser(memberId, "duc_huy_sv", "ROLE_MEMBER");
        when(userRepository.findById(memberId)).thenReturn(Optional.of(member));
        when(categoryRepository.findById(2)).thenReturn(Optional.of(new Category()));
        when(postRepository.save(any(Post.class))).thenAnswer(i -> i.getArgument(0));

        PostResponse res = postService.createPost(
                new OrcaUserPrincipal(member),
                new CreatePostRequest(2, "FOUNDATION_GUIDE", "STUDENT", "Bài thành viên đóng góp", "Tóm tắt", "## Mục A\nChi tiết")
        );
        assertFalse(res.isAdminFoundation());
    }

    @Test
    void deletePost_blocksMemberFromDeletingAdminOrOtherMemberPost() {
        User admin = makeUser(UUID.randomUUID(), "orca_admin", "ROLE_ADMIN");
        User attacker = makeUser(UUID.randomUUID(), "duc_huy_sv", "ROLE_MEMBER");
        Post adminPost = new Post();
        adminPost.setId(UUID.randomUUID());
        adminPost.setAuthor(admin);

        when(postRepository.findById(adminPost.getId())).thenReturn(Optional.of(adminPost));
        assertThrows(ForbiddenOperationException.class,
                () -> postService.deletePost(new OrcaUserPrincipal(attacker), adminPost.getId()));
    }

    @Test
    void deletePost_allowsOwnerToDeleteOwnPost() {
        UUID ownerId = UUID.randomUUID();
        User owner = makeUser(ownerId, "minh_quan_dev", "ROLE_MEMBER");
        Post post = new Post();
        post.setId(UUID.randomUUID());
        post.setAuthor(owner);

        when(postRepository.findById(post.getId())).thenReturn(Optional.of(post));
        postService.deletePost(new OrcaUserPrincipal(owner), post.getId());
        verify(postRepository, times(1)).delete(post);
    }

    @Test
    void deletePost_allowsAdminToDeleteAnyPost() {
        User owner = makeUser(UUID.randomUUID(), "minh_quan_dev", "ROLE_MEMBER");
        User admin = makeUser(UUID.randomUUID(), "orca_admin", "ROLE_ADMIN");
        Post post = new Post();
        post.setId(UUID.randomUUID());
        post.setAuthor(owner);

        when(postRepository.findById(post.getId())).thenReturn(Optional.of(post));
        postService.deletePost(new OrcaUserPrincipal(admin), post.getId());
        verify(postRepository, times(1)).delete(post);
    }

    @Test
    void saveReadingProgress_clampsPercentageBetween0And100() {
        UUID userId = UUID.randomUUID();
        UUID postId = UUID.randomUUID();
        User member = makeUser(userId, "lan_anh_scholar", "ROLE_MEMBER");
        when(postRepository.existsById(postId)).thenReturn(true);
        when(bookmarkRepository.findByUserIdAndPostId(userId, postId)).thenReturn(Optional.empty());
        when(bookmarkRepository.save(any(SavedBookmark.class))).thenAnswer(i -> i.getArgument(0));

        SavedBookmark bm = postService.saveReadingProgress(
                new OrcaUserPrincipal(member), postId, new BookmarkProgressRequest((short) 145, "Ghi chú KV-Cache")
        );
        assertEquals(100, bm.getReadingProgressPct());
        assertEquals("Ghi chú KV-Cache", bm.getPersonalNote());
    }

    @Test
    void invalidCoverLinkIsRejectedBeforeWriting() {
        User owner = makeUser(UUID.randomUUID(), "member", "ROLE_MEMBER");
        Post post = new Post();
        post.setId(UUID.randomUUID());
        post.setAuthor(owner);
        when(postRepository.findById(post.getId())).thenReturn(Optional.of(post));
        for (String link : new String[]{"file:///unknown", "not a URL", "//example.invalid/a.jpg"}) {
            assertThrows(IllegalArgumentException.class, () -> postService.updatePostCover(
                    new OrcaUserPrincipal(owner), post.getId(), new UpdatePostCoverRequest(null, link)));
        }
        verify(postRepository, never()).save(any(Post.class));
    }

    @Test
    void switchingToHttpsCoverClearsPreviousMediaReference() {
        User owner = makeUser(UUID.randomUUID(), "member", "ROLE_MEMBER");
        Post post = new Post();
        post.setId(UUID.randomUUID());
        post.setAuthor(owner);
        post.setCategory(new Category());
        post.setCoverMediaId(UUID.randomUUID());
        when(postRepository.findById(post.getId())).thenReturn(Optional.of(post));
        when(postRepository.save(any(Post.class))).thenAnswer(i -> i.getArgument(0));
        String url = "https://example.invalid/cover.jpg";
        postService.updatePostCover(new OrcaUserPrincipal(owner), post.getId(), new UpdatePostCoverRequest(null, url));
        assertNull(post.getCoverMediaId());
        assertEquals(url, post.getCoverImageUrl());
    }
}
