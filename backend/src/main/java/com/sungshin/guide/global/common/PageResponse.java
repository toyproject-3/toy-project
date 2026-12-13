package com.sungshin.guide.global.common;

import java.util.List;
import java.util.function.Function;
import org.springframework.data.domain.Page;

/** 목록 API의 페이지 응답: { content, page, size, totalElements, hasNext } */
public record PageResponse<T>(List<T> content, int page, int size, long totalElements, boolean hasNext) {

    public static <E, T> PageResponse<T> of(Page<E> page, Function<List<E>, List<T>> converter) {
        return new PageResponse<>(converter.apply(page.getContent()), page.getNumber(), page.getSize(),
                page.getTotalElements(), page.hasNext());
    }
}
