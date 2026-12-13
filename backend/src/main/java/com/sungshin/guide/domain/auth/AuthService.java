package com.sungshin.guide.domain.auth;

import com.sungshin.guide.domain.auth.dto.DevLoginRequest;
import com.sungshin.guide.domain.auth.dto.LoginResponse;
import com.sungshin.guide.domain.user.User;
import com.sungshin.guide.domain.user.UserRepository;
import com.sungshin.guide.domain.user.dto.UserResponse;
import com.sungshin.guide.global.auth.JwtProvider;
import com.sungshin.guide.global.error.BusinessException;
import com.sungshin.guide.global.error.ErrorCode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final JwtProvider jwtProvider;
    private final GoogleTokenVerifier googleTokenVerifier;
    private final TransactionTemplate transactionTemplate;

    @Value("${app.dev-login.enabled:false}")
    private boolean devLoginEnabled;

    /**
     * Google 로그인. Google 확인(외부 HTTP)은 트랜잭션 밖에서 먼저 하고,
     * DB 작업(찾기 또는 가입)만 짧은 트랜잭션으로 묶는다.
     */
    public LoginResponse googleLogin(String idToken) {
        GoogleTokenVerifier.GoogleUser googleUser = googleTokenVerifier.verify(idToken);
        return transactionTemplate.execute(status -> {
            User existing = userRepository.findByGoogleSub(googleUser.sub()).orElse(null);
            if (existing != null) {
                existing.updateName(googleUser.name());
                return toResponse(existing, false);
            }
            User created = userRepository.save(new User(googleUser.sub(), googleUser.email(), googleUser.name()));
            return toResponse(created, true);
        });
    }

    /** 개발용 로그인: 이름이 같으면 같은 사용자. 처음이면 가입 + 역할·언어까지 설정 */
    public LoginResponse devLogin(DevLoginRequest request) {
        if (!devLoginEnabled) throw new BusinessException(ErrorCode.DEV_LOGIN_DISABLED);
        String googleSub = "dev:" + request.name();
        return transactionTemplate.execute(status -> {
            User user = userRepository.findByGoogleSub(googleSub).orElse(null);
            boolean isNew = user == null;
            if (isNew) {
                user = userRepository.save(new User(googleSub, "dev-" + shortHash(request.name()) + "@dev.local", request.name()));
            }
            if (user.getRole() == null) {
                userRepository.completeOnboarding(user.getId(), request.role(), request.language(), com.sungshin.guide.global.common.TimeUtil.now());
                user = userRepository.findById(user.getId()).orElseThrow();
            }
            return toResponse(user, isNew);
        });
    }

    private LoginResponse toResponse(User user, boolean isNew) {
        return new LoginResponse(jwtProvider.createToken(user.getId()), isNew, UserResponse.from(user));
    }

    private static String shortHash(String value) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash).substring(0, 16);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
