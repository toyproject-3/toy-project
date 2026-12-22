package com.sungshin.guide.domain.notification.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

public record ReadResponse(Long id, @JsonProperty("isRead") boolean isRead) {
}
