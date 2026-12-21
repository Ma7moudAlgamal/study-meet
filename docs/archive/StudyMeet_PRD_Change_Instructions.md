# StudyMeet PRD Change Instructions

## Purpose

Update the StudyMeet PRD and implementation roadmap to reflect the decisions below. Keep the PRD concise and make the product rules, permissions, state transitions, and edge cases unambiguous. Remove conflicting references to the old behavior.

## 1. Remove Restricted-User Workflow

- Remove the restricted-user state, reduced-capability mode, special joining rules, and related polling/voting workflow.
- Replace this complexity with a clear violation-enforcement policy.
- Use warnings and temporary StudyMeet suspensions for repeated violations. Allow immediate suspension for severe violations.
- Do not treat raw report counts as proof of a violation. Reports should be reviewed or otherwise verified before enforcement.
- Define what a suspension prevents, including whether it affects existing sessions and chat, and make the behavior consistent across the PRD.
- Include a clear appeal/review path for suspensions.

**Reason:** The restricted-user and polling system adds state, permissions, and edge cases without enough demonstrated value for the MVP. Progressive enforcement is simpler to explain and implement.

## 2. Keep One Host Regardless of Session Size

- Remove host-control decentralization and any group-size threshold that changes who controls a session.
- The host remains the host at every group size and can manage session details and membership.
- The host may edit session details. Make significant changes clear to all joined members and notify them.
- The host may remove a member. Record the action and provide a way to report host abuse.
- Do not allow the host to silently erase other members' commitments by cancelling a session after they have joined; use the cancellation rules in Section 3.
- When a host leaves, transfer host status to an eligible member using a defined deterministic rule. Do not add a group vote.
- If all members leave, close the session automatically.
- Ensure a departed host no longer has host privileges.

**Reason:** A single persistent host model is easier to understand and avoids complicated control-sharing and voting rules. Auditable actions and a defined succession path help limit abuse and prevent orphaned sessions.

## 3. Protect Joined Members' Commitments

- If no other members have joined, the host can cancel the session normally.
- Once at least one other member has joined, the host must not be able to unilaterally cancel the session.
- If the host can no longer attend, they should leave and hand off host status under Section 2 rather than cancel by default.
- Define a recovery path for cases where the session genuinely cannot proceed. Do not leave members stuck in an unusable session.
- If the session is closed or cancelled through the recovery path, preserve its final state/history rather than silently deleting it.

**Reason:** Joining represents a commitment by other members, so the host should not be able to discard that commitment unilaterally. A fallback is still needed for genuinely unworkable sessions.

## 4. Remove Request-to-Join

- Remove join requests and host approval for joining.
- Make sessions joinable immediately by eligible users while capacity remains.
- Joining must be validated atomically on the server/database: enforce capacity, eligibility, duplicate membership, relevant session limits, and schedule-overlap rules as applicable.
- Keep member-removal and reporting safeguards.

**Reason:** Request approval adds friction and extra pending states to the core study-session flow. Instant joining is simpler for the MVP, provided eligibility and capacity checks cannot be bypassed.

## 5. Clarify Gender-Specific Session Eligibility

- Users who select “Prefer not to say” can join sessions open to all genders, but cannot view or join men-only or women-only sessions.
- For gender-specific sessions, require an explicit matching gender selection.
- Enforce this rule both when listing/visibility-filtering sessions and when joining; hiding a session in the UI alone is not sufficient.
- Consider adding a “Non-binary” profile option so the available choices are not limited to male/female/prefer not to say. If added, explicitly define which session types that option can access before implementation.
- Consider renaming “Mixed” to “Open to all genders” if that accurately describes the policy.
- Treat profile gender as self-declared unless the PRD explicitly specifies a verification mechanism; do not imply that it is verified.

**Reason:** This makes the eligibility rule predictable and consistent with the user's disclosure choice. Clear terminology avoids implying that users who do not disclose belong to a particular gender group.

## 6. Email Notifications

- Use the email address collected during signup to send important session notifications.
- Send notifications for significant session-detail changes, host departure/host transfer, and session closure or cancellation. Notify affected users when they are removed from a session, where appropriate.
- Define the required notification events in one place in the PRD.
- Commit the database change first; send the email only after the change succeeds.
- Handle email-provider failures and retries without rolling back a successful session change. Avoid duplicate notifications where practical.
- Do not treat an email as proof that the user read or acknowledged the change.

**Reason:** Email provides a way to communicate important changes without requiring users to keep StudyMeet open. Reliable state changes must not depend on the email provider being available.

## 7. Reporting, Moderation, and Auditability

- Keep a way for users to report host abuse and other misconduct.
- Define how reports are reviewed, how decisions are recorded, and how users learn about enforcement outcomes where appropriate.
- Record important moderation and host actions, including member removals and suspensions, so abuse and disputes can be investigated.
- Apply rate limits and server-side authorization to sensitive actions. Do not rely only on client-side checks.

**Reason:** More host authority and instant joining make reporting, enforcement, and reliable authorization important safeguards.

## 8. MVP Scope and Success Measures

- Prioritize the core loop: create a session, discover an eligible session, join it, coordinate changes, and complete the study session.
- Avoid rebuilding the removed restricted-user, polling, or join-approval workflows in another form.
- Define success using meaningful outcomes, such as sessions joined and completed, repeat participation, and the rate of sessions that actually occur—not only signups or sessions created.
- Treat notifications and moderation as support for the core loop, not substitutes for validating whether people successfully study together.

**Reason:** The MVP should test whether StudyMeet reliably helps people organize and attend study sessions before expanding its social or moderation complexity.

## 9. Engineering and QA Requirements

- Make session joins, capacity checks, membership changes, host transfers, and cancellation/recovery transitions safe under concurrent requests.
- Specify a clear session-state and permission model, including who can read, join, edit, leave, remove members, transfer host status, close, and report.
- Enforce authorization and eligibility on the server/database, including row-level access rules where applicable. Harden privileged database functions and avoid trusting client-supplied identity or role values.
- Add automated tests for critical invariants and combinations of rules, especially concurrent joins at capacity, duplicate joins, eligibility, host departure and succession, cancellation after members join, suspension effects, and notification failures/retries.
- Define behavior for deleted/closed sessions, chat access/history, and recovery after disconnects or missed real-time updates where relevant.
- Keep development, testing, and production environments separated.
- Reconcile the roadmap estimates: the phase totals and the overall timeline currently conflict. Use one consistent scope, effort estimate, schedule, and explicit contingency.

**Reason:** These changes affect permissions and lifecycle transitions. Explicit rules and automated tests reduce race conditions, inconsistent states, and regressions.

## 10. Principles to Preserve

- A study session—not a social network—is the core product.
- Keep the MVP simple, but do not simplify away safety, authorization, or recovery behavior.
- Host authority should make organization easier, not allow silent abuse or erase other members' commitments.
- Important state changes should be recorded and communicated.
- Remove obsolete requirements and terminology throughout the PRD, roadmap, data model, API/RLS rules, UI flows, and test plan so they do not contradict the new decisions.

## Suggested Implementation Order

1. Update the product rules, session states, permissions, and moderation policy.
2. Remove restricted-user, polling/voting, and request-to-join concepts from the PRD and design.
3. Define host departure, succession, cancellation, and recovery behavior.
4. Define gender eligibility and email-notification events.
5. Update the data model, server/database authorization, and API behavior.
6. Add automated tests for critical rules and concurrency.
7. Recalculate the roadmap and timeline based on the revised scope.
