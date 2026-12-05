package com.sagar.careertrack;

import com.sagar.careertrack.repository.JobApplicationRepository;
import java.net.URI;
import java.net.http.*;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;
import tools.jackson.databind.ObjectMapper;

import static org.assertj.core.api.Assertions.assertThat;

@ActiveProfiles("test")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class CareertrackApplicationTests {
    @LocalServerPort int port;
    @Autowired JobApplicationRepository repository;
    @Autowired ObjectMapper json;
    final HttpClient client = HttpClient.newHttpClient();
    final String api = "/api/applications";

    @BeforeEach
    void resetTestDatabase() {
        repository.deleteAll();
    }

    @Test
    void supportsCrudAndMovingAStageWithoutLosingNotes() throws Exception {
        var created = call("POST", api, Map.of("company", "  Example  ", "jobTitle", "Java Engineer"));
        assertThat(created.statusCode()).isEqualTo(201);
        var path = created.headers().firstValue("location").orElseThrow();
        var row = json.readTree(created.body());
        assertThat(row.get("company").asString()).isEqualTo("Example");
        assertThat(row.get("status").asString()).isEqualTo("SAVED");

        var updated = call("PUT", path, Map.of("company", "Example", "jobTitle", "Backend Engineer",
            "appliedDate", "2025-06-01", "status", "APPLIED", "notes", "Prepare SQL", "version", 0));
        assertThat(updated.statusCode()).isEqualTo(200);
        var moved = call("PATCH", path + "/status", Map.of("status", "INTERVIEW", "version", 1));
        assertThat(moved.statusCode()).isEqualTo(200);
        var latest = json.readTree(call("GET", path, null).body());
        assertThat(latest.get("status").asString()).isEqualTo("INTERVIEW");
        assertThat(latest.get("notes").asString()).isEqualTo("Prepare SQL");
        assertThat(latest.get("appliedDate").asString()).isEqualTo("2025-06-01");
        assertThat(call("DELETE", path + "?version=2", null).statusCode()).isEqualTo(204);
        assertThat(call("GET", path, null).statusCode()).isEqualTo(404);
    }

    @Test
    void combinesCaseInsensitiveSearchWithStageAndTreatsPercentLiterally() throws Exception {
        call("POST", api, Map.of("company", "Acme", "jobTitle", "Platform Engineer", "status", "INTERVIEW"));
        call("POST", api, Map.of("company", "Acme", "jobTitle", "Java Developer", "status", "APPLIED"));
        call("POST", api, Map.of("company", "100% Studio", "jobTitle", "Designer"));
        var data = json.readTree(call("GET", api + "?search=ACME&status=INTERVIEW", null).body());
        assertThat(data.size()).isEqualTo(1);
        assertThat(data.get(0).get("jobTitle").asString()).isEqualTo("Platform Engineer");
        assertThat(json.readTree(call("GET", api + "?search=%25", null).body()).size()).isEqualTo(1);
        assertThat(json.readTree(call("GET", api + "?search=java", null).body()).size()).isEqualTo(1);
    }

    @Test
    void rejectsInvalidDataWithoutCreatingRows() throws Exception {
        assertThat(call("POST", api, Map.of("company", " ", "jobTitle", "Dev")).statusCode()).isEqualTo(400);
        var input = Map.of("company", "Example", "jobTitle", "Dev", "jobUrl", "ftp://example.org/role");
        assertThat(call("POST", api, input).statusCode()).isEqualTo(400);
        assertThat(call("POST", api, Map.of("jobTitle", "Dev", "company", "E", "status", "UNKNOWN")).statusCode()).isEqualTo(400);
        assertThat(repository.count()).isZero();
    }

    @Test
    void refusesStaleEditsAndDeletes() throws Exception {
        var response = call("POST", api, Map.of("company", "Example", "jobTitle", "Engineer"));
        var path = response.headers().firstValue("location").orElseThrow();
        assertThat(call("PATCH", path + "/status", Map.of("status", "OFFER", "version", 0)).statusCode()).isEqualTo(200);
        assertThat(call("PUT", path, Map.of("company", "Old", "jobTitle", "Engineer", "version", 0)).statusCode()).isEqualTo(409);
        assertThat(call("PATCH", path + "/status", Map.of("status", "SAVED", "version", 0)).statusCode()).isEqualTo(409);
        assertThat(call("DELETE", path + "?version=0", null).statusCode()).isEqualTo(409);
        assertThat(json.readTree(call("GET", path, null).body()).get("status").asString()).isEqualTo("OFFER");
    }

    @Test
    void servesDashboardAndItsModulesFromTheApiOrigin() throws Exception {
        assertThat(call("GET", "/", null).body()).contains("<title>Overview · CareerTrack</title>");
        for (String file : new String[]{"/app.js", "/workspace.js", "/icons.js", "/styles.css", "/favicon.svg"}) {
            assertThat(call("GET", file, null).statusCode()).isEqualTo(200);
        }
        assertThat(json.readTree(call("GET", "/api/workspace", null).body()).get("mode").asString()).isEqualTo("local");
    }

    private HttpResponse<String> call(String method, String path, Object body) throws Exception {
        var publisher = body == null ? HttpRequest.BodyPublishers.noBody()
            : HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body));
        var request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + path))
            .header("Content-Type", "application/json").method(method, publisher).build();
        return client.send(request, HttpResponse.BodyHandlers.ofString());
    }
}
