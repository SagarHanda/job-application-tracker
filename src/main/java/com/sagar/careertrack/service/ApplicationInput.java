package com.sagar.careertrack.service;

import com.sagar.careertrack.model.ApplicationStatus;
import jakarta.validation.constraints.*;
import java.time.LocalDate;

public record ApplicationInput(
    @NotBlank @Size(max = 120) String jobTitle,
    @NotBlank @Size(max = 120) String company,
    @Size(max = 120) String location,
    @Size(max = 500) String jobUrl,
    ApplicationStatus status,
    LocalDate appliedDate,
    @Size(max = 2000) String notes,
    @PositiveOrZero Long version
) {}
