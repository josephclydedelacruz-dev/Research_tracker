# Security Specification — Butuan City CDRRMD Research Library

## 1. Data Invariants
1. **Strict Separation of Public vs. Sensitive Data**: `publicRecords` contains only approved, sanitized study metadata (no IC numbers, scanned filenames, internal routing notes, cancelled records, or Google Drive links).
2. **Admin-Only Internal Collections**: `sensitiveRecords` and `privateSettings` are strictly readable and writable only by verified admins (`ldforgaming20@gmail.com` with `email_verified == true` or a UID listed in `/admins/{uid}`).
3. **Researcher PII Isolation**: `researcherProfiles/{uid}` is readable and writable only by its owning verified user (`request.auth.uid == uid`) or an admin. Blanket listing is forbidden for researchers.
4. **Scoped Per-Researcher File Sharing**: `sharedGrants/{grantId}` can only be read or listed by an admin OR by a verified signed-in user whose `request.auth.token.email` matches `resource.data.researcherEmail` (normalized lowercase).
5. **No Self-Assigned Admin Roles**: Only the bootstrapped owner (`ldforgaming20@gmail.com` with `email_verified == true`) can create or delete documents in `/admins/{uid}`.
6. **Referential Integrity & Strict Timestamps**: Every `sharedGrants` document must reference an existing `/sensitiveRecords/{recordId}` document via `exists()`. All `createdAt` / `updatedAt` fields must equal `request.time`.
7. **Terminal State Protection**: Once a `sensitiveRecords` document reaches `status == 'Cancelled'`, only an admin can modify it (and all updates are validated via `isValidSensitiveRecord`).

## 2. The "Dirty Dozen" Attack Payloads
1. **Anonymous read of sensitive tracker**: Unauthenticated `GET /sensitiveRecords/rec-5223` → `PERMISSION_DENIED`.
2. **Researcher read of private Drive settings**: Signed-in non-admin `GET /privateSettings/repository` → `PERMISSION_DENIED`.
3. **Researcher list of sensitive records**: Signed-in non-admin `LIST /sensitiveRecords` → `PERMISSION_DENIED`.
4. **Email spoofing without verification**: Token `{ email: 'ldforgaming20@gmail.com', email_verified: false }` `GET /sensitiveRecords/rec-5223` → `PERMISSION_DENIED`.
5. **Self-promotion to admin**: Researcher `CREATE /admins/researcher-uid` with own UID → `PERMISSION_DENIED`.
6. **Cross-user profile read**: Researcher A `GET /researcherProfiles/researcher-b` → `PERMISSION_DENIED`.
7. **Shadow ghost field on profile create**: Researcher creates profile with extra field `role: 'admin'` → `PERMISSION_DENIED`.
8. **Cross-researcher grant scraping**: Researcher A queries `LIST /sharedGrants` without matching email → `PERMISSION_DENIED`.
9. **Unauthorized grant creation**: Researcher creates a `sharedGrants` record targeting a sensitive document → `PERMISSION_DENIED`.
10. **Public catalog tampering**: Researcher attempts `UPDATE /publicRecords/rec-4661` → `PERMISSION_DENIED`.
11. **Orphaned grant creation**: Admin creates `sharedGrants` pointing to non-existent `recordId: 'does-not-exist'` → `PERMISSION_DENIED`.
12. **Path ID poisoning & oversized string**: Admin writes `/sensitiveRecords/<200-char-invalid-id>` or `title` > 300 chars → `PERMISSION_DENIED`.

## 3. Verification Strategy
All rules are validated with `@firebase/eslint-plugin-security-rules`, audited against the Eight Pillars in Phase 5, and paired with `firestore.rules.test.ts` expectations matching the Dirty Dozen payloads above.
