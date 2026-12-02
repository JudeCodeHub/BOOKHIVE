-- outbox_messages.user_id kept a user row alive forever: deleting an account failed with
--   update or delete on table "users" violates foreign key constraint
--     "outbox_messages_user_id_fkey" on table "outbox_messages"
--
-- An outbox message is one the library queued *for* that account, the same kind of thing as a
-- notification. notifications, notification_preferences, refresh_tokens and verification_tokens
-- all cascade already (V2, V4, V28, V29); the outbox was simply missed when it was added in V27.
--
-- Cascading is also what the PDPA needs for "delete my account" (PRD §4.5, checklist step 400):
-- the row holds the recipient's email address and the message body, so unlinking the user with
-- SET NULL would leave their personal data behind. Deleting the row removes it.
--
-- Messages to the library itself (the contact form) have user_id NULL and are untouched.

ALTER TABLE outbox_messages
    DROP CONSTRAINT outbox_messages_user_id_fkey;

ALTER TABLE outbox_messages
    ADD CONSTRAINT outbox_messages_user_id_fkey
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE;
