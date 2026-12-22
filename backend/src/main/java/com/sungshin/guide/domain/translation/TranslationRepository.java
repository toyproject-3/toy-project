package com.sungshin.guide.domain.translation;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TranslationRepository extends JpaRepository<Translation, Long> {

    /** 여러 글의 특정 언어 번역을 한 번에 가져온다 (목록 화면용) */
    List<Translation> findByTargetTypeAndTargetIdInAndLanguage(String targetType, Collection<Long> targetIds, String language);

    /** 재시도 전에 지난 번역(일부만 저장된 것)을 지운다 */
    @Modifying
    @Query("delete from Translation t where t.targetType = :targetType and t.targetId = :targetId")
    int deleteByTarget(@Param("targetType") String targetType, @Param("targetId") Long targetId);

    /** 글 여러 개(예: 답변에 달린 댓글들)의 번역을 한 번에 지운다 */
    @Modifying
    @Query("delete from Translation t where t.targetType = :targetType and t.targetId in :targetIds")
    int deleteByTargets(@Param("targetType") String targetType, @Param("targetIds") java.util.Collection<Long> targetIds);
}
