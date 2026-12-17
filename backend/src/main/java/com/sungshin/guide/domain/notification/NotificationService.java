package com.sungshin.guide.domain.notification;

import com.sungshin.guide.domain.notification.dto.NotificationResponse;
import com.sungshin.guide.domain.notification.dto.ReadResponse;
import com.sungshin.guide.domain.notification.dto.UnreadCountResponse;
import com.sungshin.guide.domain.question.Question;
import com.sungshin.guide.domain.translation.ContentLocalizer;
import com.sungshin.guide.domain.translation.Translation;
import com.sungshin.guide.domain.user.UserService;
import com.sungshin.guide.global.common.PageResponse;
import com.sungshin.guide.global.common.TimeUtil;
import com.sungshin.guide.global.error.BusinessException;
import com.sungshin.guide.global.error.ErrorCode;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserService userService;
    private final ContentLocalizer contentLocalizer;

    @Transactional(readOnly = true)
    public PageResponse<NotificationResponse> list(Long userId, int page, int size) {
        String language = userService.resolveLanguage(userService.getUser(userId), null);
        Page<Notification> result = notificationRepository.findByRecipient(userId,
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50)));
        return PageResponse.of(result, list -> toResponses(list, language));
    }

    /** 종 아이콘 숫자 + 배너용 최신 알림. FE가 30초마다 부른다 */
    @Transactional(readOnly = true)
    public UnreadCountResponse unreadCount(Long userId) {
        String language = userService.resolveLanguage(userService.getUser(userId), null);
        long count = notificationRepository.countByRecipientIdAndReadFalse(userId);
        NotificationResponse latest = notificationRepository.findFirstByRecipientIdAndReadFalseOrderByCreatedAtDescIdDesc(userId)
                .map(n -> toResponses(List.of(n), language).get(0))
                .orElse(null);
        return new UnreadCountResponse(count, latest);
    }

    @Transactional
    public ReadResponse markRead(Long userId, Long notificationId) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOTIFICATION_NOT_FOUND));
        if (!notification.getRecipient().getId().equals(userId)) throw new BusinessException(ErrorCode.NOT_NOTIFICATION_OWNER);
        notification.markRead(); // 변경 감지 → 커밋 때 UPDATE
        return new ReadResponse(notification.getId(), true);
    }

    /** questionTitle은 받는 사람 언어로 (번역이 없으면 원문 제목) */
    private List<NotificationResponse> toResponses(List<Notification> notifications, String language) {
        if (notifications.isEmpty()) return List.of();
        Map<Long, Translation> translations = contentLocalizer.load(Translation.QUESTION,
                notifications.stream().filter(n -> n.getQuestion() != null).map(n -> n.getQuestion().getId()).distinct().toList(), language);
        return notifications.stream().map(n -> {
            Question q = n.getQuestion(); // D-day 알림은 질문이 없다
            String title = null;
            if (q != null) {
                Translation t = translations.get(q.getId());
                title = !q.getSourceLanguage().equals(language) && t != null && t.getTitle() != null ? t.getTitle() : q.getTitle();
            }
            // 알림을 만든 사람. 예전 답변 알림은 actor가 없어서 답변 작성자로 대신한다
            var actor = n.getActor() != null ? n.getActor() : (n.getAnswer() != null ? n.getAnswer().getUser() : null);
            return new NotificationResponse(n.getId(), n.getType(), q != null ? q.getId() : null,
                    n.getAnswer() != null ? n.getAnswer().getId() : null, title,
                    actor != null ? actor.getName() : null, actor != null ? actor.getRole() : null,
                    n.getDdayName(), n.getDdayDate(), n.getDaysLeft(),
                    n.isRead(), TimeUtil.toOffset(n.getCreatedAt()));
        }).toList();
    }
}
