package com.sagar.careertrack.service;

import com.sagar.careertrack.model.ApplicationStatus;
import com.sagar.careertrack.model.JobApplication;
import com.sagar.careertrack.repository.JobApplicationRepository;
import java.net.URI;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
public class JobApplicationService {
    private final JobApplicationRepository repository;

    public JobApplicationService(JobApplicationRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<JobApplication> list(String search, ApplicationStatus status) {
        return repository.search(search == null ? "" : search.strip(), status);
    }

    @Transactional(readOnly = true)
    public JobApplication get(long id) {
        return repository.findById(id).orElseThrow(() ->
            new ResponseStatusException(HttpStatus.NOT_FOUND, "This application has been deleted."));
    }

    public JobApplication create(ApplicationInput input) {
        return save(new JobApplication(), input);
    }

    public JobApplication update(long id, ApplicationInput input) {
        JobApplication job = get(id);
        checkVersion(job, input.version());
        return save(job, input);
    }

    public JobApplication move(long id, ApplicationStatus status, Long version) {
        JobApplication job = get(id);
        checkVersion(job, version);
        job.setStatus(status);
        return repository.saveAndFlush(job);
    }

    public void delete(long id, Long version) {
        JobApplication job = get(id);
        checkVersion(job, version);
        repository.delete(job);
        repository.flush();
    }

    private void checkVersion(JobApplication job, Long expected) {
        if (expected != null && !expected.equals(job.getVersion())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                "Another tab changed this application. Close the editor and reopen the latest version.");
        }
    }

    private JobApplication save(JobApplication job, ApplicationInput input) {
        String url = clean(input.jobUrl());
        if (url != null) {
            try {
                URI uri = URI.create(url);
                if (uri.getHost() == null || !("https".equalsIgnoreCase(uri.getScheme())
                    || "http".equalsIgnoreCase(uri.getScheme()))) {
                    throw new IllegalArgumentException();
                }
            } catch (IllegalArgumentException ex) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Enter a complete job listing URL starting with https:// or http://.");
            }
        }
        job.setJobTitle(input.jobTitle().strip());
        job.setCompany(input.company().strip());
        job.setLocation(clean(input.location()));
        job.setJobUrl(url);
        job.setStatus(input.status() == null ? ApplicationStatus.SAVED : input.status());
        job.setAppliedDate(input.appliedDate());
        job.setNotes(clean(input.notes()));
        return repository.saveAndFlush(job);
    }

    private static String clean(String text) {
        return text == null || text.isBlank() ? null : text.strip();
    }
}
