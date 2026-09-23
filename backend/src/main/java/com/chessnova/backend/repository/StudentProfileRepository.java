package com.chessnova.backend.repository;

import com.chessnova.backend.domain.Batch;
import com.chessnova.backend.domain.StudentProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface StudentProfileRepository extends JpaRepository<StudentProfile, UUID> {
    Optional<StudentProfile> findByUserId(UUID userId);

    @Query("select s from StudentProfile s join fetch s.user where s.id = :id")
    Optional<StudentProfile> findWithUserById(@Param("id") UUID id);

    @Query("select s from StudentProfile s join fetch s.user where s.id in :ids")
    List<StudentProfile> findWithUserByIdIn(@Param("ids") Collection<UUID> ids);

    @Query("select s from StudentProfile s join fetch s.user u where s.batch = :batch order by u.fullName")
    List<StudentProfile> findWithUserByBatch(@Param("batch") Batch batch);

    /** Admin search by name or email; pass an empty string to list everyone. */
    @Query("""
            select s from StudentProfile s join fetch s.user u
            where :q = '' or lower(u.fullName) like concat('%', :q, '%') or lower(u.email) like concat('%', :q, '%')
            order by u.fullName""")
    List<StudentProfile> search(@Param("q") String q);

    long countByBatch(Batch batch);
}
