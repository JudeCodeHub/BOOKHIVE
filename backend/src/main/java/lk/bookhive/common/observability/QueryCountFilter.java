package lk.bookhive.common.observability;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Logs how many SQL statements each request ran, so an N+1 shows up while you click around
 * (checklist step 390).
 *
 * <p>Anything over {@link #WARN_ABOVE} is logged as a warning: a list endpoint whose count climbs
 * with the page size is loading its rows one at a time. Compare two page sizes to confirm — if
 * {@code ?size=5} runs 13 queries and {@code ?size=20} runs 43, that's one query per row.
 *
 * <p>Dev profile only. It costs a thread-local increment per statement, which is cheap, but it is a
 * debugging aid and production has real metrics (checklist step 427).
 */
@Component
@Profile("dev")
public class QueryCountFilter extends OncePerRequestFilter {

  private static final Logger log = LoggerFactory.getLogger(QueryCountFilter.class);

  /** Above this, a single request is suspicious enough to shout about. */
  private static final int WARN_ABOVE = 20;

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain chain)
      throws ServletException, IOException {
    QueryCounter.reset();
    try {
      chain.doFilter(request, response);
      int queries = QueryCounter.count();
      if (queries > WARN_ABOVE) {
        log.warn(
            "{} {} ran {} SQL statements — looks like an N+1",
            request.getMethod(),
            path(request),
            queries);
      } else if (queries > 0) {
        log.debug("{} {} ran {} SQL statements", request.getMethod(), path(request), queries);
      }
    } finally {
      QueryCounter.clear();
    }
  }

  private static String path(HttpServletRequest request) {
    String query = request.getQueryString();
    return query == null ? request.getRequestURI() : request.getRequestURI() + "?" + query;
  }
}
