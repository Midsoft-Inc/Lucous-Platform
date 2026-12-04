# Lucous

Lucous is a gamified learning platform. It has a public website that sells courses and a full LMS with dashboards for **admins, teachers, students and parents**, styled in orange, green and white with Poppins.

**Stack:** Next.js 15 (App Router) · TypeScript · MongoDB Atlas + Mongoose · JWT in httpOnly cookies · Zod · Tailwind CSS + Radix/shadcn-style primitives · Framer Motion · Recharts · FullCalendar · dnd-kit · Razorpay · Nodemailer · Cloudinary.

## What's inside

| Area | Highlights |
| --- | --- |
| **Website** | Home, course catalogue with search and filters, course pages, About/Contact, legal pages editable from Settings. |
| **Enrol and pay** | 4-step enrolment (details → email OTP → terms → pay) with Razorpay Checkout. Accounts are created automatically, with welcome and receipt emails. |
| **Student** | Distraction-free course player with a custom YouTube player, sandboxed HTML games, assignments (PDF download, upload, grades and feedback), calendar, performance and weak topics, XP, levels, streaks and badges, account page with invoices, and parent invites. |
| **Parent** | Read-only view of each linked child: courses, progress, performance, weak topics, assignments, calendar and recent activity. |
| **Teacher** | Course builder (levels and lessons with drag-and-drop; video, game and assignment lessons; topic tags), calendar events, students, grading, analytics. |
| **Admin** | Revenue and enrolment dashboard. Full management of users (any role, reset password, activate/deactivate, parent–child links), courses (assign teachers, feature, publish), enrolments, payments (refund and sync), submissions, site settings and the audit log. |

## Quick start

```bash
npm install
cp .env.example .env.local     # fill it in — see "Environment variables"
npm run seed                   # sample users, 2 courses, games, worksheets and demo activity
npm run dev                    # http://localhost:3000
```

Requires Node 18.18 or newer. On machines with little free RAM, build with a single worker: `NEXT_BUILD_CPUS=1 npm run build`.

### Seeded accounts

| Role    | Sign in with                                    | Password        |
| ------- | ----------------------------------------------- | --------------- |
| Admin   | `admin@lucous.in`                               | `Admin@12345`   |
| Teacher | `ananya.rao@lucous.in`                          | `Teacher@12345` |
| Student | `rahul.verma@example.com` (has demo activity)   | `Student@12345` |
| Student | `priya.nair@example.com` (must change password) | `Priya@48213`   |
| Parent  | username `verma.parent` + Rahul's Learner ID    | `Parent@12345`  |

The seed prints Rahul's Learner ID (e.g. `LC-2026-000001`); the parent login needs it. `npm run seed` is idempotent. `npm run seed:fresh` wipes every Lucous collection first.

## Environment variables

| Variable | Required | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | yes | Public base URL, used in emails, the sitemap and Razorpay's logo URL. |
| `MONGODB_URI` | yes | Atlas connection string (see below). |
| `JWT_SECRET` | yes | 32+ random characters (`openssl rand -base64 48`). Changing it signs everyone out. |
| `SESSION_DAYS` | no | Session lifetime (default 7). |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | yes | `rzp_test_*` for test mode, `rzp_live_*` for live mode. |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | yes | Same value as `RAZORPAY_KEY_ID`. |
| `RAZORPAY_WEBHOOK_SECRET` | yes | The secret you set on the Razorpay webhook. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | yes | Any SMTP provider. Port 465 uses TLS; 587 uses STARTTLS. |
| `STORAGE_DRIVER` | no | `cloudinary` (production) or `local` (development). Defaults to cloudinary when `CLOUDINARY_CLOUD_NAME` is set. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER` | prod | File storage. |
| `LOCAL_UPLOAD_DIR` | no | Folder for the local driver (default `.uploads`). |
| `CRON_SECRET` | yes | Protects `/api/cron/reconcile-payments`. |

Secrets are only read on the server. The only variables exposed to the browser are the two `NEXT_PUBLIC_*` values.

## MongoDB Atlas

1. Create a cluster at [cloud.mongodb.com](https://cloud.mongodb.com). An M0 free cluster is fine for testing; choose the **Mumbai (ap-south-1)** region to sit next to the Vercel functions.
2. **Database Access:** add a user with *Read and write to any database*.
3. **Network Access:** add your IP for local development. For Vercel, either allow `0.0.0.0/0` (protected by the strong password) or use the Vercel–Atlas integration.
4. **Connect → Drivers:** copy the URI, put your password in it, and add a database name: `mongodb+srv://user:pass@cluster.xxxx.mongodb.net/lucous?retryWrites=true&w=majority`.
5. Run `npm run seed`. It also builds every index (unique emails, Learner IDs, enrolments, Razorpay order IDs, TTL indexes for OTPs and rate limits).

## Email (SMTP)

Lucous sends OTP codes, welcome and receipt emails, password notices and contact-form messages, all with branded HTML templates (`lib/email/templates.ts`).

- **Gmail / Google Workspace:** enable 2-step verification, create an *App password*, then use `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`.
- **Amazon SES, Brevo, Postmark, Resend SMTP:** use the host, port and credentials they provide, and verify your sending domain (SPF/DKIM) so emails don't land in spam.
- **Local testing:** [Mailtrap](https://mailtrap.io) or [Ethereal](https://ethereal.email) catch every email without delivering it.

`EMAIL_FROM` must be an address your provider lets you send from, e.g. `"Lucous <no-reply@yourdomain.in>"`.

## Cloudinary storage

1. Create a free account at [cloudinary.com](https://cloudinary.com) and copy the cloud name, API key and API secret from the dashboard.
2. Set `STORAGE_DRIVER=cloudinary` and the `CLOUDINARY_*` variables. `CLOUDINARY_FOLDER` (default `lucous`) keeps all files under one folder.
3. Nothing else to configure. Private files (games, worksheets, submissions) are uploaded as **authenticated** assets that can only be fetched with signed URLs on the server. Avatars and thumbnails are public images.

## Scripts

| Script               | What it does                                   |
| -------------------- | ---------------------------------------------- |
| `npm run dev`        | Start the dev server                           |
| `npm run build`      | Production build (includes lint + type check)  |
| `npm run start`      | Serve the production build                     |
| `npm run typecheck`  | TypeScript only                                |
| `npm run seed`       | Idempotent seed (safe on existing data)        |
| `npm run seed:fresh` | Wipe all Lucous collections, then seed         |

## Project layout

```
app/(site)/          Public website: home, courses, enrol flow, static and legal pages
app/lms/             LMS: login, password flows and /lms/{admin,teacher,student,parent}
app/api/             Route Handlers: auth, otp, payments, cron, student, teacher, admin, parent, files
app/games/play/      Sandboxed game file server (signed, expiring URLs)
components/ui/       Design-system primitives (buttons, cards, inputs, dialogs, tabs, gamification…)
components/          Feature components: builder, player, charts, performance, grading, admin, parent…
lib/                 db, auth, API envelope, validation, OTP, email, storage, rate limiting, audit, queries
services/            Business logic: fulfilment, payments, progress, gamification, performance, game import
models/              Mongoose models with indexes
scripts/             Seed script, sample games and the worksheet PDF writer
middleware.ts        Edge JWT check and role routing (re-checked in every API route)
```

## Security model

- Sessions are HS256 JWTs in an httpOnly, `SameSite=Lax` cookie (`Secure` in production).
- `middleware.ts` checks the token signature and routes users by role. Every API route then calls `requireUser()`, which reloads the user from MongoDB and checks `isActive`, the role and `sessionVersion`. The session version goes up on a password change, reset or deactivation, which signs out every other session.
- Ownership checks everywhere:
  - Students only see their own data and enrolled courses.
  - Teachers only see their own courses and those courses' students.
  - Parents only see linked children.
  - Admins see everything.
- Every API input is validated with Zod. Every response uses `{ success, data, error }`.
- OTP, login, password, payment, contact and upload endpoints are rate-limited with a MongoDB-backed fixed window, which works across serverless instances.
- OTPs are stored as HMAC hashes. They expire after 10 minutes, allow 5 attempts and have a 60-second resend cooldown.
- Uploads are checked by size and by their actual file contents (magic bytes). Games are served only inside sandboxed iframes, from a separate URL path.
- Every important action (sign-ins, payments, grading, admin changes) is written to the audit log.

## Learning experience (LMS)

### Design
Orange, green and warm white throughout. Primary orange is `#EA580C` and accent green is `#16A34A`. The font is **Poppins**: 400 for body text and 600/700 for headings. Colour tokens are in `app/globals.css`, and dark mode has its own palette. There is one type scale: `.t-display`, `.t-h1`, `.t-h2` and `.t-h3` for the website, `.t-page` and `.t-section` for the LMS, plus `.t-lead`, `.t-eyebrow`, `.t-body` and `.t-small`. Use these classes instead of ad-hoc text sizes. Surfaces use `.surface-card` (static) or `.surface-pop` (lifts on hover). Website sections use `.section` for vertical rhythm, and sub-pages use the shared `PageHero` header. Dialogs, menus and forms animate in with a pop. The UI uses only lucide icons, never emoji. Every LMS role has a sticky **top navbar** with an animated active indicator.

### Course player (`/lms/student/learn/[courseId]`)
- **Course map** on the left. You can search lessons and topics, filter by All, To do or Marked for review, and see each module's progress. Lessons show done, current or not-started status, their type and their duration. The map can be collapsed, and becomes a drawer on mobile.
- **Content** on the right: video, game, simulation, quiz/test or assignment. There's a sticky top bar with course progress and previous/next buttons, and videos auto-advance when they end.
- **Mark for review:** flag any lesson, then filter the map to see all flagged lessons.
- **Sticky notes:** a right-hand panel of private notes in five colours. Notes can be pinned and edited. On videos, a note can be **timestamped**, and clicking the time jumps the video there. Switch between "this lesson" and "whole course". Every note is also on the **Notes** page.

### Quizzes and tests
Teachers add a **Quiz** (practice) or a **Test / Exam** lesson in the course builder, then edit it in the test editor.

| | |
| --- | --- |
| Question types | Multiple choice (one answer), multiple choice (several answers, all-or-nothing), true/false, short answer (accepted answers, ignores capitals and spacing), numeric (with ± tolerance) |
| Per question | Marks, explanation, topic tags (feed weak topics), optional image |
| Settings | Time limit, number of attempts, pass mark, negative marking, shuffled questions/options, when answers are shown (immediately / after submit / after the due date / never), open date and due date |
| Results | Average, pass rate, highest score, a per-question correct rate, and every attempt |

Students take tests in a standard exam interface:
- a question palette coloured by status (answered, not answered, not visited, marked for review, answered and marked)
- Save & next, Mark for review & next, Clear response
- a timer based on the server's clock, autosave, and auto-submit when time runs out
- a submit confirmation with a summary

Grading happens **only on the server**, and correct answers are never sent to the browser before they're released. Results feed performance, weak topics (per question topic), XP, badges, the calendar and the parent portal.

### Games and simulations
- **Game:** a scored HTML game that sends `LUCOUS_SCORE`.
- **Simulation:** an interactive HTML model that sends `LUCOUS_COMPLETE` (and optionally a challenge score). Learners can also mark it complete themselves.
- Both run in the same sandbox. The lesson dialog offers a **Download starter template** for each (`/api/teacher/templates/game` and `/api/teacher/templates/simulation`), with the messaging already wired up.
- **Built-in Lucous activities:** 8 games and 8 simulations written in React and Framer Motion (`components/activities`, listed in `lib/activities.ts`). In the lesson dialog, under **Content**, pick "Lucous game: …" or "Lucous simulation: …" instead of uploading HTML; a live preview appears there. Games run 10 rounds and save the score (6/10 completes the lesson). Simulations complete the lesson once every lab task is ticked. Every instruction can be read aloud.

### Class 1 – Maths course
`npm run seed` creates it, and so does `npm run seed:class1` on its own (`-- --reset` rebuilds it while nobody is enrolled). It has 8 chapters, and each one runs **Video → Simulation → Game → Quiz (5 MCQs) → Assignment (PDF worksheet)**. The course ends with the 20-question **Class 1 Maths Test** (30 minutes, 2 attempts). The videos are left empty. To add one, open **Courses → Class 1 – Maths → the video lesson → Edit** in the course builder and paste the YouTube link. Until then, students see "Video coming soon".

### 3D courses (Class 1 English, Class 2 Maths, Class 3 Maths, Class 3 Work Education, Class 4 Maths)

`npm run seed` creates these too, and so does `npm run seed:courses` on its own (`-- --only class-2-maths` for one course, `-- --reset` to rebuild courses nobody is enrolled in). Each chapter is **Video → 3D Simulation → 3D Game → Quiz (5 MCQs) → Assignment (PDF worksheet)**, and each course ends with a final test. Video links are left empty, just like Class 1 Maths.

The 3D activities are built with three.js, React Three Fiber and drei:
- `components/activities3d/` holds 6 game engines (lane runner, fruit catch, balloon/fish/planet shooter, conveyor sorter, block puzzle builder, island quest) and 14 simulation engines (letter cubes, word workshop, transform machine, prepositions, explorable 3D worlds, solid shapes, base-ten blocks, number-line frog, arrays and sharing, fraction cake, balance/ruler/jug, clock, symmetry, bar graph, area and perimeter).
- `lib/activities3d/` holds each course's activity content. A game's questions can be a generator, so every play gets new questions.
- Course text, quizzes, worksheets and final tests live in `scripts/lib/courses/`.
- three.js loads only when an activity opens.

## Payments (Razorpay)

### Flow
1. **Enroll stepper** (`/enroll/[courseId]`): details → email OTP → accept Terms → pay.
2. **`POST /api/payments/create-order`**: checks the OTP verification token, reads the price from MongoDB (the discount price when set), rejects users who are already enrolled, then creates the Razorpay order and a `Payment` (`created`). A recent unpaid order for the same buyer and course is reused when the buyer retries.
3. **Checkout.js** opens with the Lucous name, logo (`/logo.png`), theme `#FF6B2C` and prefilled details. Cancellations and `payment.failed` are shown with a retry button.
4. **`POST /api/payments/verify`**: does a timing-safe HMAC check of `order_id|payment_id`, confirms the amount with Razorpay (capturing if the payment is only authorised), then calls `fulfillEnrollment`.
5. **`POST /api/payments/webhook`**: the backup path. It verifies the signature over the raw body, skips duplicate event IDs, and calls the same `fulfillEnrollment`.
6. **`GET /api/cron/reconcile-payments`**: every 15 minutes, re-checks `created` orders older than 15 minutes, plus `paid` orders whose fulfilment never finished.

`fulfillEnrollment` (`services/fulfillment.ts`) is idempotent. An atomic claim flips the payment to `paid`. It then creates the student account if needed (password `FirstName@#####`, Learner ID `LC-YYYY-NNNNNN`, forced password change), upserts the enrolment, and marks the payment fulfilled. The welcome and receipt emails go out only after that, and email failures are logged without failing the payment.

### Keys
Create keys in **Razorpay Dashboard → Account & Settings → API Keys**. Test mode and live mode are chosen only by the keys you use:

```
RAZORPAY_KEY_ID=rzp_test_...          # rzp_live_... in production
RAZORPAY_KEY_SECRET=...
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_...
```

### Webhook
1. Go to **Razorpay Dashboard → Account & Settings → Webhooks → Add New Webhook**.
2. Set the URL to `https://<your-domain>/api/payments/webhook`.
3. Choose a secret and put the same value in `RAZORPAY_WEBHOOK_SECRET`.
4. Select these events: `payment.captured`, `order.paid`, `payment.failed`, `refund.processed`.

Test mode and live mode each have their own webhooks. Configure both.

### Testing webhooks locally with ngrok
```bash
npm run dev
ngrok http 3000
# copy the https forwarding URL, e.g. https://ab12-34-56.ngrok-free.app
```
Add a **test-mode** webhook pointing to `https://ab12-34-56.ngrok-free.app/api/payments/webhook`. Pay with a [Razorpay test card](https://razorpay.com/docs/payments/payments/test-card-details/) or the test UPI ID `success@razorpay`. ngrok's inspector at `http://127.0.0.1:4040` shows each delivery and our response. A `200` means it was processed, and `{"duplicate":true}` means a retry was skipped.

To exercise the webhook on its own, close the browser tab right after paying, before `/verify` runs. The webhook should still create the account and enrolment.

### Reconcile cron
`vercel.json` schedules `/api/cron/reconcile-payments` every 15 minutes, and Vercel sends `Authorization: Bearer $CRON_SECRET`. Vercel's Hobby plan only allows daily crons, so either use Pro or call the route from an external scheduler with the same header:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://<your-domain>/api/cron/reconcile-payments
```

## File storage

`lib/storage.ts` uses one of two drivers:

| Driver       | When                       | Notes                                                                                                   |
| ------------ | -------------------------- | ------------------------------------------------------------------------------------------------------- |
| `cloudinary` | Production                 | Private files are stored as `authenticated` raw assets; public images (avatars, thumbnails) are normal image uploads. |
| `local`      | Local development only     | Files are written to `LOCAL_UPLOAD_DIR` (default `./.uploads`), outside `/public`. Files are lost on Vercel. |

Private files (submissions, assignment PDFs, games) never get a public URL. They're streamed through routes that check access first:

- `/api/files/assignments/:id`: enrolled students, linked parents, the course teacher and admins.
- `/api/files/submissions/:id`: the student who submitted it, their linked parents, the course teacher and admins.
- `/games/play/:lessonId/:token/*`: games (see below).

Uploads are validated by size and by their actual file signature (magic bytes), not by filename or browser-reported type.

## HTML games

Games run in `<iframe sandbox="allow-scripts">`. Their files are also served with a CSP `sandbox allow-scripts` header, so a game gets an opaque origin even if it's opened directly. That means it has no access to Lucous cookies, storage or the page DOM.

A sandboxed frame can't send cookies with its asset requests, so the player URL includes a signed token that expires after 4 hours: `/games/play/<lessonId>/<token>/index.html`. Relative asset paths (`./game.js`, `img/sprite.png`) keep the token automatically.

**Reporting a score.** When a round ends, the game calls:

```js
window.parent.postMessage({ type: "LUCOUS_SCORE", score: 7, maxScore: 10 }, "*");
```

The player only accepts messages from its own iframe with origin `"null"` and a valid shape (`0 ≤ score ≤ maxScore`). It saves the score and awards XP only for improvement over the learner's previous best. A score of 60% or more marks the lesson complete. Games must not use `localStorage` or cookies, because the opaque origin blocks them.

`npm run seed` adds two sample games ("Mental maths sprint" and "Pattern sprint") and worksheet PDFs for the seeded assignments. It's safe to run on an existing database.

## Performance, weak topics and gamification

- **Scores** come from each game's best percentage and each assignment's latest graded mark. They roll up per lesson, per level (module), per course and per topic tag.
- **Weak topics:** topics averaging below the admin-set threshold (default 60%, in **Admin → Settings**). They're ranked lowest first, each with a "Revise now" link to the weakest lesson.
- **XP:**
  - Lessons award their XP the first time they're completed.
  - Games award XP only for beating your previous best.
  - Graded assignments award up to 30 XP, scaled by marks.
- **Levels** follow `lib/levels.ts`: 100 XP for level 2, then 50 more for each level after.
- **Streaks** count consecutive days with activity (India time).
- **Badges:** 9 badges (`services/gamification.ts`). Each one is awarded once, atomically, and unlocks with confetti.

## Deploying to Vercel

1. Push the repo to GitHub, GitLab or Bitbucket and **Import** it in Vercel. The framework preset is detected as Next.js.
2. Add every variable from the table above under **Settings → Environment Variables**. Set `NEXT_PUBLIC_APP_URL` to your production URL (e.g. `https://lucous.in`) and `STORAGE_DRIVER=cloudinary`.
3. Deploy. `vercel.json` runs functions in Mumbai (`bom1`) and schedules the payment-reconcile cron every 15 minutes.
   > **Hobby plan:** Vercel Hobby only allows daily crons, and a deployment with `*/15` fails there. Either upgrade to Pro, or change the schedule to `"0 3 * * *"` and call `/api/cron/reconcile-payments` from an external scheduler (e.g. cron-job.org) every 15 minutes with `Authorization: Bearer <CRON_SECRET>`.
4. Seed production once from your machine: `MONGODB_URI=<prod uri> npm run seed`. Then sign in as admin, **change the seeded passwords immediately**, and deactivate or delete the demo accounts you don't need.
5. In Razorpay, add the production webhook (`https://<domain>/api/payments/webhook`) with the four events listed above, then switch to `rzp_live_*` keys when you're ready to take real payments.
6. Add your custom domain in Vercel and update `NEXT_PUBLIC_APP_URL` to match.

### Go-live checklist

- [ ] Live Razorpay keys, and a live-mode webhook with the same secret as `RAZORPAY_WEBHOOK_SECRET`
- [ ] SMTP domain verified (SPF/DKIM); a test OTP email arrives in the inbox, not spam
- [ ] Seeded passwords changed or demo accounts deactivated
- [ ] Contact details and Terms, Privacy and Refund text updated in **Admin → Settings**
- [ ] Sample testimonials in `content/testimonials.ts` replaced with real, consented quotes
- [ ] Atlas network access restricted, and backups enabled for your tier

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `Missing required environment variable` | A variable from the table is empty. Restart `npm run dev` after editing `.env.local`. |
| OTP emails never arrive | Check SMTP credentials and `EMAIL_FROM`. The API returns `EMAIL_FAILED` when SMTP rejects the message. Try Mailtrap. |
| "Couldn't load the secure payment window" | An ad-blocker or network rule is blocking `checkout.razorpay.com`. |
| Paid but no enrolment | Check the webhook deliveries in Razorpay, then use **Admin → Payments → Sync**. The cron also retries automatically. |
| Game shows "link has expired" | Game links last 4 hours. Reload the lesson. |
| Build crashes with "out of memory" | `NEXT_BUILD_CPUS=1 npm run build`. |
