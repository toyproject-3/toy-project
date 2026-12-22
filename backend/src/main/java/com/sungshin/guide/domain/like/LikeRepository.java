package com.sungshin.guide.domain.like;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LikeRepository extends JpaRepository<Like, Long> {

    boolean existsByUserIdAndTargetTypeAndTargetId(Long userId, String targetType, Long targetId);

    long countByTargetTypeAndTargetId(String targetType, Long targetId);

    @Modifying
    @Query("delete from Like l where l.userId = :userId and l.targetType = :targetType and l.targetId = :targetId")
    int deleteByUserAndTarget(@Param("userId") Long userId, @Param("targetType") String targetType, @Param("targetId") Long targetId);

    /** 여러 글의 좋아요 수를 한 번에 */
    @Query("select l.targetId, count(l) from Like l where l.targetType = :targetType and l.targetId in :targetIds group by l.targetId")
    List<Object[]> countByTargets(@Param("targetType") String targetType, @Param("targetIds") Collection<Long> targetIds);

    /** 그중 내가 좋아요 누른 글 id */
    @Query("select l.targetId from Like l where l.userId = :userId and l.targetType = :targetType and l.targetId in :targetIds")
    List<Long> findLikedTargetIds(@Param("userId") Long userId, @Param("targetType") String targetType, @Param("targetIds") Collection<Long> targetIds);

    /** 글이 삭제될 때 그 글에 눌린 좋아요를 모두 지운다 */
    @Modifying
    @Query("delete from Like l where l.targetType = :targetType and l.targetId in :targetIds")
    int deleteByTargets(@Param("targetType") String targetType, @Param("targetIds") Collection<Long> targetIds);
}
