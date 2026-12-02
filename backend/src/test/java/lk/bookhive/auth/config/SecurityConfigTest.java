package lk.bookhive.auth.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.UUID;
import lk.bookhive.IntegrationTest;
import lk.bookhive.auth.domain.Role;
import lk.bookhive.auth.service.JwtService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultMatcher;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/**
 * The URL rules with real tokens. What's under test is the rule, not the handler, so "allowed" is
 * asserted as {@link #passedSecurity()} — any status but 401/403 — and "blocked" as 401/403.
 *
 * <p>These used to assert 404, from when no controller existed behind any of these paths. The
 * controllers were written since, so an allowed request now answers 200, or 400 for a path variable
 * that isn't a UUID; neither says anything about the URL rule.
 */
@IntegrationTest
@AutoConfigureMockMvc
class SecurityConfigTest {

  @Autowired private MockMvc mvc;
  @Autowired private JwtService jwtService;

  @Test
  void healthCheckIsPublic() throws Exception {
    mvc.perform(get("/actuator/health")).andExpect(status().isOk());
  }

  @Test
  void publicCatalogNeedsNoLogin() throws Exception {
    mvc.perform(get("/api/v1/books/123")).andExpect(passedSecurity());
    mvc.perform(get("/api/v1/auth/anything")).andExpect(passedSecurity());
  }

  @Test
  void protectedEndpointWithoutTokenIs401ProblemDetail() throws Exception {
    mvc.perform(get("/api/v1/me/loans"))
        .andExpect(status().isUnauthorized())
        .andExpect(header().string(HttpHeaders.WWW_AUTHENTICATE, "Bearer"))
        .andExpect(jsonPath("$.code").value("UNAUTHORIZED"))
        .andExpect(jsonPath("$.status").value(401));
  }

  @Test
  void invalidTokenIs401() throws Exception {
    mvc.perform(get("/api/v1/me/loans").header(HttpHeaders.AUTHORIZATION, "Bearer not-a-jwt"))
        .andExpect(status().isUnauthorized())
        .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
  }

  @Test
  void anyLoggedInUserReachesMemberEndpoints() throws Exception {
    mvc.perform(as(get("/api/v1/me/loans"), Role.MEMBER)).andExpect(passedSecurity());
  }

  @Test
  void memberCannotUseStaffEndpoints() throws Exception {
    mvc.perform(as(get("/api/v1/staff/loans"), Role.MEMBER))
        .andExpect(status().isForbidden())
        .andExpect(jsonPath("$.code").value("FORBIDDEN"));
  }

  @Test
  void librarianUsesStaffButNotAdminEndpoints() throws Exception {
    mvc.perform(as(get("/api/v1/staff/loans"), Role.LIBRARIAN)).andExpect(passedSecurity());
    mvc.perform(as(get("/api/v1/admin/settings"), Role.LIBRARIAN))
        .andExpect(status().isForbidden());
  }

  @Test
  void adminIsAlsoALibrarian() throws Exception {
    mvc.perform(as(get("/api/v1/staff/loans"), Role.ADMIN)).andExpect(passedSecurity());
    mvc.perform(as(get("/api/v1/admin/settings"), Role.ADMIN)).andExpect(passedSecurity());
  }

  @Test
  void apiDocsNeedLoginOutsideDev() throws Exception {
    mvc.perform(get("/v3/api-docs")).andExpect(status().isUnauthorized());
  }

  @Test
  void corsPreflightFromFrontendIsAllowed() throws Exception {
    mvc.perform(
            options("/api/v1/me/loans")
                .header(HttpHeaders.ORIGIN, "http://localhost:3000")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "Authorization"))
        .andExpect(status().isOk())
        .andExpect(
            header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "http://localhost:3000"))
        .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_CREDENTIALS, "true"));
  }

  @Test
  void corsPreflightFromOtherSiteIsRejected() throws Exception {
    mvc.perform(
            options("/api/v1/me/loans")
                .header(HttpHeaders.ORIGIN, "https://evil.example")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET"))
        .andExpect(status().isForbidden());
  }

  /**
   * Security let the request through to a handler: it came back as something other than "log in"
   * (401) or "not allowed" (403). What the handler then answered is that endpoint's own test.
   */
  private static ResultMatcher passedSecurity() {
    return result -> {
      int status = result.getResponse().getStatus();
      assertThat(status)
          .as("expected the URL rule to allow this request, but security answered %d", status)
          .isNotIn(401, 403);
    };
  }

  private MockHttpServletRequestBuilder as(MockHttpServletRequestBuilder request, Role role) {
    String token = jwtService.issueAccessToken(UUID.randomUUID(), List.of(role)).value();
    return request.header(HttpHeaders.AUTHORIZATION, "Bearer " + token);
  }
}
