# School platform product spec

Nov 30, 2026 · @Rama

## Summary

We are building one school operating system for premium private schools in Nepal, Nursery to grade 12 including +2, sold to the school as an annual subscription. It runs on the web for office staff and leadership, and on iOS and Android for teachers, parents, students and drivers. A desktop app in Rust and GPUI is deferred until a customer names a job only it can do.

The first release has to be demoable to pilot principals by mid-February 2027 and live in pilot schools for the BS 2084 session starting around 14 April 2027.

**Goals**

- Teachers take attendance in under 10 seconds per class, and parents hear about an absence within 2 minutes.
- Every fee rupee is matched to a student automatically, without the accountant reconciling bank statements.
- Parents see attendance, fees, homework, results and the school bus in one app branded as their school.
- Report cards, receipts and certificates look as good as the school's own printed material.
- A school goes from signed contract to live in under 2 weeks using Excel import.

**Non-goals**

- Colleges, universities and bachelor's programs.
- Budget schools and freemium pricing.
- Advertising or charging parents. Schools are the only customer.
- Hostel and boarding management.
- Replacing the school's accounting software, payroll or LMS.

## Market and positioning

Our customer is a premium private school in Nepal with roughly 600 to 3,000 students, an NEB curriculum, a +2 wing and its own bus fleet. Most sit in the Kathmandu valley, Pokhara, Chitwan and Butwal. The market is a few hundred schools, so we win on depth, polish and hands-on onboarding, not volume.

**Who decides.** The owner or chairperson signs, the principal recommends, the accountant and admin office veto if data entry gets slower. Teachers decide whether it survives the first term.

**Buying cycle.** Schools switch systems at the start of the session in Baisakh. They evaluate in Poush and Magh, decide by Falgun, and onboard in Chaitra. Missing that window costs a full year.

| BS month | Approx. AD | What schools are doing | What we do |
| --- | --- | --- | --- |
| Poush–Magh | mid-Dec to mid-Feb | Reviewing tools for next session | Demos to principals |
| Falgun | mid-Feb to mid-Mar | Final decision, budgets | Contracts, pilot agreements |
| Chaitra | mid-Mar to mid-Apr | Admissions, final exams, results | Data import, staff training |
| Baisakh | mid-Apr to mid-May | New session starts | Go live, on-site support |
| Shrawan–Bhadra | mid-Jul to mid-Sep | +2 admissions after SEE results | +2 intake features must be ready |

**Why us over existing school software.** Local tools work but look dated, are slow on mobile, and need manual payment matching. Premium schools want something that looks like the school they sell to parents. Our differentiators are:

- a parent app in the school's own brand
- automatic payment matching through per-invoice QR
- live bus tracking with arrival alerts
- report cards that look designed, not printed from a spreadsheet
- attendance that takes seconds, offline
- BS dates handled correctly everywhere

Before the first demo, list the local school systems the target schools already use and note what each charges and lacks.

## Users and roles

Ten roles cover every school we target. A person can hold several roles, for example a teacher who is also a parent, and switches between them without logging out.

| Role | Main jobs | Primary platform | Logs in with |
| --- | --- | --- | --- |
| Owner / chairperson | Collections, dues, enrollment trends, approvals | Web, mobile dashboard | Email or Google |
| Principal | Attendance overview, results, staff, circulars, emergencies | Web and mobile | Email or Google |
| Coordinator (level or +2) | Timetable, exams, substitutions, class oversight | Web | Email or Google |
| Accountant | Fee setup, invoices, receipts, concessions, reports | Web | Email or Google |
| Admin office / front desk | Admissions, student records, certificates, visitors | Web | Email or Google |
| Teacher | Attendance, homework, marks, notes to parents | Mobile first, web for marks | Email or Google |
| Transport manager | Routes, stops, buses, drivers, assignments | Web | Email or Google |
| Driver / bus helper | Start trip, mark boarding, emergency call | Mobile | Phone OTP |
| Parent / guardian | Attendance, fees, homework, results, bus, notices | Mobile, web optional | Phone OTP |
| Student | Timetable, homework, results, notices (mainly +2) | Mobile | Google or school login |

**Permissions** are role-based with scope. A teacher sees only their own classes and subjects. A coordinator sees their level. The principal and owner see the whole school. Every role is a fixed set of permissions in v1. Custom roles wait until a school asks.

## Platforms

Web and mobile ship in v1, and both talk to the same API. Desktop waits.

**Web (Next.js).** The full admin surface: setup, admissions, fees, exams, transport, reports. It also serves public pages per school, such as the admission form at `<school>.<ourdomain>/apply`. Admin screens are behind login and stay client-rendered. Server rendering is used only where it helps, on public pages. Designed for a 1366×768 office monitor first and usable on tablets.

**Mobile (Expo React Native).** One app for iOS and Android with role-based home screens for parent, student, teacher, driver, principal and owner. After login it loads the school's logo and colours, so a parent sees their school, not our brand. Premium schools can buy a fully white-labelled build published under their own store listing.

- Teacher and driver flows work offline and sync when online.
- Push notifications through Expo, with SMS fallback for critical alerts.
- Supports Android 9+ and iOS 16+.

**Desktop (Rust + GPUI), deferred.** Built only when a school needs one of these: a fee counter that works through internet outages, direct thermal receipt printing, biometric devices, or ID card printers. When built, it uses the same API and the shared Rust domain crate. Verify GPUI's Devanagari text shaping on Windows before committing.

## Feature spec

One product, fourteen modules. The roadmap section sets which ship for Baisakh and which follow by Shrawan.

### 1. School setup

- School profile, logo, colours, signatures, letterhead, contact details.
- Academic years in BS, terms and exam periods, holidays and events calendar.
- Levels (pre-primary, basic, secondary, +2), grades, sections, houses.
- +2 streams (Science, Management, Humanities, others) with compulsory and optional subject groups.
- Subjects with codes, credit hours, theory and practical components.
- Rooms and buses as resources.

### 2. People and records

- Student profile with photo, IDs, BS and AD date of birth, address, medical notes, documents.
- Guardians with relationship, linked to one or more students. Siblings link automatically through a shared guardian.
- Staff profiles with roles, subjects taught, class teacher assignment, documents.
- Bulk import from our Excel templates with row-level validation and an error report. Import never half-applies.
- Per-subject enrollment for +2 electives.
- Transfer in, transfer out, mid-year section change, alumni status.
- Year-end promotion wizard that moves students up, handles repeaters and leavers, and carries fee dues forward.

### 3. Admissions

- Public enquiry and application form per school, in English and Nepali.
- Two intakes per year. The main intake runs in Chaitra. The +2 intake runs after SEE results, around Shrawan to Bhadra.
- Pipeline stages are enquiry, applied, test or interview scheduled, result, offer, admitted, declined.
- Entrance test scheduling and marks, merit list, scholarship seats.
- Application fee payment by QR.
- An admitted applicant converts into a student record with no retyping.

### 4. Attendance

- Day-wise attendance for grades up to 10, taken by the class teacher.
- Period-wise attendance for +2, taken per subject period, because elective groups mix sections.
- Default is all present and the teacher taps exceptions. Statuses are present, absent, late, leave.
- Works offline and syncs later. Edits after submission are logged.
- Absence alert to guardians within 2 minutes of submission.
- Approved leave requests pre-fill as leave.
- Reports by student, class and month, plus low-attendance alerts to the class teacher.
- Staff attendance by app check-in or manual entry.

### 5. Timetable

- Weekly timetable per section with teacher, subject and room.
- +2 elective blocks where several subject classes run in the same slot.
- Clash detection for teachers and rooms.
- Daily substitution when a teacher is on leave, with a notification to the substitute.
- Students, parents and teachers see today's timetable in the app.

### 6. Homework and class diary

- Teachers post homework with attachments and a due date per section or subject group.
- Daily class diary notes to parents.
- Students and parents see it in the app. Read status visible to the teacher.

### 7. Exams and report cards

- Exam setup per term with subjects, full marks, pass marks, theory and practical split.
- Grading scales stored as data, seeded with the current NEB letter grading and GPA rules.
- CAS (continuous assessment) for basic levels, with descriptive indicators for early grades.
- Marks entry by subject teacher on web or mobile, with locking after the coordinator approves.
- Marks ledger, rank, GPA computation and NG detection.
- Report cards rendered as PDFs from per-school templates, for basic, secondary and +2.
- Export of internal and practical marks in the format NEB requires.
- Results published to parents and students on a set date and time.
- Progress charts across terms in the parent app.

### 8. Fees and payments

- Fee heads such as admission, monthly tuition, annual, exam, lab, transport, ECA.
- Fee structures by grade, stream and transport zone, billed by BS month.
- Concessions and scholarships by percentage or amount, sibling discounts, staff child discounts.
- Invoices generated on schedule, each with its own dynamic Fonepay QR.
- eSewa, Khalti and ConnectIPS as further payment options.
- Payments auto-match to the invoice. Counter payments in cash or cheque are recorded by the accountant.
- Receipts as PDFs with sequential numbering per school.
- Dues reminders on a schedule set by the school.
- Fine rules for late payment, if the school uses them.
- Refunds and adjustments with approval and audit.
- Day book, collection report, dues report, head-wise summary, export for the school's accounting software.
- Scholarship quota report for the mandated percentage.

### 9. Communication

- Circulars and announcements to the whole school, a level, a grade, a section, a bus route or named people.
- Read receipts, so the school sees who never opened a notice.
- Emergency broadcast for closures, strikes, weather and earthquakes, sent by push and SMS at once, with a safe and picked-up check-in.
- Structured parent messages to the class teacher, such as a question, a meeting request or a concern. Teachers reply in school hours. The principal can see every thread.
- Digital consent slips for trips and events, with a yes or no from the guardian.
- PTM slot booking.
- Event photo gallery per event, private to the school's parents.

### 10. Transport

- Buses, drivers, helpers, routes, stops with GPS coordinates, timings.
- Student assignment to route and stop, separately for pickup and drop.
- Transport fee by zone, billed with school fees.
- Driver app with start trip, end trip and an SOS button. It sends location every 10 to 15 seconds.
- Helper marks students boarded and dropped, and guardians get a notification for each.
- Live map for parents and the transport manager.
- Approaching alert when the bus is about 5 minutes from the stop.
- Trip history and late-trip report.

### 11. Safety and front office

- Authorised pickup persons with photos and relationship.
- Gate pass for early leave, approved by the class teacher or office, with a notification to the guardian.
- Visitor log with purpose and person met.
- Health records, allergies, infirmary visit log with a guardian notification.

### 12. Certificates and documents

- Character certificate, transfer certificate, bonafide letter, marksheet copies, each from a school template.
- ID cards with photo and QR, printed in batches.
- Every issued document gets a serial number and a verification link.

### 13. Leave

- Student leave requests from parents with an attachment, approved by the class teacher.
- Staff leave requests with types and balances, approved by the principal.
- Approved leave feeds attendance and substitution.

### 14. Dashboards and reports

- Owner view of collections, dues, enrollment, admissions funnel, trends by month.
- Principal view of today's attendance, absent staff, pending approvals, recent incidents.
- Every list exports to Excel. Every report respects role scope.

## System architecture

Three clients call one Rust API, and only the API talks to Postgres and outside services. At our scale, a few hundred schools at most, one API instance and one database carry the whole load, so we run as little infrastructure as possible.

```mermaid
flowchart TB
  web["Web · Next.js<br/>admin, office, public pages"]
  mobile["Mobile · Expo<br/>parents, teachers, drivers"]
  desktop["Desktop · Rust + GPUI<br/>deferred, same API"]
  subgraph api["API · Rust + Axum, one service"]
    rest["REST + OpenAPI<br/>sqlx, RLS per school"]
    ws["WebSockets<br/>live bus positions"]
    jobs["Job worker<br/>Postgres queue"]
    pdf["PDF · Typst<br/>report cards, receipts"]
  end
  pg[("Postgres<br/>one database, RLS by school,<br/>PITR backups")]
  fs["File storage<br/>S3-compatible, photos, PDFs"]
  pay["Payments<br/>Fonepay, eSewa, Khalti, ConnectIPS"]
  msg["Messaging<br/>Expo push, Sparrow SMS, Viber, WhatsApp"]
  auth["Sign-in<br/>Google OAuth, SMS OTP"]
  web -->|HTTPS, generated client| api
  mobile --> api
  desktop -.-> api
  api --> pg
  api --> fs
  api <-->|webhooks| pay
  api --> msg
  api --> auth
```

Payment gateways also call back into the API through webhooks. Desktop is drawn dashed because it is deferred.

### Repository

```
repo/
  Cargo.toml                cargo workspace
  pnpm-workspace.yaml       pnpm workspace
  crates/
    domain/       BS calendar, grading engine, fee math, shared types
    api/          Axum service, OpenAPI via utoipa, websockets, job worker
    pdf/          Typst templates and rendering
    seed/         demo school generator
  apps/
    web/          Next.js
    mobile/       Expo
    desktop/      GPUI, later
  packages/
    api-client/   generated TypeScript client
    tokens/       design tokens, compiled per platform
    bs-calendar/  BS month-length table, read by Rust and TypeScript
  db/migrations/  sqlx migrations
```

### Backend

- One Rust service on Axum, Tokio and sqlx. The same binary runs the HTTP server and the job worker, chosen by a flag. Split them only when load demands it.
- REST with JSON under `/v1`. utoipa generates the OpenAPI spec from code, and openapi-typescript generates the web and mobile client on every build. CI fails when the spec and client drift.
- Money is stored as integer paisa. Dates are stored as AD and returned with BS fields for display.
- Cursor pagination on every list.
- Idempotency keys on payment, attendance and import endpoints.

### Tenancy and data access

- One Postgres database. Every tenant table carries `school_id` and has a Row Level Security policy.
- The API sets `app.school_id` per transaction from the session. Only ops tooling bypasses RLS.
- A per-school export and restore tool, so a school can take its data with it.

### Authentication

- Staff use email and password (argon2) or Google OAuth.
- Parents and drivers use phone OTP through Sparrow SMS.
- Students use Google or a school-issued username.
- Short-lived access tokens with rotating refresh tokens. Mobile keeps them in secure storage. Web keeps them in httpOnly cookies.
- One identity holds memberships in several schools and several roles.

### Background jobs

- A `jobs` table. Workers claim jobs with `FOR UPDATE SKIP LOCKED`, retry with backoff and park failures as dead.
- Covers notifications, invoice runs, reminders, PDF batches, imports and payment status checks.
- Recurring jobs come from a schedule table checked every minute.

### Realtime

- WebSockets on the API carry bus positions and live dashboard counters.
- The latest position per bus lives in memory. Trip points are written to Postgres in batches once a minute for history.
- Add Redis only when a second API instance is added.

### Offline sync on mobile

- Attendance, boarding marks and draft marks queue locally in SQLite, each with a client-generated UUID.
- The server upserts idempotently. When two submissions cover the same student and period, the later `submitted_at` wins and the audit log keeps both.
- Everything else is online only, with cached reads.

### Payments

1. An invoice is created with a dynamic Fonepay QR that carries the invoice reference.
2. The gateway calls back. The API verifies the signature, then confirms the payment with the gateway's status API.
3. The invoice is marked paid and a receipt PDF is issued.
4. A daily job re-checks every pending payment against the gateway, so a missed callback never leaves a parent marked unpaid.

### Notifications

- One notification service picks the channel per message type.
- Push goes first, through Expo to FCM and APNs.
- SMS is sent for absences, emergencies, OTPs and bus SOS, or when push is not delivered.
- Viber or WhatsApp is optional per school.
- Delivery status is stored per recipient. Quiet hours apply to everything except emergencies.

### PDFs

- Typst templates per school and per document type, compiled inside the API process.
- Report card batches render as jobs and land in file storage.
- Bundled fonts include Noto Sans Devanagari and the school's Latin font.

### Files

- S3-compatible storage with private buckets and short-lived signed URLs.
- Images are resized on upload.

### Infrastructure

- Containers in AWS ap-south-1 (Mumbai) with managed Postgres and point-in-time recovery, plus a nightly backup copied to a second region.
- Everything stays portable, so we can move to a Nepal data centre if a customer or regulator asks.
- Three environments. Local, staging seeded with the demo school, and production. The demo environment resets on demand.
- Structured logs, Sentry for errors, uptime checks and basic metrics. Alerts fire on failed payment callbacks and notification backlogs.
- One API instance and one Postgres serve every target school. Revisit when CPU stays above 60% or a second region is needed.

## Data model

Everything a school owns hangs off `school_id`, and everything that changes year to year hangs off `academic_year_id`. Those two keys decide most of the schema.

| Area | Core tables | Notes |
| --- | --- | --- |
| Tenancy and identity | `schools`, `users`, `memberships`, `roles`, `sessions` | A user has memberships in schools, each with roles and a scope (section, level, route) |
| Calendar | `academic_years`, `terms`, `holidays`, `events` | Academic year is stored in BS (`bs_year`) with AD start and end dates |
| Structure | `levels`, `grades`, `sections`, `streams`, `subjects`, `subject_groups`, `rooms` | Streams and subject groups exist only for +2 |
| People | `students`, `guardians`, `student_guardians`, `staff`, `pickup_persons` | Students and guardians persist across years. Siblings share a guardian. |
| Yearly placement | `enrollments`, `subject_enrollments`, `teaching_assignments` | One enrollment per student per year (grade, section, roll no.). Subject enrollments hold +2 electives. |
| Admissions | `admission_cycles`, `applications`, `application_stages`, `entrance_results` | Two cycles per year. An admitted application creates a student. |
| Attendance | `attendance_sessions`, `attendance_marks`, `leave_requests` | A session is a section-day or a subject period. A mark is one student in one session. |
| Timetable | `periods`, `timetable_slots`, `substitutions` | A slot can hold several subject groups at once for elective blocks |
| Academics | `homework`, `diary_notes`, `exams`, `exam_subjects`, `marks`, `grading_scales`, `grade_bands`, `report_cards` | Grading scales are data. Report cards store the rendered PDF and the snapshot of marks used. |
| Fees | `fee_heads`, `fee_structures`, `fee_structure_items`, `concessions`, `invoices`, `invoice_lines`, `payments`, `receipts`, `refunds` | Invoices carry `bs_year` and `bs_month`. Amounts in paisa. Receipts never change after issue. |
| Transport | `buses`, `routes`, `stops`, `route_stops`, `transport_assignments`, `trips`, `trip_events`, `trip_points` | Trip events are boarded and dropped. Trip points are batched GPS history. |
| Communication | `announcements`, `audiences`, `notifications`, `deliveries`, `message_threads`, `messages`, `consent_forms`, `consent_responses`, `albums`, `photos` | A delivery is one notification on one channel to one person, with status |
| Records | `documents`, `certificates`, `id_cards`, `health_records`, `infirmary_visits`, `visitors`, `gate_passes` | Certificates carry a serial and a verification token |
| System | `audit_log`, `jobs`, `schedules`, `imports`, `files` | The audit log is append-only |

**Rules that hold everywhere**

- Every tenant table has `school_id`, `created_at`, `updated_at` and an RLS policy.
- Primary keys are UUIDv7, so they sort by time and can be generated offline on the phone.
- Dates are stored as AD `date`. BS is derived from the shared table, except where BS is the business concept (academic year, fee month), which gets its own columns.
- Money is `bigint` paisa. No floats anywhere near money.
- Marks, fees and attendance are never hard-deleted. They are voided with a reason, and the audit log records who did it.
- Year-scoped data (enrollments, marks, invoices) references `academic_year_id`, so last year stays readable after promotion.

## Nepal specifics

Five things make this a Nepali product rather than a translated one. Each needs a decision in code, not just in copy.

### Bikram Sambat calendar

- BS month lengths vary by year and come from published tables, not a formula.
- One `bs-calendar.json` holds month lengths per BS year. The Rust `domain` crate and the TypeScript `bs-calendar` package both read it, so web, mobile, PDFs and the API can never disagree by a day.
- The table covers at least BS 2070 to 2100. Updating it is a data change with a test that round-trips every day.
- All UI shows BS by default with AD on hover or as a secondary line. Date pickers are BS-native.
- Fee months, academic years and holidays are entered in BS.

### NEB grading and exams

- Grading follows the NEB letter grading and GPA system, stored as `grading_scales` and `grade_bands` rows, not constants. NEB has revised its rules before, so a rule change must be a data update.
- Theory and practical are graded separately where NEB requires it, and NG is computed per component.
- Basic level uses CAS with descriptive indicators in the early grades. Grade 8 adds the BLE. Grade 10 ends with SEE. Grades 11 and 12 end with the NEB board exam.
- The school submits internal and practical marks to NEB. We export them in NEB's format. Get the current template from NEB or a school's exam coordinator before building it.

### Payments

- Fonepay dynamic QR per invoice is the default, because nearly every banking app in Nepal scans Fonepay QR.
- eSewa, Khalti and ConnectIPS are offered as alternatives.
- Each school connects its own merchant account. Money goes straight to the school and never through us.
- Cash and cheque at the counter are recorded by the accountant and appear in the same ledger.

### Messaging

- SMS through Sparrow SMS or Aakash SMS, with sender IDs per school.
- Push is the main channel, since premium parents use smartphones.
- Viber and WhatsApp are both common in Nepal. Survey the first pilot schools' parents before building either.
- All templates exist in English and Nepali.

### Tax, law and receipts

- Confirm with a Nepali accountant whether school fee receipts fall under IRD billing rules or CBMS, and what receipt numbering and fields they need.
- Confirm the mandated scholarship quota for private schools and the report format the authorities expect.
- Have a lawyer review the Individual Privacy Act 2075 and any data hosting directives for how they apply to private schools and children's data.

## Security, privacy and audit

We hold children's names, photos, health notes, locations and family finances. One leak ends the company, so these rules are not optional.

**Isolation**

- RLS on every tenant table, plus a test suite that tries to read across schools with every role.
- Role scope is checked in the API on every request. Clients only hide what the API already refuses.

**Access**

- Passwords hashed with argon2. OTPs expire in 5 minutes with rate limits per phone and per IP.
- Owner, principal and accountant accounts require two-step login.
- Sessions can be listed and revoked by the user and by the school admin.
- Staff access ends the day their membership ends.

**Data protection**

- TLS everywhere. Encryption at rest for the database, backups and file storage.
- Photos, documents and PDFs are private and served through signed URLs that expire in minutes.
- Live bus location is visible only to guardians of students assigned to that bus, and only during a trip.
- Guardians consent at onboarding to how the school uses their child's data and photos. Photo consent can be withdrawn per child.

**Audit**

- Append-only audit log of who changed what, when, and the before and after values, for marks, attendance, fees, concessions, refunds, student records and permissions.
- Principals and owners can search the audit log for their school.

**Operations**

- Point-in-time recovery on Postgres, with a restore drill every quarter.
- Dependencies scanned in CI. Secrets live in a secret manager, never in the repo.
- Support staff access a school's data only through an audited impersonation flow that the school can see.
- A written incident response plan, including how and when we tell schools about a breach.

## Design system and localization

One set of tokens, three component libraries. Web, mobile and desktop look like one product because they share every colour, size and spacing value, not because they share code.

**Tokens**

- `packages/tokens/tokens.json` is the single source for colour, type scale, spacing, radius, elevation and motion durations.
- A build step compiles it into a Tailwind theme for web, a theme object for React Native, and Rust constants for GPUI.
- Each school overrides a small set of brand tokens (primary, accent, logo). Everything else stays ours, so a school's colours can never break contrast. Brand colours are checked against WCAG AA when a school sets them.
- Light and dark themes from day one.

**Components**

- Web uses Tailwind with headless primitives (Radix or React Aria) styled to our tokens.
- Mobile uses the same component names and props where the platforms allow, so a designer can spec once.
- One design file holds the components for both, named the same as in code.

**Speed rules**

- Every list over 50 rows is virtualised.
- Every frequent action has a keyboard shortcut on web.
- Attendance, fee lookup and student search respond in under 200 ms on a mid-range Android phone.
- Optimistic updates for attendance, homework and marks entry.

**Language and script**

- English and Nepali for every screen, notification and template. Office staff usually work in English. Many guardians and drivers prefer Nepali.
- Noto Sans Devanagari (or Mukta) paired with the Latin font, tested with mixed-script names.
- Numerals follow the language setting, so Nepali shows Devanagari digits. Money is formatted in the Nepali lakh-crore grouping.
- Names are stored as entered, with an optional second script field for certificates.

## Business model and pricing

Schools pay us an annual subscription per student plus a one-time onboarding fee. Parents never pay us, and we never show ads. Prices in NPR get set after we have quotes from the systems our targets use today.

| Revenue line | How it is charged | Why the school pays |
| --- | --- | --- |
| Subscription | Per enrolled student per year, one all-inclusive plan, billed yearly in advance | Every module, updates, support |
| Onboarding | One-time, scaled by school size | Data migration, report card and certificate template design, staff training on site |
| White-label app | Yearly add-on | The school's own app name and icon in the App Store and Play Store |
| Messaging | SMS and Viber/WhatsApp at cost plus margin, prepaid credits | Absence and emergency alerts reach every guardian |
| Dedicated hosting | Yearly add-on for school groups | Separate database and deployment on request |

**Pricing principles**

- One plan, no feature locks. Premium schools dislike being upsold module by module.
- A minimum annual fee per school, so small campuses still cover the support cost.
- A multi-year discount in exchange for a 2 or 3 year contract.
- Pilot schools get the first year at a deep discount in return for weekly feedback and a reference.

**What we never do**

- Charge parents convenience fees.
- Hold school money. Payments settle straight into the school's merchant account.
- Sell or share data.

## Demo school and seed data

We have no customer data yet, so we write one fictional premium school and use it for development, tests and every sales demo. It lives in `crates/seed` as a deterministic generator. The same seed always produces the same school, and staging resets to it before each demo.

**The school.** A premium school in Lalitpur with about 1,000 students from Nursery to grade 12, two sections per grade up to 10, and +2 Science and Management. It has 70 staff, 5 bus routes, and runs the BS 2083 and 2084 academic years.

| Artifact | What we write | What it proves |
| --- | --- | --- |
| Student import sheet | Our Excel template with about 1,000 rows | Import works and the template is ready for real schools |
| Guardians | Siblings, a single parent, a non-parent guardian, a guardian with children in two grades | Account linking and sibling discounts |
| Fee structure | Monthly fees by grade, +2 stream and lab fees, transport by zone, scholarships, sibling discount | Invoices, QR payments, dues |
| Grading | Current NEB scales with theory and practical rules | GPA, NG and report cards |
| Report card templates | One Typst design each for basic, secondary and +2 | The first thing a principal judges |
| Timetable | Including +2 elective blocks | Period-wise attendance and clash detection |
| Bus routes | 5 routes with real Lalitpur and Kathmandu stops and coordinates | Live tracking on real streets |
| Academic calendar | BS 2083 and 2084 with Dashain, Tihar and exam weeks | BS handling everywhere |
| Past data | One full term of attendance, marks and payments | Dashboards and trends have something to show |

**Deliberately messy records**

- Names in Devanagari, in English, and in both.
- A student who transferred in mid-year and one who left.
- A +2 student with an unusual elective combination.
- Two siblings with unpaid dues across three months.
- A teacher who teaches in both secondary and +2.
- A student with no bus stop and one with different pickup and drop stops.
- A guardian with no smartphone, reachable only by SMS.

**Simulated bus.** Record one real drive along a route with a phone GPS logger, then replay it through the driver API at real speed during demos.

**Demo script for principals (10 minutes)**

1. A teacher marks attendance for a section on a phone in about 10 seconds.
2. The guardian's phone on the table buzzes with the absence alert.
3. The guardian pays the Shrawan fee by scanning the QR. The receipt arrives and the accountant's dashboard updates.
4. The bus moves on the map and sends a "5 minutes away" alert.
5. The coordinator publishes results and a +2 report card PDF opens in the school's design.
6. The owner dashboard shows collections and dues for the month.

**Reality check.** Base grading on NEB's published rules. Ask parents we know for a real report card and fee slip from their child's school. Show the finished demo to one principal before calling it ready.

## Roadmap

Pilot schools go live on Baisakh 1, 2084, around 14 April 2027. The demo has to be ready by mid-February so principals can decide in Falgun.

```mermaid
gantt
  title Pilot schools go live on Baisakh 1, 2084
  dateFormat YYYY-MM-DD
  axisFormat %b
  Foundation                :2026-12-01, 2026-12-31
  Core modules              :2027-01-01, 2027-02-14
  Demo ready                :milestone, 2027-02-15, 0d
  Pilot contracts           :2027-02-15, 2027-03-14
  Onboard pilot schools     :2027-03-15, 2027-04-13
  Go live, Baisakh 2084     :crit, milestone, 2027-04-14, 0d
  Term 1, remaining modules :2027-04-14, 2027-07-16
  +2 intake ready           :milestone, 2027-07-17, 0d
```

Everything a school uses on day one ships for Baisakh. The rest follows during the first term and must be done before the +2 intake in Shrawan.

| Module | Ships |
| --- | --- |
| School setup, people and records, Excel import | Baisakh launch |
| Admissions, main intake | Baisakh launch |
| Attendance, day-wise and period-wise | Baisakh launch |
| Timetable | Baisakh launch |
| Homework and class diary | Baisakh launch |
| Exams, marks entry, report cards | Baisakh launch |
| Fees, QR payments, receipts, dues | Baisakh launch |
| Circulars, absence alerts, emergency broadcast | Baisakh launch |
| Transport with live tracking | Baisakh launch |
| ID cards | Baisakh launch |
| Owner and principal dashboards | Baisakh launch |
| Admissions, +2 intake | By Shrawan |
| Substitutions | By Shrawan |
| Certificates | By Shrawan |
| Safety and front office | By Shrawan |
| Student and staff leave | By Shrawan |
| Structured parent messages, PTM booking, consent slips | By Shrawan |
| Event photo gallery | By Shrawan |
| NEB internal marks export | By Shrawan |

**Gates**

- **Demo ready, 15 Feb 2027.** The demo script runs end to end on staging with the seeded school, on real phones, three times in a row without a fix.
- **Go live, Baisakh 1, 2084.** Pilot data is imported and checked by the school, staff are trained, each school's merchant account takes a real QR payment, and SMS sender IDs are approved.
- **+2 intake ready, Shrawan 1, 2084.** The +2 admission cycle, entrance results and scholarship seats work on the demo school.

## Out of scope

Each item below has a reason, and most have a condition that would bring it back.

| Item | Why not | Revisit when |
| --- | --- | --- |
| Colleges and bachelor's programs | Different academic model, different buyer | Schools are retained and asking |
| Hostel and boarding | Our target schools do not need it | A signed school requires it |
| Free-form parent-teacher chat | Teachers end up on call at night, and moderation lands on us | Never as free chat. Structured messages cover it. |
| LMS and video classes | Google Classroom and Meet already do this well | Schools ask for a Classroom sync |
| Payroll and full accounting | Statutory rules and audits, and schools already use accounting software | Never. We export to it. |
| Canteen, inventory, library | Low value per effort for the first year | Two or more schools ask |
| Biometric devices and RFID gates | Hardware variety and on-site support | A large school makes it a condition |
| AI features | Not a reason anyone buys in year one | Report card remarks, after launch |
| Desktop app | Web covers office work | A school names offline counter, printing or device needs |
| Custom roles and permissions | Fixed roles cover every school we target | A school's structure genuinely does not fit |
| Budget schools | Different price point and product | Not planned |

## Open questions and decisions

**Open questions**

- [ ] What do our target schools pay for their current systems, and what do they dislike about them?
- [ ] Do school fee receipts fall under IRD billing rules or CBMS?
- [ ] What is the mandated scholarship quota for private schools, and how is it reported?
- [ ] What is NEB's current format for internal and practical marks submission?
- [ ] Viber or WhatsApp, which do pilot school parents actually use?
- [ ] Do Fonepay, eSewa and Khalti offer a partner or platform program that lets us onboard school merchants for them?
- [ ] Does any data hosting rule require student data to stay in Nepal?
- [ ] Which two or three principals will pilot from Baisakh 2084?
- [ ] Price per student, minimum fee and onboarding fee in NPR.

**Decisions made**

| Decision | Choice | Reason |
| --- | --- | --- |
| Market | Premium private schools in Nepal, Nursery to +2 | Focused buyer, high willingness to pay |
| Curriculum | NEB only | All first targets use it |
| Hostel | Not built | Not needed by targets |
| Backend | Rust, Axum, sqlx, one service | Typst PDFs, shared domain with desktop, speed |
| Web | Next.js | One framework for admin and public admission pages |
| Mobile | One Expo app, role-based, themed per school | One codebase, white-label builds from it |
| Desktop | Rust + GPUI, deferred | Web covers office work for now |
| Database | One Postgres with RLS by school | Simplest to run at a few hundred schools |
| Dates | Stored AD, shown BS, one shared BS table | No drift between platforms |
| Grading | Scales stored as data | NEB rules change |
| Payments | Per-invoice Fonepay QR, school's own merchant account | Automatic matching, we never hold money |
| Pricing | One all-inclusive per-student plan plus onboarding | Premium schools dislike feature locks |
