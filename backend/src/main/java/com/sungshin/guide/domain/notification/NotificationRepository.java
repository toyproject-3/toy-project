package com.sungshin.guide.domain.notification;

import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    @Query(value = """
            select n from Notification n
              join fetch n.question q
              join fetch n.answer a
              join fetch a.user
            where n.recipient.id = :recipientId
            order by n.createdAt desc, n.id desc
            """,
            countQuery = "select count(n) from Notification n where n.recipient.id = :recipientId")
    Page<Notification> findByRecipient(@Param("recipientId") Long recipientId, Pageable pageable);

    long countByRecipientIdAndReadFalse(Long recipientId);

    Optional<Notification> findFirstByRecipientIdAndReadFalseOrderByCreatedAtDescIdDesc(Long recipientId);
}
