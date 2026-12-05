package com.sagar.careertrack.web;

import com.sagar.careertrack.model.ApplicationStatus;
import com.sagar.careertrack.model.JobApplication;
import com.sagar.careertrack.service.ApplicationInput;
import com.sagar.careertrack.service.JobApplicationService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import java.net.URI;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/applications")
public class JobApplicationController {
    private final JobApplicationService service;

    public JobApplicationController(JobApplicationService service) {
        this.service = service;
    }

    @GetMapping
    public List<JobApplication> list(@RequestParam(defaultValue = "") String search,
                                     @RequestParam(required = false) ApplicationStatus status) {
        return service.list(search, status);
    }

    @GetMapping("/{id}")
    public JobApplication get(@PathVariable long id) {
        return service.get(id);
    }

    @PostMapping
    public ResponseEntity<JobApplication> create(@Valid @RequestBody ApplicationInput input) {
        JobApplication job = service.create(input);
        return ResponseEntity.created(URI.create("/api/applications/" + job.getId())).body(job);
    }

    @PutMapping("/{id}")
    public JobApplication update(@PathVariable long id, @Valid @RequestBody ApplicationInput input) {
        return service.update(id, input);
    }

    public record StageChange(@NotNull ApplicationStatus status, @PositiveOrZero Long version) {}

    @PatchMapping("/{id}/status")
    public JobApplication move(@PathVariable long id, @Valid @RequestBody StageChange change) {
        return service.move(id, change.status(), change.version());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable long id, @RequestParam(required = false) Long version) {
        service.delete(id, version);
    }
}
