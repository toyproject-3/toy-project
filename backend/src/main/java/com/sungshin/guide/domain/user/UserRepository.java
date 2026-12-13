package com.sungshin.guide.domain.user;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * Repository = DB에 접근하는 인터페이스.
 * JpaRepository를 상속하면 save, findById, delete 같은 기본 기능이 자동으로 생기고,
 * findByGoogleSub처럼 메서드 이름만 지어도 JPA가 SQL을 만들어준다.
 */
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByGoogleSub(String googleSub);

    /**
     * 온보딩: role이 아직 NULL일 때만 설정한다.
     * 조건을 WHERE에 넣어두면 요청 두 개가 동시에 와도 하나만 성공한다(반환값 1). 나머지는 0 → 409
     */
    @Modifying(clearAutomatically = true)
    @Query("update User u set u.role = :role, u.language = :language, u.updatedAt = :now "
            + "where u.id = :userId and u.role is null")
    int completeOnboarding(@Param("userId") Long userId, @Param("role") String role, @Param("language") String language,
                           @Param("now") java.time.LocalDateTime now);
}
