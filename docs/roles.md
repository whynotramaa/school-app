# What each role can do

This page lists what every role sees and does in Campus. The web app and the mobile app show the same things to the same role.

## How the apps decide what to show

Each server action in `web/src/app/app/*/actions.ts` declares the roles that may call it. `action()` in `web/src/server/action.ts` records those roles, and `account.state` returns the RPC names the signed-in role may call as `can`. The mobile app checks `useCan()("students.createStudent")` before it shows a button, so a role never sees a control the server would reject. Menus come from `NAV` in `packages/core/src/nav.ts`.

To change who can do something, change the roles on the server action. The apps follow.

## Everyone

Every role, students included, can do these things:

- Open **Home**, which shows a dashboard built for the role.
- Read notices and acknowledge them.
- Look at the school **Calendar** for holidays, exam weeks and events. Only owners, principals and coordinators can edit it.
- Browse the photo gallery.
- See and sign out of their own devices.

Every staff role can also request leave and see its own leave balance.

## Owner and principal

Owners and principals see every module. Only they can:

- Approve or decline staff leave.
- Approve or decline fee refunds.
- Send emergency notices.
- Invite staff, change a staff role, and deactivate staff.
- Add academic years and set the current year.
- Edit the school profile and staff leave types.

Only an owner can make someone an owner or a principal, and only an owner can read and export the audit log. The log records every change any role makes through the app, including approvals, QR scans, bookings and substitute classes.

## Coordinator

Coordinators run academics. Only leaders and coordinators can:

- Set up grades, sections, streams, subjects, the bell schedule, rooms, houses, terms and the calendar.
- Create exams, add subjects to them, lock marks, and publish results.
- Edit the timetable and assign substitutes.
- Assign teachers to subjects and sections.

## Teacher

Teachers see their own classes. A teacher can:

- Take attendance for their sections.
- Enter marks for the exam subjects they teach, and record continuous assessment.
- Post homework and class diary notes.
- Message guardians and open parent-teacher meeting slots.
- Decide student leave for their class.
- Issue a gate pass.
- Look up a student record by search or by scanning the student's ID card QR.

A teacher cannot add or edit students, change exam setup, or edit the timetable. Those buttons do not appear.

## Accountant

Accountants work on money. Only finance roles can:

- Generate monthly invoices, record payments, and print receipts.
- Edit fee heads, fee structures and concessions.
- Request refunds and send due reminders.
- Read and export fee reports.

An accountant can open a student record to see dues, but cannot edit it.

## Front office

The front office keeps records. Office staff can:

- Run admissions from enquiry to admission.
- Add and edit students, guardians, photos, documents and pickup people.
- Issue certificates and print ID cards.
- Log visitors, gate passes and infirmary visits.
- Publish notices, consent forms and gallery albums.
- Mark staff attendance and book parent-teacher meetings.
- Add new staff profiles.

Office staff do not see school setup or the student roll call.

## Transport manager

Transport managers run the buses. Only transport roles can:

- Add buses, routes and stops.
- Assign students to stops.
- Watch live trips and read trip reports.

## Driver

Drivers see only their trips. A driver can:

- Pick a route and start or end a pickup or drop trip. Campus shares the bus location while a trip runs.
- Scan a student's ID card QR to mark them on the bus. The first scan marks the student as boarded, and the second scan marks them as dropped. Guardians get an email each time.
- Mark students by hand from the trip list.
- Send an SOS to the principal, owner and transport manager.

## Student

Students see only their own records. A student can:

- Show a digital ID card with a QR code. The driver and the front office scan this code.
- See their timetable, homework, class diary, bus location, attendance, results and fees.
- Ask for leave with a note or photo.

## Printing

The mobile app prints receipts, certificates, report cards and ID cards through the phone's print dialog, which also saves a PDF. No document needs the web app.

## Owners and principals who also teach

An owner or principal does not take attendance, post homework, use the classroom or message guardians. Those belong to the class roles. In Staff, open the person and switch on "Also teaches classes". They keep their leader access and gain the teacher's tools for their own classes only. Owners and principals read attendance in Attendance reports.

## Classroom and chats

A teacher sees only the sections and subject channels they teach. Students see every channel of their own section. Only a coordinator oversees every class. Nobody sends personal messages to a student.

## Attendance

Roll call has two marks, present and absent. Double tap Absent to mark late. Leave is never marked by hand. It comes from an approved leave request and shows as "On approved leave".
