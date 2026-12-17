package com.sungshin.guide.domain.like;

import com.sungshin.guide.domain.answer.AnswerRepository;
import com.sungshin.guide.domain.like.dto.LikeResponse;
import com.sungshin.guide.domain.question.QuestionRepository;
import com.sungshin.guide.global.error.BusinessException;
import com.sungshin.guide.global.error.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 좋아요/취소. 중복은 두 겹으로 막는다.
 *  ① 먼저 exists로 확인 → 409 ALREADY_LIKED (보통은 여기서 걸림)
 *  ② 두 요청이 동시에 ①을 통과해도 DB UNIQUE(user_id, target_type, target_id)가 하나를 막음
 *     → GlobalExceptionHandler가 409 DUPLICATE_REQUEST로 응답
 */
@Service
@RequiredArgsConstructor
public class LikeService {

    private final LikeRepository likeRepository;
    private final QuestionRepository questionRepository;
    private final AnswerRepository answerRepository;
    private final com.sungshin.guide.domain.user.UserRepository userRepository;
    private final com.sungshin.guide.domain.notification.NotificationWriter notificationWriter;

    @Transactional
    public LikeResponse like(Long userId, String targetType, Long targetId) {
        checkTargetExists(targetType, targetId);
        if (likeRepository.existsByUserIdAndTargetTypeAndTargetId(userId, targetType, targetId)) {
            throw new BusinessException(ErrorCode.ALREADY_LIKED);
        }
        likeRepository.saveAndFlush(new Like(userId, targetType, targetId));

        // 글 작성자에게 알림 (본인 글이거나 알림을 끈 경우는 안 만듦)
        var actor = userRepository.getReferenceById(userId);
        if (Like.QUESTION.equals(targetType)) {
            notificationWriter.questionLiked(questionRepository.findById(targetId).orElseThrow(), actor);
        } else {
            notificationWriter.answerLiked(answerRepository.findById(targetId).orElseThrow(), actor);
        }
        return new LikeResponse(likeRepository.countByTargetTypeAndTargetId(targetType, targetId), true);
    }

    @Transactional
    public LikeResponse unlike(Long userId, String targetType, Long targetId) {
        checkTargetExists(targetType, targetId);
        if (likeRepository.deleteByUserAndTarget(userId, targetType, targetId) == 0) {
            throw new BusinessException(ErrorCode.LIKE_NOT_FOUND);
        }
        if (Like.QUESTION.equals(targetType)) notificationWriter.questionUnliked(targetId, userId);
        else notificationWriter.answerUnliked(targetId, userId);
        return new LikeResponse(likeRepository.countByTargetTypeAndTargetId(targetType, targetId), false);
    }

    private void checkTargetExists(String targetType, Long targetId) {
        if (Like.QUESTION.equals(targetType) && !questionRepository.existsById(targetId)) {
            throw new BusinessException(ErrorCode.QUESTION_NOT_FOUND);
        }
        if (Like.ANSWER.equals(targetType) && !answerRepository.existsById(targetId)) {
            throw new BusinessException(ErrorCode.ANSWER_NOT_FOUND);
        }
    }
}
