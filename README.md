
# CareerTrack — Full-Stack Job Application Tracker

![Java](https://img.shields.io/badge/Java-21-orange)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-4.0.9-green)
![MySQL](https://img.shields.io/badge/MySQL-8.0-blue)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6-yellow)
![Build](https://github.com/SagarHanda/job-application-tracker/actions/workflows/verify.yml/badge.svg)

## Overview

CareerTrack is a modern full-stack web application designed
to simplify job application management.

It allows users to organize job opportunities, track recruitment
stages, visualize application activity and manage their job
search through an interactive dashboard.

The application follows a layered backend architecture using
Spring Boot, REST APIs, Spring Data JPA and MySQL.

## Key Features

- Interactive dashboard with application analytics.
- Drag-and-drop application management board.
- Complete CRUD functionality.
- Real-time dashboard updates after application changes.
- Search, filtering and sorting.
- Weekly and monthly application activity charts.
- Optimistic locking for concurrent updates.
- Centralized exception handling and input validation.
- Persistent MySQL and H2 database support.
- Automated integration testing.
- GitHub Actions continuous integration.
- Responsive user interface.

## Application Pipeline

Saved → Applied → Assessment → Interview → Offer

Applications can also be moved to the Rejected stage.

## Application Screenshots

### Interactive Dashboard
![Dashboard](screenshots/dashboard.png)

### Application Pipeline Board
![Application Board](screenshots/board.png)

### Application Management
![Applications](screenshots/applications.png)


## Technology Stack

| Layer | Technology |
|---|---|
| Programming Language | Java 21 |
| Backend | Spring Boot 4.0.9 |
| Frontend | HTML5, CSS3, JavaScript |
| Database | MySQL, H2 |
| ORM | Hibernate, Spring Data JPA |
| API | RESTful Web Services |
| Build Tool | Maven |
| Testing | Spring Boot Integration Tests |
| CI | GitHub Actions |
| Version Control | Git and GitHub |

## System Architecture

```mermaid
flowchart TD
    A[Frontend - HTML CSS JavaScript]
    B[REST Controller]
    C[Service Layer]
    D[Repository Layer]
    E[(MySQL / H2 Database)]

    A <--> B
    B <--> C
    C <--> D
    D <--> E
```

The application follows a layered architecture to maintain
separation of concerns, readability and maintainability.

- Controller: Handles HTTP requests and responses.
- Service: Implements business logic and transactions.
- Repository: Manages database operations.
- Model: Defines application entities and status values.
- Frontend: Handles user interactions and dashboard rendering.

## REST API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/applications` | Retrieve applications |
| GET | `/api/applications/{id}` | Retrieve an application |
| POST | `/api/applications` | Create an application |
| PUT | `/api/applications/{id}` | Update an application |
| PATCH | `/api/applications/{id}/status` | Update application status |
| DELETE | `/api/applications/{id}` | Delete an application |
| GET | `/api/workspace` | Retrieve workspace mode |

Search and status filters can be combined.

Example:

`GET /api/applications?search=java&status=INTERVIEW`

For updates and deletions, the frontend supplies the latest
record version to detect conflicting changes.

## Database Design

The `job_applications` table stores:

| Field | Description |
|---|---|
| id | Primary key |
| job_title | Job position |
| company | Company name |
| location | Job location |
| job_url | Job listing URL |
| status | Current application stage |
| applied_date | Application date |
| notes | Additional information |
| version | Optimistic locking version |

## Getting Started

### Prerequisites

- Java 21 JDK
- Git
- MySQL 8 (for MySQL mode)
- VS Code or IntelliJ IDEA

### Clone the Repository

```bash
git clone https://github.com/SagarHanda/job-application-tracker.git
cd job-application-tracker
```

### Run Demo Mode

No MySQL setup is required for demo mode.

Windows:

```cmd
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=demo"
```

Linux or macOS:

```bash
./mvnw spring-boot:run -Dspring-boot.run.profiles=demo
```

Open:

http://localhost:8080

Demo mode includes 12 fictional job applications and uses
an in-memory H2 database.

### Database Modes

| Mode | Database | Persistence |
|---|---|---|
| Personal | File-based H2 | Persistent |
| MySQL | MySQL | Persistent |
| Demo | In-memory H2 | Temporary |

### Run with MySQL

Create the database:

```sql
CREATE DATABASE IF NOT EXISTS job_tracker
CHARACTER SET utf8mb4;
```

Set database credentials using environment variables.

Windows PowerShell:

```powershell
$env:DB_USERNAME = "root"
$credential = Get-Credential -UserName $env:DB_USERNAME -Message "MySQL credentials"
$env:DB_PASSWORD = $credential.GetNetworkCredential().Password

.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=mysql"
```

Database credentials are not hardcoded in the source code.

Back up existing databases before applying schema updates.

## Testing

Run the automated test suite:

```cmd
.\mvnw.cmd clean verify
```

Integration tests cover:

- CRUD operations
- Application stage transitions
- Combined search and filtering
- Input validation
- Stale update detection
- Static frontend resources

GitHub Actions provides automated build and integration
verification, including testing against MySQL.

## Technical Highlights

### Optimistic Locking

JPA's `@Version` annotation detects conflicting updates.
Stale changes return HTTP 409 Conflict, allowing the user
to reload the latest application data.

### Transaction Management

Application stage changes are performed within transactions
to maintain database consistency.

### Environment-Based Configuration

Spring profiles provide separate configurations for personal,
demo and MySQL environments.

### Error Handling

Centralized API error handling provides structured HTTP
responses for invalid requests and conflicting updates.

## Current Scope

CareerTrack is currently designed as a single-user application
running locally. Authentication and account separation are
not yet implemented.

## Future Enhancements

- Spring Security authentication.
- User registration and account separation.
- Email reminders for interviews.
- Resume-to-job matching.
- Docker containerization.
- Cloud deployment.

## Author

**Sagar Handa**

Aspiring Java Backend and Software Developer

GitHub: https://github.com/SagarHanda

---

Built using Java, Spring Boot and modern web technologies.
