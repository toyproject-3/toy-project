package com.sungshin.guide.global.auth;

import com.sungshin.guide.global.error.BusinessException;
import com.sungshin.guide.global.error.ErrorCode;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * 컨트롤러가 실행되기 전에 "Authorization: Bearer 토큰"을 검사한다.
 * 통과하면 userId를 request에 넣어두고, @LoginUser가 그 값을 꺼내 쓴다.
 * (어떤 경로에 적용할지는 WebConfig에서 정한다)
 */
@Component
@RequiredArgsConstructor
public class AuthInterceptor implements HandlerInterceptor {

    public static final String USER_ID_ATTRIBUTE = "loginUserId";

    private final JwtProvider jwtProvider;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        // 브라우저가 CORS 확인용으로 먼저 보내는 OPTIONS 요청에는 토큰이 없다 → 그냥 통과
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) return true;

        String header = request.getHeader("Authorization");
        if (header == null || !header.startsWith("Bearer ")) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        Long userId = jwtProvider.parseUserId(header.substring(7).trim());
        if (userId == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "로그인이 만료되었거나 올바르지 않습니다.");
        }
        request.setAttribute(USER_ID_ATTRIBUTE, userId);
        return true;
    }
}
