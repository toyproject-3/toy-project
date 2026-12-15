package com.sungshin.guide.global.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import com.sungshin.guide.global.auth.LoginUser;
import org.springdoc.core.utils.SpringDocUtils;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Swagger(http://localhost:8080/swagger-ui/index.html) 설정.
 * 오른쪽 위 Authorize 버튼에 토큰을 넣으면 모든 요청에 "Authorization: Bearer 토큰"이 붙는다.
 */
@Configuration
public class SwaggerConfig {

    static {
        // @LoginUser Long userId는 토큰에서 꺼내는 값이라 요청 파라미터가 아니다 → Swagger 화면에서 숨김
        SpringDocUtils.getConfig().addAnnotationsToIgnore(LoginUser.class);
    }

    @Bean
    public OpenAPI openAPI() {
        String scheme = "bearerAuth";
        return new OpenAPI()
                .info(new Info().title("수룡이랑 (Suryong-irang) API").version("v1")
                        .description("1) 개발용 로그인으로 accessToken 받기 → 2) Authorize에 토큰 붙여넣기 → 3) API 호출"))
                .components(new Components().addSecuritySchemes(scheme,
                        new SecurityScheme().type(SecurityScheme.Type.HTTP).scheme("bearer").bearerFormat("JWT")))
                .addSecurityItem(new SecurityRequirement().addList(scheme));
    }
}
