package com.sungshin.guide.domain.translation;

import com.sungshin.guide.domain.translation.client.TranslationResult;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** AI 번역 결과를 translation 테이블에 저장한다. 호출하는 쪽의 트랜잭션 안에서 실행된다. */
@Component
@RequiredArgsConstructor
public class TranslationStore {

    private final TranslationRepository translationRepository;
    private final ContentLocalizer contentLocalizer;

    public void replaceAll(String targetType, Long targetId, TranslationResult result) {
        // 재시도일 수도 있으니 이전 번역을 지우고 새로 넣는다
        translationRepository.deleteByTarget(targetType, targetId);
        translationRepository.flush(); // DELETE를 먼저 DB에 보내야 UNIQUE에 안 걸린다
        for (Map.Entry<String, TranslationResult.Item> entry : result.translations().entrySet()) {
            String language = entry.getKey();
            TranslationResult.Item item = entry.getValue();
            if (language.equals(result.sourceLang()) || item == null || item.body() == null) continue;
            translationRepository.save(new Translation(targetType, targetId, language,
                    item.title(), item.body(), contentLocalizer.toJson(item.notes())));
        }
    }
}
