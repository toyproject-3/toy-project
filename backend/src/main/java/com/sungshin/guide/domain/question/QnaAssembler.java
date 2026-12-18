package com.sungshin.guide.domain.question;

import com.sungshin.guide.domain.answer.Answer;
import com.sungshin.guide.domain.answer.AnswerRepository;
import com.sungshin.guide.domain.answer.dto.AnswerResponse;
import com.sungshin.guide.domain.comment.Comment;
import com.sungshin.guide.domain.comment.CommentRepository;
import com.sungshin.guide.domain.comment.dto.CommentResponse;
import com.sungshin.guide.domain.like.Like;
import com.sungshin.guide.domain.like.LikeRepository;
import com.sungshin.guide.domain.question.dto.QuestionDetailResponse;
import com.sungshin.guide.domain.question.dto.QuestionSummaryResponse;
import com.sungshin.guide.domain.translation.ContentLocalizer;
import com.sungshin.guide.domain.translation.Translation;
import com.sungshin.guide.domain.translation.dto.ContentText;
import com.sungshin.guide.domain.translation.dto.Localized;
import com.sungshin.guide.domain.user.dto.AuthorResponse;
import com.sungshin.guide.global.common.TimeUtil;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * 엔티티 → 응답 DTO 변환을 한곳에 모았다.
 *
 * 목록 화면에서 질문 20개마다 "좋아요 수 SELECT", "답변 수 SELECT"를 따로 날리면
 * 쿼리가 40번 넘게 나간다(N+1 문제). 그래서 id 목록으로 한 번에 세서 Map으로 꺼내 쓴다.
 * 서비스의 @Transactional 안에서 호출해야 한다 (작성자 등 LAZY 필드를 읽기 때문).
 */
@Component
@RequiredArgsConstructor
public class QnaAssembler {

    private final AnswerRepository answerRepository;
    private final CommentRepository commentRepository;
    private final LikeRepository likeRepository;
    private final ContentLocalizer contentLocalizer;

    // ---------------- 질문 ----------------

    public List<QuestionSummaryResponse> toSummaries(List<Question> questions, String viewerLanguage) {
        if (questions.isEmpty()) return List.of();
        List<Long> ids = questions.stream().map(Question::getId).toList();
        Map<Long, Translation> translations = contentLocalizer.load(Translation.QUESTION, ids, viewerLanguage);
        Map<Long, Long> likeCounts = toCountMap(likeRepository.countByTargets(Like.QUESTION, ids));
        Map<Long, Long> answerCounts = toCountMap(answerRepository.countByQuestionIds(ids));
        Map<Long, QuestionSummaryResponse.AnswerPreview> previews = loadAnswerPreviews(questions, viewerLanguage);

        return questions.stream().map(q -> {
            Localized text = contentLocalizer.localize(q.getSourceLanguage(), q.getTranslationStatus(),
                    q.getTitle(), q.getBody(), translations.get(q.getId()), viewerLanguage, true, false);
            return new QuestionSummaryResponse(q.getId(), q.getCategory(), AuthorResponse.from(q.getUser()),
                    text.sourceLanguage(), text.original(), text.translated(), text.translationStatus(),
                    likeCounts.getOrDefault(q.getId(), 0L), q.getViewCount(),
                    answerCounts.getOrDefault(q.getId(), 0L), q.getAcceptedAnswerId(),
                    previews.get(q.getId()), TimeUtil.toOffset(q.getCreatedAt()));
        }).toList();
    }

    private static final int PREVIEW_LENGTH = 100;

    /**
     * 질문마다 미리보기할 답변 하나를 고른다: 채택된 답변이 있으면 그것, 없으면 가장 최근 답변.
     * 질문이 20개여도 쿼리는 3번(최신 답변 id / 답변 본문 / 번역)만 나간다.
     */
    private Map<Long, QuestionSummaryResponse.AnswerPreview> loadAnswerPreviews(List<Question> questions, String viewerLanguage) {
        // 질문 id → 보여줄 답변 id
        Map<Long, Long> pick = new HashMap<>();
        for (Object[] row : answerRepository.findLatestAnswerIds(questions.stream().map(Question::getId).toList())) {
            pick.put((Long) row[0], (Long) row[1]);
        }
        for (Question q : questions) {
            if (q.getAcceptedAnswerId() != null) pick.put(q.getId(), q.getAcceptedAnswerId()); // 채택 답변이 우선
        }
        if (pick.isEmpty()) return Map.of();

        Map<Long, Answer> answers = new HashMap<>();
        for (Answer a : answerRepository.findAllById(pick.values())) answers.put(a.getId(), a);
        Map<Long, Translation> translations = contentLocalizer.load(Translation.ANSWER, List.copyOf(answers.keySet()), viewerLanguage);

        Map<Long, QuestionSummaryResponse.AnswerPreview> result = new HashMap<>();
        for (Question q : questions) {
            Answer a = answers.get(pick.get(q.getId()));
            if (a == null) continue; // 답변 없음 → null
            Localized text = contentLocalizer.localize(a.getSourceLanguage(), a.getTranslationStatus(),
                    null, a.getBody(), translations.get(a.getId()), viewerLanguage, false, true);
            result.put(q.getId(), new QuestionSummaryResponse.AnswerPreview(a.getId(),
                    a.getId().equals(q.getAcceptedAnswerId()), text.sourceLanguage(),
                    shorten(text.original()), shorten(text.translated()), text.translationStatus()));
        }
        return result;
    }

    /** 본문만 남기고 100자로 자른다 (번역 노트는 목록에 필요 없어서 뺀다) */
    private static ContentText shorten(ContentText text) {
        if (text == null || text.body() == null) return text;
        String body = text.body().strip();
        if (body.length() > PREVIEW_LENGTH) body = body.substring(0, PREVIEW_LENGTH).strip() + "…";
        return new ContentText(null, body, null);
    }

    public QuestionDetailResponse toDetail(Question q, Long viewerId, String viewerLanguage, long answerCount) {
        Translation translation = contentLocalizer.load(Translation.QUESTION, List.of(q.getId()), viewerLanguage).get(q.getId());
        Localized text = contentLocalizer.localize(q.getSourceLanguage(), q.getTranslationStatus(),
                q.getTitle(), q.getBody(), translation, viewerLanguage, true, true);
        return new QuestionDetailResponse(q.getId(), q.getCategory(), AuthorResponse.from(q.getUser()),
                text.sourceLanguage(), text.original(), text.translated(), text.translationStatus(),
                likeRepository.countByTargetTypeAndTargetId(Like.QUESTION, q.getId()),
                likeRepository.existsByUserIdAndTargetTypeAndTargetId(viewerId, Like.QUESTION, q.getId()),
                q.getViewCount(), answerCount, q.getAcceptedAnswerId(),
                q.getUser().getId().equals(viewerId), TimeUtil.toOffset(q.getCreatedAt()));
    }

    // ---------------- 답변 ----------------

    /** acceptedAnswerId가 있으면 그 답변을 맨 위로 */
    public List<AnswerResponse> toAnswers(List<Answer> answers, Long acceptedAnswerId, Long viewerId, String viewerLanguage) {
        if (answers.isEmpty()) return List.of();
        List<Long> ids = answers.stream().map(Answer::getId).toList();
        Map<Long, Translation> translations = contentLocalizer.load(Translation.ANSWER, ids, viewerLanguage);
        Map<Long, Long> likeCounts = toCountMap(likeRepository.countByTargets(Like.ANSWER, ids));
        Set<Long> likedByMe = new HashSet<>(likeRepository.findLikedTargetIds(viewerId, Like.ANSWER, ids));
        Map<Long, Long> commentCounts = toCountMap(commentRepository.countByAnswerIds(ids));

        return answers.stream()
                .sorted((a, b) -> Boolean.compare(b.getId().equals(acceptedAnswerId), a.getId().equals(acceptedAnswerId)))
                .map(a -> toAnswer(a, translations.get(a.getId()), viewerLanguage,
                        likeCounts.getOrDefault(a.getId(), 0L), likedByMe.contains(a.getId()),
                        a.getId().equals(acceptedAnswerId), commentCounts.getOrDefault(a.getId(), 0L)))
                .toList();
    }

    /** 방금 작성한 답변 (좋아요·댓글 0, 번역은 pending 또는 same-language) */
    public AnswerResponse toNewAnswer(Answer a, String viewerLanguage) {
        return toAnswer(a, null, viewerLanguage, 0, false, false, 0);
    }

    private AnswerResponse toAnswer(Answer a, Translation translation, String viewerLanguage,
                                    long likeCount, boolean likedByMe, boolean accepted, long commentCount) {
        Localized text = contentLocalizer.localize(a.getSourceLanguage(), a.getTranslationStatus(),
                null, a.getBody(), translation, viewerLanguage, false, true);
        return new AnswerResponse(a.getId(), a.getQuestion().getId(), AuthorResponse.from(a.getUser()),
                text.sourceLanguage(), text.original(), text.translated(), text.translationStatus(),
                likeCount, likedByMe, accepted, commentCount, TimeUtil.toOffset(a.getCreatedAt()));
    }

    // ---------------- 댓글 ----------------

    public List<CommentResponse> toComments(List<Comment> comments, String viewerLanguage) {
        if (comments.isEmpty()) return List.of();
        Map<Long, Translation> translations = contentLocalizer.load(Translation.COMMENT,
                comments.stream().map(Comment::getId).toList(), viewerLanguage);
        return comments.stream().map(c -> toComment(c, translations.get(c.getId()), viewerLanguage)).toList();
    }

    public CommentResponse toComment(Comment c, Translation translation, String viewerLanguage) {
        Localized text = contentLocalizer.localize(c.getSourceLanguage(), c.getTranslationStatus(),
                null, c.getBody(), translation, viewerLanguage, false, true);
        return new CommentResponse(c.getId(), c.getAnswer().getId(), AuthorResponse.from(c.getUser()),
                text.sourceLanguage(), text.original(), text.translated(), text.translationStatus(),
                TimeUtil.toOffset(c.getCreatedAt()));
    }

    /** [[id, count], ...] → {id: count} */
    private Map<Long, Long> toCountMap(List<Object[]> rows) {
        Map<Long, Long> map = new HashMap<>();
        for (Object[] row : rows) map.put((Long) row[0], ((Number) row[1]).longValue());
        return map;
    }
}
