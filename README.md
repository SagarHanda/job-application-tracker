# CareerTrack

CareerTrack is a personal job application tracker built with Java 21, Spring Boot 4.0.9 and MySQL. Track each role from a saved listing to an offer, move applications between stages, and see how often you apply. Spring Boot serves the HTML, CSS and JavaScript and the REST API from the same address.

## Run the interview demo

**Downloaded the full project ZIP on Windows?** Extract it, open the `careertrack` folder and double-click `Start-Demo.cmd`. With Java 21 installed, this starts the bundled JAR. After startup, open [http://localhost:8080](http://localhost:8080). The release ZIP includes this JAR under `target/`, which Git ignores. Use Maven when you want to run source edits.

**Running from source** 

Install a Java 21 JDK. In VS Code, open the project folder containing `pom.xml`. In its terminal, run the command for your system. The Maven wrapper downloads Maven and the project dependencies on the first build.

**Windows PowerShell or Command Prompt**

```powershell
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=demo"
```

**macOS or Linux**

```bash
./mvnw spring-boot:run -Dspring-boot.run.profiles=demo
```

Open [http://localhost:8080](http://localhost:8080) after the terminal prints `Started CareertrackApplication`. Keep the terminal open while using the app. Press Ctrl+C to stop it.

The demo starts with 12 fictional applications across six stages. Move one of the cards to **Interview**, then open **Overview** and select **Interview** in the pipeline snapshot to see the filtered list. Demo changes last until the server restarts.

## Track your own applications

| Mode | How to select it | Storage |
| --- | --- | --- |
| Personal | Run `.\mvnw.cmd spring-boot:run` on Windows or `./mvnw spring-boot:run` on macOS/Linux | H2 database in the project's `data/` folder. Starts empty and persists across restarts. |
| MySQL | Run with the `mysql` profile and credentials below | Your `job_tracker.job_applications` table. |
| Demo | Run with the `demo` profile | In-memory H2, preloaded each time with example applications. |

Select one profile per run. The app is designed for one user and listens on the loopback interface by default. There is no sign-in or account separation.

### Connect MySQL on Windows

Start your MySQL service and open MySQL Workbench or the MySQL client. Run this once if you need to create the database.

```sql
CREATE DATABASE IF NOT EXISTS job_tracker CHARACTER SET utf8mb4;
```

Use a MySQL account with permission to create and update tables in this schema. CareerTrack uses the existing table and column names and adds a numeric `version` column for edit conflict detection. Back up a populated database before its first schema update.

In the **VS Code PowerShell terminal**, use your local MySQL username. The password prompt keeps the value out of the command history.

```powershell
$env:DB_USERNAME = "root"
$credential = Get-Credential -UserName $env:DB_USERNAME -Message "Enter your local MySQL password"
$env:DB_PASSWORD = $credential.GetNetworkCredential().Password
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=mysql"
```

The default JDBC address is `jdbc:mysql://localhost:3306/job_tracker?serverTimezone=UTC`. Set the optional `DB_URL` environment variable to use a different host, port or database. Close the terminal after use to clear its session variables.

## Using the workspace

- **Overview** shows the number of applications at each stage. Select a stage to open the matching list. The activity chart groups the entered application dates by calendar week or month. The weekly view starts on Monday. Saved roles with no date contribute to the pipeline total only.
- **Applications** searches job titles and companies. Combine a search with a stage filter, or sort by date applied, company or order added. Filters are reflected in the page URL.
- **Board** groups applications into Saved, Applied, Assessment, Interview, Offer and Rejected. Drag a card on desktop or use its stage menu with a keyboard or touch device. A stage change preserves the entered application date and notes.
- **Editor** opens from a role or the edit button. Only job title and company are required. Add an application date, location, job listing URL and notes as needed. Deletion requires confirmation.

## How the code fits together

| Path under `src/main/` | Responsibility |
| --- | --- |
| `resources/static/index.html` and `styles.css` | Responsive workspace, native dialogs and dashboard styling |
| `resources/static/app.js` | Navigation, forms, board interactions and API requests |
| `resources/static/workspace.js` | Table rows, stage counts, activity buckets and board rendering |
| `java/com/sagar/careertrack/web/` | REST endpoints, input validation and HTTP errors |
| `java/com/sagar/careertrack/service/` | Application writes, transactional stage changes and stale edit checks |
| `java/com/sagar/careertrack/repository/` and `model/` | Spring Data query, JPA entity and stage enum |
| `java/com/sagar/careertrack/config/DemoData.java` | Example applications for the demo profile |

When you move a card, the browser sends its new stage and the version it last read. The service updates the record inside a transaction. JPA checks its version at write time. The API returns the saved row and the browser recalculates the dashboard. A stale edit returns HTTP 409 and lets the user reload the latest record.

## REST API

| Method | Endpoint | Result |
| --- | --- | --- |
| GET | `/api/applications?search=java&status=INTERVIEW` | List matching rows, newest ID first. Both filters are optional. |
| GET | `/api/applications/{id}` | Get one application |
| POST | `/api/applications` | Create an application and return HTTP 201 |
| PUT | `/api/applications/{id}` | Replace the editable fields |
| PATCH | `/api/applications/{id}/status` | Change only the stage |
| DELETE | `/api/applications/{id}?version=2` | Delete and return HTTP 204 |
| GET | `/api/workspace` | Read the current workspace mode |

Example request body for a new application:

```json
{
  "jobTitle": "Java Backend Developer",
  "company": "Example Technologies",
  "location": "Bengaluru",
  "status": "APPLIED",
  "appliedDate": "2026-11-30",
  "notes": "Prepare a short walkthrough of the REST API."
}
```

For a stage change, send `{"status":"INTERVIEW","version":0}` using the version from the last read. The UI includes the version for edits, moves and deletes. Older API clients can omit it.

## Test and package

```powershell
.\mvnw.cmd clean verify
java -jar target/careertrack.jar --spring.profiles.active=demo
```

On Linux or macOS, replace `.\mvnw.cmd` with `./mvnw`. Integration tests start the web server on a random port and use an isolated in-memory database. They exercise CRUD, stage transitions, combined search, validation, stale edits and static assets. The executable JAR bundles the web interface, server and database drivers. The included GitHub Actions workflow also runs the integration suite against a disposable MySQL 8 service on pushes and pull requests. Its test credentials belong only to that job.

## Upload this version to GitHub

For an existing CareerTrack repository, make a fresh clone in a separate folder and start a branch. Replace the clone's `src` folder with the extracted project's `src` folder, then copy the README, POM, Start-Demo.cmd, Maven wrapper, .github workflow folder and dotfiles into the clone root alongside `.git`. This avoids leaving an older controller or stylesheet alongside its replacement.

```bash
git clone https://github.com/SagarHanda/job-application-tracker.git
cd job-application-tracker
git switch -c full-stack-dashboard
```

After copying the project files, run the tests from this clone. Review the staged file list before pushing.

```bash
git add .
git diff --cached --stat
git commit -m "Build CareerTrack dashboard and application pipeline"
git push -u origin full-stack-dashboard
```

Open a pull request from `full-stack-dashboard` to `main` and merge when ready. The project ignores `target/`, `data/`, IDE settings and local `.env` files. GitHub hosts the source code. Running the application requires a Java process.

## Troubleshooting

| Symptom | Action |
| --- | --- |
| Maven reports the wrong Java version | Run `java -version` and `.\mvnw.cmd -v`. Set `JAVA_HOME` to your Java 21 JDK. |
| Port 8080 is occupied | In PowerShell set `$env:PORT = "8081"`, restart the app and open `http://localhost:8081`. |
| MySQL connection fails | Confirm the service is running, the schema exists and the same credentials work in the MySQL client. Read the first JDBC connection error in the terminal. |
| The interface loads but cannot reach the API | Open the address served by Spring Boot. A file preview or VS Code Live Server serves only static files. |

DM Sans is bundled locally under the SIL Open Font License. See [the font license](src/main/resources/static/fonts/OFL.txt).
