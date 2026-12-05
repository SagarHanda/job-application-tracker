package com.sagar.careertrack.repository;

import com.sagar.careertrack.model.ApplicationStatus;
import com.sagar.careertrack.model.JobApplication;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface JobApplicationRepository extends JpaRepository<JobApplication, Long> {
    @Query("""
        select a from JobApplication a
        where (:status is null or a.status = :status)
          and (:search = '' or locate(lower(:search), lower(a.jobTitle)) > 0
                            or locate(lower(:search), lower(a.company)) > 0)
        order by a.id desc
        """)
    List<JobApplication> search(@Param("search") String search, @Param("status") ApplicationStatus status);
}
