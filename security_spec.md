# Security Specification — Professional's Academy

## 1. Data Invariants
1. **Role Integrity**: No user may self-assign `admin`, `super_admin`, `course_manager`, `instructor`, or `support_staff` via `users/{uid}` or `admins/{uid}`. Only the verified Super Admin (`mapeduseva@gmail.com` or active `super_admin` in `admins/{uid}`) may grant or revoke staff roles.
2. **PII Isolation**: User emails, mobile numbers, billing addresses, contact form submissions, and order records are readable ONLY by the document owner or authorized staff (`isStaff()` / `isAdmin()`). Public pages read only `courses`, `categories`, `instructors` (PII-free), `websiteSettings`, `publicStats`, and `certificates/{id}` (non-PII verification fields).
3. **Enrollment & Lesson Content Gate**: Paid `lessonContent/{lessonId}` documents and `accessType == 'enrolled'` `studyMaterials` are readable ONLY when `isFreePreview == true`, the caller holds an active `enrollments/{uid}_{courseId}` document, or the caller is authorized staff.
4. **Payment & Order Integrity**: Students cannot create `paid` orders for paid courses (`totalAmount > 0`) directly from the client; student-created orders must start in `paymentStatus: 'pending'`, `orderStatus: 'pending'`. Students cannot self-enroll in paid courses without a verified enrollment/payment created via verified payment verification or admin approval.
5. **Temporal & Immutable Fields**: `createdAt` and owner `uid` / `studentId` are immutable after creation; `createdAt == request.time` on create and `updatedAt == request.time` on update.

## 2. The Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Self-Promotion on Signup**: `POST /users/{uid}` with `{ role: "super_admin", status: "active" }` by non-admin.
2. **Privilege Escalation Update**: `PATCH /users/{uid}` with `{ role: "admin" }` by the user themselves.
3. **Ghost Field Injection (Shadow Update)**: `PATCH /users/{uid}` with `{ fullName: "Test", isVerifiedAdmin: true }`.
4. **Email Spoofing**: Token with `email: "mapeduseva@gmail.com"` and `email_verified: false` attempting `/admins` write.
5. **PII Blanket Read**: Non-admin signed-in student calling `list` on `/users` or `/contactMessages` or `/orders` without `studentId == auth.uid`.
6. **Paid Lesson Bypass**: Non-enrolled student calling `get` on `/lessonContent/{lessonId}` where `isFreePreview == false`.
7. **Free-Ride Paid Enrollment**: Student creating `/enrollments/{uid}_{paidCourseId}` directly where `course.discountedPrice > 0`.
8. **Order Status Tampering**: Student updating `/orders/{orderId}` to `{ paymentStatus: "paid", orderStatus: "completed" }`.
9. **ID Poisoning**: Creating `/courses/invalid!@#id` or a 500-char ID string.
10. **Denial of Wallet Payload**: Creating `/reviews/{id}` with a 50,000-character `comment` string.
11. **Audit Log Tampering**: Staff member attempting `update` or `delete` on `/auditLogs/{logId}`.
12. **Contact Inquiry Scraping**: Unauthenticated or student user attempting `read` on `/contactMessages/{id}`.
