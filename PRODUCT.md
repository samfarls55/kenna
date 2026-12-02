# Kenna

Kenna is a personal CRM for one iPhone owner. It remembers what you talked about with the people you care about, and it tells you who to reach out to next.

The name comes from *ken*, an old word meaning "to know."

## Platform

ios

## Stack

Expo on iOS, starting fresh. Nothing carries over from Been Awhile's code or infrastructure.

## Users

Sam first: someone with a large personal and professional network who finds it hard to keep up with everyone. Later, anyone who wants help keeping friendships and professional contacts from going quiet.

## Product Purpose

1. **Remembers.** Before a Conversation, the User sees the Prior context and past notes for that Person. Afterward, they dictate or type a note. This memory workflow is the reason to use Kenna over a recurring reminder.
2. **Says who's next.** Each Person has a Rhythm. People who are due appear in one ordered queue, with one Next up Person at a time.
3. **Keeps actions simple.** One tap starts a call through iOS. Afterward, Kenna asks whether the Conversation happened. Every screen leads to one obvious next action.

Success means more real calls (confirmed Conversations go up) and better ones (the User walks in remembering what matters, and the notes actually get used).

## Positioning

Kenna is built around the moments just before and just after a call: what to remember going in, and what to save coming out. Other personal CRMs are contact databases with reminders attached.

## Operating Context

- The User mostly opens Kenna from a notification, often on the go, and needs to see who's next and what to remember within seconds.
- Calls happen outside Kenna, in the iOS Phone or FaceTime app. Kenna hands off to iOS and asks afterward whether the Conversation happened.
- Notes are captured right after hanging up, by dictation by preference.

## Capabilities and Constraints

These rules were decided for the first version of this app (Been Awhile) and still hold. Change one only on purpose.

- **People:** the User picks People from iPhone Contacts. Each Person has exactly one Label. Family, Friends, and Professional are the starting Labels, and the User can add more.
- **Rhythms:** each Label has a Rhythm in days. A Person follows their Label's Rhythm until the User sets one just for them.
- **Recommendations:** a Person is due on their last Conversation date plus their Rhythm. Recommendations are ordered by days overdue. There is no hidden priority score. Snooze hides a Person until a chosen date without changing their Rhythm.
- **Conversations:** calls start through iOS (phone, FaceTime Audio, or FaceTime Video). After a call started from Kenna, the User confirms whether a Conversation happened. Failed attempts are not kept.
- **Capture:** saving a Conversation never requires a note. After each Conversation, a Recap asks the same two questions, one at a time: "What did you talk about?" becomes the note, and "Anything to remember for next time?" is added to the Person's Prior context without replacing it. Every question can be skipped. Dictation is the preferred way to answer, through a dedicated dictation button in the app. Later notes never overwrite earlier ones, and the User may correct their own note.
- **AI:** on-device Apple models only. AI cleans up the note automatically on save. The cleaned note replaces what the User said; the original isn't kept. If cleanup fails, the original note is saved unchanged. AI may propose Follow-ups, Prior-context changes, birthdays, and other important dates. The User approves each proposal.
- **System handoffs:** confirmed birthdays go to iPhone Contacts and other dates go to Apple Calendar. Kenna keeps no copy of either.
- **Notifications:** one grouped alert when People are due, a Sunday summary, and one grouped alert for due Follow-ups.
- **Privacy:** all data stays on the phone, in iOS-protected storage. No account, no backend, and no telemetry. Device backup and JSON export are allowed.
- **Photos:** every Person always shows the image their iPhone contact has, the same one Contacts and Messages show: a photo, a Memoji, or a styled monogram the User set there. Kenna copies it and never restyles it. With no contact image, Kenna shows plain initials the way Messages does. A missing photo never changes a layout.

**Out of scope for the first release:** Android, web, accounts, shared or team use. Texts, email, social media, and in-person meetings as tracked Conversation types.

## Brand Commitments

- Name: Kenna. Use the terms in `CONTEXT.md`.

## Evidence on Hand

No users, testimonials, usage data, or App Store presence yet. Future work must not invent any. The retired Been Awhile repo (`../been_awhile`) is history only, not a source of design or code.

## Product Principles

1. Memory is the main job. Notifications handle prompting.
2. Capture is optional, light, and dictation-first.
3. The User stays in control of every AI proposal and every Contacts or Calendar change.
4. Recommendations are explainable from Rhythm and dates. No hidden score.
5. Keeping up with Kenna should never take more effort than keeping up with the people.
