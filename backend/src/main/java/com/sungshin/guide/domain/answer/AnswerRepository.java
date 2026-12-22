package com.sungshin.guide.domain.answer;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AnswerRepository extends JpaRepository<Answer, Long> {

    @Query("select a from Answer a join fetch a.user where a.question.id = :questionId order by a.createdAt asc, a.id asc")
    List<Answer> findByQuestionIdWithUser(@Param("questionId") Long questionId);

    /** 질문 여러 개의 답변 수를 한 번에 센다 (목록에서 질문마다 COUNT 쿼리를 날리지 않도록) */
    @Query("select a.question.id, count(a) from Answer a where a.question.id in :questionIds group by a.question.id")
    List<Object[]> countByQuestionIds(@Param("questionIds") Collection<Long> questionIds);

    /**
     * 질문 여러 개의 "가장 최근 답변 id"를 한 번에 구한다 → [[questionId, answerId], ...]
     * id는 저장 순서대로 커지므로 max(id) = 가장 최근 답변
     */
    @Query("select a.question.id, max(a.id) from Answer a where a.question.id in :questionIds group by a.question.id")
    List<Object[]> findLatestAnswerIds(@Param("questionIds") Collection<Long> questionIds);

    /** 내 답변 목록 (질문도 함께 가져옴) */
    @Query(value = "select a from Answer a join fetch a.question q join fetch q.user where a.user.id = :userId order by a.createdAt desc, a.id desc",
            countQuery = "select count(a) from Answer a where a.user.id = :userId")
    Page<Answer> findMyAnswers(@Param("userId") Long userId, Pageable pageable);

    // ---- 번역 재시도용: 실패했거나, pending인데 2분 넘게 처리 안 된 것 ----
    @Query("""
            select a from Answer a
            where (a.translationStatus = 'failed' and a.translationRetryCount < :maxRetry)
               or (a.translationStatus = 'pending' and a.createdAt < :stalePendingBefore)
            """)
    List<Answer> findRetryTargets(@Param("maxRetry") int maxRetry,
                                  @Param("stalePendingBefore") LocalDateTime stalePendingBefore, Pageable pageable);

    @Modifying(clearAutomatically = true)
    @Query("update Answer a set a.translationStatus = :status, a.translationRetryCount = :retryCount, a.sourceLanguage = :sourceLanguage where a.id = :id")
    int updateTranslationStatus(@Param("id") Long id, @Param("status") String status, @Param("retryCount") int retryCount,
                                @Param("sourceLanguage") String sourceLanguage);

    boolean existsByQuestionId(Long questionId);
}
