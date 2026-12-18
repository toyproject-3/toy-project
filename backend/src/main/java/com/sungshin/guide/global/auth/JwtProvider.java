package com.sungshin.guide.global.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

/**
 * JWT(로그인 토큰)를 만들고 검사한다. 라이브러리 없이 구조를 직접 보이도록 작성했다.
 *
 * JWT = header.payload.signature (각 부분은 Base64URL)
 *  - header : {"alg":"HS256","typ":"JWT"}
 *  - payload: {"sub":"3","iat":...,"exp":...}   ← sub = 우리 DB의 user_id
 *  - signature: HMAC-SHA256(header.payload, 서버만 아는 비밀키)
 * 서명이 맞으면 "우리 서버가 발급한 토큰이고 내용이 바뀌지 않았다"는 뜻이다.
 */
@Component
public class JwtProvider {

    private static final Base64.Encoder ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder DECODER = Base64.getUrlDecoder();
    private static final String HEADER = ENCODER.encodeToString(
            "{\"alg\":\"HS256\",\"typ\":\"JWT\"}".getBytes(StandardCharsets.UTF_8));

    private final byte[] secret;
    private final long expirySeconds;
    private final JsonMapper jsonMapper;

    public JwtProvider(@Value("${app.jwt.secret}") String secret,
                       @Value("${app.jwt.expiry-days:7}") long expiryDays,
                       JsonMapper jsonMapper) {
        if (secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("app.jwt.secret은 32바이트 이상이어야 합니다.");
        }
        this.secret = secret.getBytes(StandardCharsets.UTF_8);
        this.expirySeconds = expiryDays * 24 * 60 * 60;
        this.jsonMapper = jsonMapper;
    }

    public long getExpirySeconds() { return expirySeconds; }

    public String createToken(Long userId) {
        long now = Instant.now().getEpochSecond();
        Map<String, Object> claims = Map.of("sub", String.valueOf(userId), "iat", now, "exp", now + expirySeconds);
        String payload = ENCODER.encodeToString(jsonMapper.writeValueAsBytes(claims));
        String unsigned = HEADER + "." + payload;
        return unsigned + "." + sign(unsigned);
    }

    /** 토큰이 올바르면 userId, 아니면 null (서명 불일치·만료·형식 오류 모두 null) */
    public Long parseUserId(String token) {
        try {
            String[] parts = token.split("\\.");
            if (parts.length != 3 || !HEADER.equals(parts[0])) return null;

            // 서명 비교는 MessageDigest.isEqual로 (비교 시간으로 정보가 새지 않게)
            byte[] expected = sign(parts[0] + "." + parts[1]).getBytes(StandardCharsets.US_ASCII);
            byte[] actual = parts[2].getBytes(StandardCharsets.US_ASCII);
            if (!MessageDigest.isEqual(expected, actual)) return null;

            Map<?, ?> claims = jsonMapper.readValue(DECODER.decode(parts[1]), Map.class);
            long exp = ((Number) claims.get("exp")).longValue();
            if (Instant.now().getEpochSecond() >= exp) return null;
            return Long.valueOf((String) claims.get("sub"));
        } catch (RuntimeException e) {
            return null;
        }
    }

    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret, "HmacSHA256"));
            return ENCODER.encodeToString(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException("JWT 서명 실패", e);
        }
    }
}
