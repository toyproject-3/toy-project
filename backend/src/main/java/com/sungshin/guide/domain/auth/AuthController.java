package com.sungshin.guide.domain.auth;

import com.sungshin.guide.domain.auth.dto.DevLoginRequest;
import com.sungshin.guide.domain.auth.dto.GoogleLoginRequest;
import com.sungshin.guide.domain.auth.dto.LoginResponse;
import com.sungshin.guide.global.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "1. 로그인")
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @Operation(summary = "01. Google 로그인", description = "Google ID 토큰 → 우리 서비스 accessToken(JWT, 7일)")
    @PostMapping("/google")
    public ApiResponse<LoginResponse> googleLogin(@Valid @RequestBody GoogleLoginRequest request) {
        return ApiResponse.ok("로그인 성공", authService.googleLogin(request.idToken()));
    }

    @Operation(summary = "02. 개발용 로그인", description = "이름·역할·언어만으로 토큰 발급. 같은 이름 = 같은 사용자. 배포 전 끄기(app.dev-login.enabled=false)")
    @PostMapping("/dev-login")
    public ApiResponse<LoginResponse> devLogin(@Valid @RequestBody DevLoginRequest request) {
        return ApiResponse.ok("로그인 성공", authService.devLogin(request));
    }
}
