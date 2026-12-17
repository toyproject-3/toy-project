package com.sungshin.guide.domain.notification;

import java.time.LocalDate;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    @Query(value = """
            select n from Notification n
              left join fetch n.question q
              left join fetch n.answer a
              left join fetch n.actor
            where n.recipient.id = :recipientId
            order by n.createdAt desc, n.id desc
            """,
            countQuery = "select count(n) from Notification n where n.recipient.id = :recipientId")
    Page<Notification> findByRecipient(@Param("recipientId") Long recipientId, Pageable pageable);

    long countByRecipientIdAndReadFalse(Long recipientId);

    Optional<Notification> findFirstByRecipientIdAndReadFalseOrderByCreatedAtDescIdDesc(Long recipientId);

    /** 답변이 삭제될 때 그 답변으로 생긴 알림을 지운다 */
    @Modifying
    @Query("delete from Notification n where n.answer.id = :answerId")
    int deleteByAnswerId(@Param("answerId") Long answerId);

    /** 질문이 삭제될 때 그 질문의 알림을 지운다 */
    @Modifying
    @Query("delete from Notification n where n.question.id = :questionId")
    int deleteByQuestionId(@Param("questionId") Long questionId);

    @Modifying
    @Query("delete from Notification n where n.type = 'QUESTION_LIKE' and n.question.id = :questionId and n.actor.id = :actorId")
    int deleteQuestionLike(@Param("questionId") Long questionId, @Param("actorId") Long actorId);

    /**
     * D-day 알림을 '알림 켠 사용자 전원'에게 쿼리 한 번으로 만든다 (사용자 수만큼 INSERT를 반복하지 않음).
     * INSERT IGNORE + UNIQUE(recipient_id, dday_date, days_left, dday_name) →
     * 스케줄러가 여러 번 돌거나 서버가 재시작돼도 같은 사람에게 같은 알림이 두 번 가지 않는다.
     * @return 새로 만든 알림 수
     */
    @Transactional // 스케줄러에서 바로 부르므로 여기서 트랜잭션 시작
    @Modifying
    @Query(value = """
            insert ignore into notification (recipient_id, type, dday_name, dday_date, days_left, is_read, created_at)
            select u.user_id, 'DDAY', :name, :date, :daysLeft, false, :now
              from users u
             where u.notify_dday = true and u.role is not null
            """, nativeQuery = true)
    int insertDdayForAll(@Param("name") String name, @Param("date") LocalDate date,
                         @Param("daysLeft") int daysLeft, @Param("now") java.time.LocalDateTime now);

    @Modifying
    @Query("delete from Notification n where n.type = 'ANSWER_LIKE' and n.answer.id = :answerId and n.actor.id = :actorId")
    int deleteAnswerLike(@Param("answerId") Long answerId, @Param("actorId") Long actorId);
}
