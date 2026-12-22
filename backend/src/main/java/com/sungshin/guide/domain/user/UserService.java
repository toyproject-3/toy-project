package com.sungshin.guide.domain.user;

import com.sungshin.guide.domain.user.dto.UserResponse;
import com.sungshin.guide.global.common.Codes;
import com.sungshin.guide.global.error.BusinessException;
import com.sungshin.guide.global.error.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public UserResponse getMe(Long userId) {
        return UserResponse.from(getUser(userId));
    }

    /** 역할은 처음 한 번만. WHERE role IS NULL 조건부 UPDATE라 동시에 두 번 와도 하나만 성공 */
    @Transactional
    public UserResponse completeOnboarding(Long userId, String role, String language) {
        getUser(userId);
        int updated = userRepository.completeOnboarding(userId, role, language, com.sungshin.guide.global.common.TimeUtil.now());
        if (updated == 0) throw new BusinessException(ErrorCode.ROLE_ALREADY_SET);
        return UserResponse.from(getUser(userId));
    }

    @Transactional
    public UserResponse changeLanguage(Long userId, String language) {
        User user = getUser(userId);
        user.changeLanguage(language); // 값만 바꾸면 커밋 때 UPDATE (변경 감지)
        return UserResponse.from(user);
    }

    // ---- 다른 서비스에서 쓰는 공통 메서드 ----

    @Transactional(readOnly = true)
    public com.sungshin.guide.domain.user.dto.NotificationSettingsResponse getNotificationSettings(Long userId) {
        return com.sungshin.guide.domain.user.dto.NotificationSettingsResponse.from(getUser(userId));
    }

    @Transactional
    public com.sungshin.guide.domain.user.dto.NotificationSettingsResponse changeNotificationSettings(
            Long userId, Boolean answer, Boolean commentLike, Boolean dday) {
        User user = getUser(userId);
        user.changeNotificationSettings(answer, commentLike, dday); // 변경 감지 → 커밋 때 UPDATE
        return com.sungshin.guide.domain.user.dto.NotificationSettingsResponse.from(user);
    }

    public User getUser(Long userId) {
        return userRepository.findById(userId).orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));
    }

    /** 역할 확인. 온보딩 전이면 403 ONBOARDING_REQUIRED, 역할이 다르면 403 ROLE_NOT_ALLOWED */
    public User getUserWithRole(Long userId, String requiredRole, String deniedMessage) {
        User user = getUser(userId);
        if (!user.isOnboarded()) throw new BusinessException(ErrorCode.ONBOARDING_REQUIRED);
        if (requiredRole != null && !requiredRole.equals(user.getRole())) {
            throw new BusinessException(ErrorCode.ROLE_NOT_ALLOWED, deniedMessage);
        }
        return user;
    }

    /** 보는 사람 언어: ?lang= 값 → 없으면 사용자 언어 설정 → 그것도 없으면 ko */
    public String resolveLanguage(User user, String lang) {
        if (lang != null && !lang.isBlank()) {
            if (!Codes.LANGUAGES.contains(lang)) throw new BusinessException(ErrorCode.INVALID_INPUT, "지원하지 않는 언어입니다.");
            return lang;
        }
        return user.getLanguage() != null ? user.getLanguage() : "ko";
    }
}
