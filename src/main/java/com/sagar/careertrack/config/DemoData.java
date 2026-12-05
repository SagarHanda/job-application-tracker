package com.sagar.careertrack.config;

import com.sagar.careertrack.model.ApplicationStatus;
import com.sagar.careertrack.service.ApplicationInput;
import com.sagar.careertrack.service.JobApplicationService;
import java.time.LocalDate;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.*;

@Configuration
@Profile("demo & !mysql")
public class DemoData {
    @Bean
    ApplicationRunner seedDemo(JobApplicationService service) {
        return args -> {
            add(service, "Adobe", "Java Developer", "Noida", ApplicationStatus.REJECTED, 35,
                "Asked for feedback after the technical round.");
            add(service, "Atlassian", "Backend Engineer", "Bengaluru", ApplicationStatus.APPLIED, 28,
                "The team works on developer tools.");
            add(service, "Canva", "Java Platform Engineer", "Remote", ApplicationStatus.ASSESSMENT, 19,
                "Review collections and write unit tests for the coding task.");
            add(service, "Freshworks", "Graduate Software Engineer", "Chennai", ApplicationStatus.OFFER, 16,
                "Review the offer details before responding.");
            add(service, "Linear", "Product Engineer", "Remote", ApplicationStatus.SAVED, null,
                "Read the engineering blog before applying.");
            add(service, "Groww", "Software Engineer I", "Bengaluru", ApplicationStatus.APPLIED, 11, null);
            add(service, "Notion", "Backend Engineer", "Hyderabad", ApplicationStatus.SAVED, null,
                "Tailor the projects section of my resume.");
            add(service, "GitHub", "Software Engineer", "Remote", ApplicationStatus.INTERVIEW, 8,
                "Practice explaining a recent API design decision.");
            add(service, "Razorpay", "Java Backend Developer", "Bengaluru", ApplicationStatus.ASSESSMENT, 6,
                "Prepare SQL joins and REST API design.");
            add(service, "Figma", "Software Engineer, Platform", "Remote", ApplicationStatus.SAVED, null, null);
            add(service, "Spotify", "Associate Backend Engineer", "Mumbai", ApplicationStatus.APPLIED, 2, null);
            add(service, "Stripe", "Backend Engineer", "Bengaluru", ApplicationStatus.INTERVIEW, 1,
                "Prepare a walkthrough of my Spring Boot project.");
        };
    }

    private static void add(JobApplicationService service, String company, String title, String location,
                            ApplicationStatus status, Integer daysAgo, String notes) {
        LocalDate date = daysAgo == null ? null : LocalDate.now().minusDays(daysAgo);
        service.create(new ApplicationInput(title, company, location, null, status, date, notes, null));
    }
}
