package com.sungshin.guide.domain.auth;

import com.sungshin.guide.global.error.BusinessException;
import com.sungshin.guide.global.error.ErrorCode;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * FE가 보낸 Google ID 토큰이 진짜인지 Google에 물어본다.
 * https://oauth2.googleapis.com/tokeninfo?id_token=... 가 토큰 내용을 돌려주면
 * aud(어느 앱용 토큰인지)가 우리 Client ID와 같은지 확인한다.
 * (다른 사이트용으로 발급된 토큰을 우리 서비스에 쓰는 것을 막기 위함)
 */
@Component
public class GoogleTokenVerifier {

    public record GoogleUser(String sub, String email, String name) {}

    private final RestClient restClient = RestClient.create("https://oauth2.googleapis.com");
    private final String clientId;

    public GoogleTokenVerifier(@Value("${app.google.client-id:}") String clientId) {
        this.clientId = clientId;
    }

    public GoogleUser verify(String idToken) {
        if (clientId == null || clientId.isBlank()) throw new BusinessException(ErrorCode.GOOGLE_LOGIN_NOT_CONFIGURED);

        Map<?, ?> info;
        try {
            info = restClient.get()
                    .uri(uriBuilder -> uriBuilder.path("/tokeninfo").queryParam("id_token", idToken).build())
                    .retrieve()
                    .body(Map.class);
        } catch (RestClientException e) { // Google이 400을 주면 = 잘못된/만료된 토큰
            throw new BusinessException(ErrorCode.INVALID_GOOGLE_TOKEN);
        }
        if (info == null || !clientId.equals(info.get("aud")) || info.get("sub") == null
                || !"true".equals(String.valueOf(info.get("email_verified")))) {
            throw new BusinessException(ErrorCode.INVALID_GOOGLE_TOKEN);
        }
        String email = String.valueOf(info.get("email"));
        String name = info.get("name") != null ? String.valueOf(info.get("name")) : email.split("@")[0];
        return new GoogleUser(String.valueOf(info.get("sub")), email, name);
    }
}
