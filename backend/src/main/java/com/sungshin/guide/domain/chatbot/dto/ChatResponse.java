package com.sungshin.guide.domain.chatbot.dto;

import java.util.List;

public record ChatResponse(String reply, List<Source> sources) {
    public record Source(String title, String url) {}
}
