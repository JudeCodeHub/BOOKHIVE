package lk.bookhive;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import lk.bookhive.notification.service.EmailSender;
import lk.bookhive.notification.service.OutboxDispatcher;
import org.springframework.beans.factory.ObjectProvider;

/**
 * Used instead of SMTP in integration tests (see IntegrationTest): keeps every "sent" email in
 * memory so tests can read them, e.g. to click the verification link.
 *
 * <p>Since ADR 0004 nothing is emailed straight away: the notifier queues the message in the outbox
 * and {@link OutboxDispatcher} sends it on a schedule. Tests don't run the schedule, so every read
 * here first dispatches whatever is due. That keeps the tests honest — a message only shows up if
 * it really was queued and really did get dispatched — without each one having to drive the
 * dispatcher by hand.
 */
public class RecordingEmailSender implements EmailSender {

  private final List<EmailMessage> sent = new ArrayList<>();

  /** Lazy: the dispatcher needs an EmailSender, so it can't be a constructor argument. */
  private final ObjectProvider<OutboxDispatcher> dispatcher;

  public RecordingEmailSender(ObjectProvider<OutboxDispatcher> dispatcher) {
    this.dispatcher = dispatcher;
  }

  @Override
  public synchronized void send(EmailMessage message) {
    sent.add(message);
  }

  public List<EmailMessage> sent() {
    flush();
    synchronized (this) {
      return List.copyOf(sent);
    }
  }

  /** The most recent email to this address, if any. */
  public Optional<EmailMessage> lastTo(String to) {
    flush();
    synchronized (this) {
      return sent.reversed().stream().filter(m -> m.to().equals(to)).findFirst();
    }
  }

  public synchronized void clear() {
    sent.clear();
  }

  /** Sends everything the outbox has due, so queued mail lands in {@link #sent}. */
  public void flush() {
    dispatcher.getObject().dispatchDue();
  }
}
