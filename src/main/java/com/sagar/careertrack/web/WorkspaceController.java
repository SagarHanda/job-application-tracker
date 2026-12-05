package com.sagar.careertrack.web;

import java.util.Map;
import org.springframework.core.env.Environment;
import org.springframework.web.bind.annotation.*;

@RestController
public class WorkspaceController {
    private final Environment environment;

    public WorkspaceController(Environment environment) {
        this.environment = environment;
    }

    @GetMapping("/api/workspace")
    public Map<String, String> workspace() {
        String mode = environment.matchesProfiles("demo") ? "demo"
            : environment.matchesProfiles("mysql") ? "mysql" : "local";
        return Map.of("mode", mode);
    }
}
