package lk.bookhive.common.observability;

import org.hibernate.resource.jdbc.spi.StatementInspector;

/**
 * Counts the SQL statements of one request, to catch N+1 queries (checklist step 390).
 *
 * <p>Hibernate calls {@link #inspect} once per statement it is about to run, on the thread running
 * it, so a thread-local counter gives an exact per-request total. Hibernate's own {@code
 * generate_statistics} counts globally across the whole application, which can't tell you that
 * <em>this</em> page ran 43 queries.
 *
 * <p>The statement is returned unchanged: this only watches, it never rewrites SQL.
 *
 * <p>Registered in the dev profile only ({@link QueryCountFilter}), so production pays nothing.
 */
public class QueryCounter implements StatementInspector {

  private static final ThreadLocal<int[]> COUNT = ThreadLocal.withInitial(() -> new int[1]);

  @Override
  public String inspect(String sql) {
    COUNT.get()[0]++;
    return sql;
  }

  /** Start counting again for the request about to run on this thread. */
  public static void reset() {
    COUNT.get()[0] = 0;
  }

  /** Statements run on this thread since the last {@link #reset()}. */
  public static int count() {
    return COUNT.get()[0];
  }

  /** Threads are pooled and reused, so the value has to be dropped at the end of a request. */
  public static void clear() {
    COUNT.remove();
  }
}
