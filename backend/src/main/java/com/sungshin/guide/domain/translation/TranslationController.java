package com.sungshin.guide.domain.translation;

import com.sungshin.guide.domain.translation.dto.PreviewRequest;
import com.sungshin.guide.domain.translation.dto.PreviewResponse;
import com.sungshin.guide.global.auth.LoginUser;
import com.sungshin.guide.global.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "7. 번역")
@RestController
@RequestMapping("/api/translations")
@RequiredArgsConstructor
public class TranslationController {

    private final TranslationPreviewService translationPreviewService;

    @Operation(summary = "24. 번역 미리보기", description = "질문 작성 화면. 저장하지 않고 10분 보관 → 같은 내용으로 등록하면 재사용. 1인당 분당 5회")
    @PostMapping("/preview")
    public ApiResponse<PreviewResponse> preview(@LoginUser Long userId, @Valid @RequestBody PreviewRequest request) {
        return ApiResponse.ok("번역 성공", translationPreviewService.preview(userId, request));
    }
}
