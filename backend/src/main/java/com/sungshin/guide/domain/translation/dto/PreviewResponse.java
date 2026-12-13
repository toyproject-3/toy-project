package com.sungshin.guide.domain.translation.dto;

/** status: translated | same-language. same-language면 translated는 null */
public record PreviewResponse(String sourceLanguage, String status, ContentText translated) {
}
