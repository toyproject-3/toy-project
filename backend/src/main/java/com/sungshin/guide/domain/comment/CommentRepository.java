package com.sungshin.guide.domain.comment;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CommentRepository extends JpaRepository<Comment, Long> {

    @Query("select c from Comment c join fetch c.user where c.answer.id = :answerId order by c.createdAt asc, c.id asc")
    List<Comment> findByAnswerIdWithUser(@Param("answerId") Long answerId);

    @Query("select c.answer.id, count(c) from Comment c where c.answer.id in :answerIds group by c.answer.id")
    List<Object[]> countByAnswerIds(@Param("answerIds") Collection<Long> answerIds);

    @Query("""
            select c from Comment c
            where (c.translationStatus = 'failed' and c.translationRetryCount < :maxRetry)
               or (c.translationStatus = 'pending' and c.createdAt < :stalePendingBefore)
            """)
    List<Comment> findRetryTargets(@Param("maxRetry") int maxRetry,
                                   @Param("stalePendingBefore") LocalDateTime stalePendingBefore, Pageable pageable);

    @Modifying(clearAutomatically = true)
    @Query("update Comment c set c.translationStatus = :status, c.translationRetryCount = :retryCount, c.sourceLanguage = :sourceLanguage where c.id = :id")
    int updateTranslationStatus(@Param("id") Long id, @Param("status") String status, @Param("retryCount") int retryCount,
                                @Param("sourceLanguage") String sourceLanguage);

    @Query("select c.id from Comment c where c.answer.id = :answerId")
    List<Long> findIdsByAnswerId(@Param("answerId") Long answerId);

    @Modifying
    @Query("delete from Comment c where c.answer.id = :answerId")
    int deleteByAnswerId(@Param("answerId") Long answerId);
}
