package com.sungshin.guide.domain.question;

import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface QuestionRepository extends JpaRepository<Question, Long> {

    /**
     * 질문 목록·검색.
     *  - category가 null이면 전체
     *  - answered=true면 채택된 질문만
     *  - hasAnswer=true면 답변이 1개 이상 달린 질문만 (채택 여부와 상관없이)
     *  - keyword가 있으면 원문 제목/본문 + 번역본 제목/본문에서 찾는다
     *    (영어로 검색해도 한국어 질문의 영어 번역에 걸리도록)
     * 목록은 Pageable로 페이지를 나누고, 전체 개수는 countQuery로 따로 센다.
     */
    @Query(value = """
            select q from Question q join fetch q.user
            where (:category is null or q.category = :category)
              and (:answered = false or q.acceptedAnswerId is not null)
              and (:hasAnswer = false or exists (select 1 from Answer a where a.question = q))
              and (:keyword is null
                   or q.title like concat('%', :keyword, '%')
                   or q.body like concat('%', :keyword, '%')
                   or exists (select 1 from Translation t
                              where t.targetType = 'QUESTION' and t.targetId = q.id
                                and (t.title like concat('%', :keyword, '%') or t.body like concat('%', :keyword, '%'))))
            order by q.createdAt desc, q.id desc
            """,
            countQuery = """
            select count(q) from Question q
            where (:category is null or q.category = :category)
              and (:answered = false or q.acceptedAnswerId is not null)
              and (:hasAnswer = false or exists (select 1 from Answer a where a.question = q))
              and (:keyword is null
                   or q.title like concat('%', :keyword, '%')
                   or q.body like concat('%', :keyword, '%')
                   or exists (select 1 from Translation t
                              where t.targetType = 'QUESTION' and t.targetId = q.id
                                and (t.title like concat('%', :keyword, '%') or t.body like concat('%', :keyword, '%'))))
            """)
    Page<Question> search(@Param("category") String category, @Param("answered") boolean answered,
                          @Param("hasAnswer") boolean hasAnswer, @Param("keyword") String keyword, Pageable pageable);

    /** 답변이 하나도 없는 질문 (최신순) */
    @Query("""
            select q from Question q join fetch q.user
            where not exists (select 1 from Answer a where a.question = q)
            order by q.createdAt desc, q.id desc
            """)
    List<Question> findUnanswered(Pageable pageable);

    /** 인기 질문: 조회수 많은 순, 같으면 최신순 */
    @Query("""
            select q from Question q join fetch q.user
            where (:category is null or q.category = :category)
            order by q.viewCount desc, q.createdAt desc, q.id desc
            """)
    List<Question> findPopular(@Param("category") String category, Pageable pageable);

    @Query("select q from Question q join fetch q.user where q.id = :questionId")
    java.util.Optional<Question> findWithUserById(@Param("questionId") Long questionId);

    /** 내 질문 목록. hasAnswer=true면 답변이 1개 이상 달린 질문만 ("답변 완료만 보기") */
    @Query(value = """
            select q from Question q join fetch q.user
            where q.user.id = :userId
              and (:hasAnswer = false or exists (select 1 from Answer a where a.question = q))
            order by q.createdAt desc, q.id desc
            """,
            countQuery = """
            select count(q) from Question q
            where q.user.id = :userId
              and (:hasAnswer = false or exists (select 1 from Answer a where a.question = q))
            """)
    Page<Question> findMyQuestions(@Param("userId") Long userId, @Param("hasAnswer") boolean hasAnswer, Pageable pageable);

    /** 조회수 +1. "읽고 → 더하고 → 쓰기"가 아니라 DB가 한 번에 더해서 동시 요청에도 숫자가 안 빠진다 */
    @Modifying(clearAutomatically = true)
    @Query("update Question q set q.viewCount = q.viewCount + 1 where q.id = :questionId")
    int increaseViewCount(@Param("questionId") Long questionId);

    /**
     * 오늘 이 사용자가 처음 본 거면 1, 이미 봤으면 0.
     * INSERT IGNORE: UNIQUE(question_id, user_id, view_date)에 걸리면 에러 대신 무시한다.
     */
    @Modifying
    @Query(value = "insert ignore into question_view (question_id, user_id, view_date) values (:questionId, :userId, :viewDate)",
            nativeQuery = true)
    int insertViewIfAbsent(@Param("questionId") Long questionId, @Param("userId") Long userId,
                           @Param("viewDate") java.time.LocalDate viewDate);

    /** 채택: 아직 채택된 답변이 없을 때만 성공(1). 이미 있으면 0 → 409 ALREADY_ACCEPTED */
    @Modifying(clearAutomatically = true)
    @Query("update Question q set q.acceptedAnswerId = :answerId where q.id = :questionId and q.acceptedAnswerId is null")
    int accept(@Param("questionId") Long questionId, @Param("answerId") Long answerId);

    // ---- 번역 재시도용 ----
    @Query("select q from Question q where q.translationStatus = 'failed' and q.translationRetryCount < :maxRetry")
    List<Question> findRetryTargets(@Param("maxRetry") int maxRetry, Pageable pageable);

    @Modifying(clearAutomatically = true)
    @Query("update Question q set q.translationStatus = :status, q.translationRetryCount = :retryCount, q.sourceLanguage = :sourceLanguage where q.id = :id")
    int updateTranslationStatus(@Param("id") Long id, @Param("status") String status, @Param("retryCount") int retryCount,
                                @Param("sourceLanguage") String sourceLanguage);

    /** 질문이 삭제될 때 조회 기록(question_view)도 지운다 */
    @Modifying
    @Query(value = "delete from question_view where question_id = :questionId", nativeQuery = true)
    int deleteViews(@Param("questionId") Long questionId);
}
