# Gmail development setup for Loop Jobs

Loop Jobs currently implements Gmail reading. This setup supports the V1 Inbox and
application-message linking work; AI analysis and email sending are not enabled.
The target reply flow is an email-backed conversation: Loop may display a thread in
an iMessage-style layout, but it must preserve email metadata and send only through
the connected provider after explicit approval.
Use a test Gmail account for this walkthrough.

## Configure Google locally

1. Create or select a Google Cloud project and enable the Gmail API.
2. Configure Google Auth platform branding and audience. For a personal account,
   use an external testing application and add your test account as a test user.
3. Create an OAuth client with application type **Desktop app**. Download its JSON
   configuration outside the Loop repository. Do not paste credentials into chat.
4. Run `npm run dev` from `/Users/hetpatel/Pictures/loop`. Open **Connections →
   Choose OAuth client** and select the downloaded file.
5. Click **Connect Gmail** and complete sign-in in the system browser. Loop requests
   only `gmail.readonly`. Selected-thread limits are enforced by Loop; the Google
   permission itself permits reading the mailbox.

These steps follow Google's [Gmail setup guide](https://developers.google.com/workspace/gmail/api/quickstart/nodejs)
and [desktop OAuth guide](https://developers.google.com/identity/protocols/oauth2/native-app).
Loop uses a loopback callback, PKCE and state. Its saved configuration and tokens
are encrypted locally with a key wrapped by macOS safeStorage.

## Observe the Phase 3 acceptance test

1. Open **Inbox**, refresh the list and select a test conversation. Before linking,
   the list contains metadata; Loop Jobs does not request its body.
2. Click **Create application** or **Link application**. Confirm that the original
   messages appear as plain text in the application timeline.
3. From another test account, manually reply to that conversation in Gmail.
4. Keep Loop running. Click **Check now**, or wait for the next successful two-minute
   check. Verify the exact new message appears in the tracked conversation.
5. Check again and restart Loop. Verify the cached message is retained without
   duplication. Untrack the conversation and confirm later replies are not ingested.
6. Disconnect in Connections. Confirm polling stops and cached local data remains.
   Reconnect the same account to resume. Switching accounts requires a separate
   workspace and is not supported by this build.

## Planned reply preview acceptance

When the reply phase is enabled, use a test account and a non-sensitive test
recipient:

1. Open a linked Inbox conversation and choose **Draft reply**.
2. Verify Loop shows From, To, Subject, the source thread and a formatted body
   preview. The preview must preserve paragraphs, links, attachments and the
   signature without executing HTML or remote images.
3. Choose **Open draft in Gmail** and verify the same recipient, subject, body and
   attachments appear in the real Gmail compose window. Opening a draft is not a
   send confirmation.
4. Return to Loop, review the complete recipient and body, then explicitly choose
   **Send reply**. Verify the sent message appears in Gmail and in Loop with a
   truthful delivery state.

The same contract applies to the future Outlook adapter. Loop must not claim that
an email was sent because a local draft was created or a provider preview opened.

Record the actual result and timestamp in `docs/validation.md`. No real-account
test has yet been run. Loop never sends mail during this walkthrough.

## Current limits

- Up to 100 tracked conversations, with the latest 200 messages per conversation.
  Each message is capped at 200,000 characters. Attachment bodies are not requested
  separately, displayed or analyzed.
- Checks run while Loop is running; sleep and quit stop checks. Wake/restart catches up.
- **Open in Gmail** searches the subject in the connected account. A direct thread
  link has not been verified on a real account and is not presented as one.
- Email bodies are rendered as sanitized content. Scripts, tracking pixels and
  remote images are not executed; quoted history and signatures may be collapsed
  in the Loop conversation view.
- Disconnect removes saved tokens and attempts revocation. If Google is unreachable,
  local disconnection still takes effect and the UI reports the network failure.
- AI assistant actions, sending, notifications, full local-data deletion and menu
  bar settings remain unfinished. The implementation is a development build, not a
  public release.

The repository requires phase acceptance checks before starting the next phase.
The next unmet check is observing a real reply with the locally configured test account.
