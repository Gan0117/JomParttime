# JomParttime
## Software Requirements Specification (SRS) & Implementation Blueprint
### Version 2.0 — Hackathon MVP Edition

**Product:** JomParttime  
**Tagline:** Your Work. Your Word. Your Reputation.  
**Product Positioning:** LinkedIn for Part-Timers in Malaysia  
**AI Technology Partner:** YTL AI Labs — ILMU AI API  
**Document Type:** Software Requirements Specification & Technical Implementation Blueprint  
**Version:** 2.0  
**Development Timeline:** 4-Day Hackathon MVP Sprint  
**Target Market:** Malaysian University Students, Part-Time Workers, Event Crew, Employers and Person-in-Charge (PIC)  
**Architecture:** Next.js Modular Monolith  
**Document Status:** Development-Ready Specification

---

# TABLE OF CONTENTS

1. Executive Summary
2. Product Vision & Objectives
3. Problem Statement
4. Target Users & Stakeholders
5. Product Scope & Prioritisation
6. Core Product Workflows
7. System Modules & Features
8. Functional Requirements
9. Business Rules & System Logic
10. AI Architecture — ILMU AI Integration
11. AI Extraction Schemas & Prompt Contracts
12. System Architecture & Technology Stack
13. Database Design & Prisma Schema
14. API Specification & Endpoint Contracts
15. User Interface & Experience Requirements
16. Attendance, Verification & Evidence Management
17. Reviews & Public Work Passport
18. Automated Conflict-Free Shift Calendar
19. Security, Privacy & Data Protection
20. Non-Functional Requirements
21. Error Handling & Edge Cases
22. Testing & Quality Assurance
23. Deployment & Environment Configuration
24. Four-Day Development Roadmap
25. Pilot Testing & Evaluation Strategy
26. Future Development & Scalability
27. Implementation Instructions for Antigravity, Claude Code & Codex

---

# 1. EXECUTIVE SUMMARY

## 1.1 Product Overview

JomParttime is an AI-powered part-time employment platform designed to transform how Malaysian students and part-time workers discover jobs, manage work commitments, verify attendance, and build credible professional reputations.

Inspired by the professional networking and reputation-building concept of LinkedIn, JomParttime extends beyond traditional job marketplaces.

It connects three important aspects of the part-time employment ecosystem:

1. **Job Discovery:** A centralised marketplace where workers discover and apply for part-time opportunities.
2. **Work Accountability:** A unified system for managing commitments, schedules, attendance, and employer verification.
3. **Professional Reputation:** A portable and shareable work profile that records verified work experience, completed shifts, working hours, and mutual reviews.

Unlike conventional job portals, JomParttime recognises that Malaysian part-time workers frequently receive job opportunities through informal channels such as WhatsApp groups, Telegram communities, and direct messages from event organisers.

These commitments often remain disconnected from formal employment platforms.

JomParttime addresses this problem through its AI-powered commitment extraction engine, powered at runtime by YTL AI Labs' ILMU AI API.

Workers can submit messy, multilingual job conversations, allowing ILMU AI to extract relevant employment information and transform it into structured commitments.

For example:

> "esok 10am-6pm Mid Valley confirm ah, RM13/hr, black tee"

ILMU AI interprets the message and extracts:

- Job date: Tomorrow
- Start time: 10:00 AM
- End time: 6:00 PM
- Venue: Mid Valley
- Pay rate: RM13/hour
- Dress code: Black T-shirt
- Commitment status: Requires worker confirmation

The resulting commitment is incorporated into the worker's unified calendar after the required confirmation.

The platform also introduces compulsory timestamped attendance photographs for both check-in and check-out, bidirectional post-shift reviews, and a shareable JomParttime Public Work Passport.

The objective is to convert informal part-time employment experiences into structured, verifiable professional records.

## 1.2 Core Value Proposition

| Stakeholder | Value Delivered |
|---|---|
| Workers | Discover jobs, organise commitments, verify experience and build a professional reputation |
| Employers | Publish vacancies, manage applications, verify attendance and review workers |
| PIC / Event Organisers | Coordinate workers, monitor shift attendance and confirm completed work |
| Universities | Provide students with more transparent part-time employment opportunities |
| Malaysian Gig Economy | Improve trust, transparency and accountability across informal employment channels |

## 1.3 Core Product Philosophy

JomParttime operates on five principles:

**1. Discover Anywhere**

Workers should not need to abandon WhatsApp, Telegram or existing recruitment communities to participate in the platform.

**2. AI-Assisted, Human-Controlled**

AI extracts and organises information, but workers and employers retain control over important employment decisions.

**3. Evidence-Based Accountability**

Attendance and work history should rely on objective evidence and human verification instead of automatic punishment algorithms.

**4. Reputation Through Verified Experience**

A worker's professional reputation should be built from completed shifts, verified hours and mutual feedback.

**5. Accessible Malaysian Experience**

The system must accommodate English, Bahasa Melayu, Manglish and Chinese code-switching commonly used in Malaysian communication.

## 1.4 MVP Success Criteria

The four-day MVP is considered successful when:

- A worker can register and complete their profile.
- A worker can upload a ComCard or resume and receive AI-assisted profile extraction.
- An employer can publish a part-time job.
- Workers can discover and apply for available jobs.
- Workers can capture external job commitments through text or pasted chat messages.
- ILMU AI can extract structured employment information.
- Approved commitments appear in the worker's unified calendar.
- The calendar detects overlapping commitments.
- Workers can complete mandatory check-in and check-out photo verification.
- PICs can review attendance records.
- Workers and PICs can submit post-shift reviews.
- Verified work records contribute to a shareable Public Work Passport.

---

# 2. PRODUCT VISION & OBJECTIVES

## 2.1 Vision

To become Malaysia's trusted professional identity and networking platform for part-time workers.

JomParttime aims to ensure that every legitimate part-time work experience can contribute towards a worker's long-term professional reputation.

## 2.2 Mission

To make part-time employment more organised, transparent and trustworthy through AI-assisted job discovery, commitment management and verified work experiences.

## 2.3 Strategic Objectives

| Objective | Description |
|---|---|
| Centralised Job Discovery | Connect students and employers through a unified marketplace |
| Intelligent Commitment Capture | Convert informal job conversations into structured schedules |
| Professional Worker Profiles | Digitise worker ComCards and employment experience |
| Attendance Transparency | Establish timestamped visual attendance evidence |
| Mutual Accountability | Introduce fair two-way worker-employer reviews |
| Portable Reputation | Allow workers to share their verified employment history |
| Scheduling Intelligence | Prevent conflicting employment commitments |

## 2.4 Product Differentiation

Traditional job platforms generally focus on job advertisements, applications and recruitment.

JomParttime focuses on the entire employment lifecycle:

```text
DISCOVER
   |
   v
APPLY
   |
   v
GET CONFIRMED
   |
   v
MANAGE COMMITMENTS
   |
   v
PREPARE FOR WORK
   |
   v
CHECK-IN
   |
   v
COMPLETE SHIFT
   |
   v
CHECK-OUT
   |
   v
MUTUAL REVIEW
   |
   v
VERIFIED WORK PASSPORT
```

The platform's primary differentiator is its ability to convert informal employment commitments into structured, verifiable work records.

---

# 3. PROBLEM STATEMENT

## 3.1 Fragmented Job Discovery

Malaysian students frequently discover part-time opportunities through:

- WhatsApp groups.
- Telegram recruitment channels.
- Instagram stories.
- University communities.
- Direct messages from recruiters.
- Personal recommendations.

This fragmented environment creates difficulties in identifying legitimate opportunities and tracking applications.

## 3.2 Unstructured Job Commitments

Workers often receive shift details through informal conversations.

Important information may be distributed across multiple messages:

- Work date.
- Reporting time.
- Venue.
- Salary.
- Dress code.
- Reporting instructions.
- PIC contact information.

Workers may forget important instructions or overlook schedule changes.

## 3.3 Absence of Unified Scheduling

Workers frequently accept jobs from multiple employers without a centralised scheduling system.

Consequently:

- Overlapping shifts may occur.
- Travel time between venues may be overlooked.
- Last-minute schedule changes may go unnoticed.
- Workers may forget previously accepted commitments.

## 3.4 Limited Attendance Transparency

Employers may depend on manual attendance sheets, messaging confirmations or verbal reports.

This creates difficulties when verifying:

- Actual check-in times.
- Actual check-out times.
- Attendance evidence.
- Completed working hours.

## 3.5 Lack of Portable Work Reputation

Part-time workers frequently accumulate valuable experience across multiple employers.

However, these experiences are rarely consolidated into a structured professional profile.

Workers may struggle to demonstrate:

- Previous event experience.
- Completed shifts.
- Verified working hours.
- Employer endorsements.
- Reliability and professionalism.

## 3.6 Absence of Mutual Accountability

Traditional feedback processes frequently prioritise employer evaluations.

Workers also need a structured mechanism to evaluate employers based on:

- Accuracy of job descriptions.
- Clarity of reporting instructions.
- Payment experience.
- Overall communication.

JomParttime introduces bidirectional reviews to improve transparency for both parties.

---

# 4. TARGET USERS & STAKEHOLDERS

## 4.1 Primary User Personas

### A. Worker

Typical users include:

- University students.
- Freelancers.
- Event crew.
- Promoters.
- Brand ambassadors.
- Retail assistants.
- Temporary hospitality staff.

Primary needs:

- Discover part-time opportunities.
- Maintain a professional ComCard.
- Apply for suitable shifts.
- Capture external commitments.
- Avoid scheduling conflicts.
- Verify attendance.
- Build professional credibility.

### B. Employer

Employers may include:

- Event management companies.
- Recruitment agencies.
- Retail businesses.
- Restaurants.
- Exhibition organisers.
- Promotional agencies.

Primary needs:

- Publish job vacancies.
- Review applications.
- Select suitable workers.
- Manage worker information.
- Monitor attendance.
- Collect feedback.

### C. Person-in-Charge (PIC)

PICs are responsible for coordinating workers at specific venues or events.

Primary needs:

- View assigned workers.
- Monitor attendance.
- Verify check-in and check-out records.
- Confirm shift completion.
- Submit worker reviews.

## 4.2 Role-Based Access Control

| Capability | Worker | Employer | PIC |
|---|---:|---:|---:|
| Create personal profile | Yes | Yes | Limited |
| Upload ComCard | Yes | No | No |
| Browse jobs | Yes | Optional | No |
| Publish jobs | No | Yes | No |
| Apply for jobs | Yes | No | No |
| Review applications | No | Yes | Assigned jobs |
| Manage attendance | Own records | Yes | Assigned jobs |
| Verify attendance | No | Yes | Assigned jobs |
| Submit worker review | No | Yes | Assigned jobs |
| Submit employer review | Yes | No | No |
| View public passport | Yes | Yes | Yes |

A PIC may be an employer-authorised account or an authorised representative associated with an employer.

For the MVP, PIC access should be restricted to assigned jobs and attendance verification.

---

# 5. PRODUCT SCOPE & PRIORITISATION

## 5.1 MVP Scope

The four-day MVP focuses on delivering one complete, testable employment lifecycle.

### P0 — Mandatory MVP Features

1. Authentication and role-based onboarding.
2. Worker profile creation.
3. ComCard / resume upload.
4. ILMU AI ComCard extraction.
5. Employer profile creation.
6. Job marketplace.
7. Job creation and management.
8. Job applications.
9. External commitment capture.
10. ILMU AI job extraction.
11. Worker commitment confirmation.
12. Conflict-free calendar.
13. Mandatory check-in live camera photo.
14. Mandatory check-out live camera photo.
15. Server-generated evidence watermark.
16. PIC attendance verification.
17. Bidirectional post-shift reviews.
18. Public Work Passport.
19. Basic job and attendance dashboard.

### P1 — Important Enhancements

1. Google Calendar integration.
2. `.ics` calendar export.
3. Advanced job filtering.
4. AI-powered job recommendations.
5. Enhanced employer analytics.
6. Notification preferences.
7. Advanced passport customisation.
8. Additional profile verification.

### P2 — Future Features

1. Native Android and iOS applications.
2. Automated payroll integrations.
3. Advanced AI worker matching.
4. University career office integrations.
5. Advanced employer analytics.
6. Multi-branch enterprise management.
7. Advanced workforce planning.

## 5.2 Explicit MVP Exclusions

To protect the four-day delivery timeline, the following are excluded:

- Redis.
- Background worker queues.
- Separate OCR microservices.
- Complex microservice architecture.
- Enterprise administrative dashboards.
- Automated FFK penalty points.
- Automatic account suspension.
- Automated reputation punishment.
- Complex multi-tier dispute arbitration.
- Full payroll processing.
- Real-time messaging infrastructure.
- Native mobile applications.
- Blockchain-based credentials.

The MVP should prioritise a working, demonstrable and reliable core product over architectural complexity.

---

# 6. CORE PRODUCT WORKFLOWS

## 6.1 Workflow A — Worker Registration & Onboarding

**Objective:** Create a professional worker profile with AI-assisted information extraction.

```text
Worker Opens JomParttime
          |
          v
      Register
          |
          v
   Select Worker Role
          |
          v
  Enter Basic Information
          |
          v
 Upload ComCard / Resume
          |
          v
      ILMU AI
          |
          v
 Parse Worker Information
          |
          v
  Generate Structured Profile
          |
          v
 Worker Reviews Extracted Data
          |
          v
 Worker Edits / Confirms Details
          |
          v
     Save Profile
          |
          v
    Worker Dashboard
```

### ComCard Definition

In Malaysia's part-time, event and promotional staffing industry, a ComCard (Composite Card) refers to a worker's personal talent and profile card.

It is NOT a job advertisement.

A typical ComCard may contain:

- Full name.
- Profile photograph.
- Additional portfolio photographs.
- Height.
- Weight.
- Languages.
- Previous event experience.
- Promotional experience.
- Skills.
- Personal introduction.
- Contact details.

### AI Processing

1. Worker uploads a ComCard or resume.
2. The backend validates the file.
3. The document is provided to ILMU AI through the server-side AI integration.
4. ILMU AI extracts relevant worker information.
5. Structured JSON is returned.
6. The system maps extracted information to `WorkerProfile`.
7. Worker reviews and corrects the extracted information.
8. Only worker-confirmed information is saved as the official profile.

**Important:** AI extraction must never silently overwrite existing worker information.

### Profile Confirmation

All extracted information should be editable.

Sensitive or potentially inaccurate fields, including height and weight, must require explicit worker confirmation before being saved or displayed.

---

## 6.2 Workflow B — External Job Commitment Capture

**Objective:** Convert informal WhatsApp and Telegram conversations into structured work commitments.

```text
Worker Receives Job Offer
          |
          v
 WhatsApp / Telegram / DM
          |
          v
 Copy Relevant Messages
          |
          v
 Open JomParttime Bot
          |
          v
 Paste Message / Upload Screenshot
          |
          v
      ILMU AI
          |
          v
 Extract Job Information
          |
          v
 Generate Structured Preview
          |
          v
 Worker Reviews Information
          |
          v
  Confirm / Edit / Reject
          |
          v
 Calendar Conflict Detection
          |
          v
 Add Commitment to Calendar
          |
          v
   Reminder Generation
```

### Example Input

```text
esok 10am-6pm Mid Valley confirm ah,
RM13/hr, black tee, report at main entrance
```

### Expected Extracted Information

```json
{
  "jobTitle": "Event Crew",
  "date": "2026-12-05",
  "startTime": "10:00",
  "endTime": "18:00",
  "venue": "Mid Valley",
  "hourlyRate": 13,
  "currency": "MYR",
  "dressCode": "Black T-shirt",
  "reportingInstructions": "Report at main entrance",
  "source": "EXTERNAL_CHAT",
  "commitmentStatus": "PENDING_CONFIRMATION"
}
```

The date above is illustrative and must be resolved relative to the message's actual capture timestamp and Malaysian timezone.

### Important Rules

- AI must distinguish job offers from confirmed commitments.
- An invitation must not automatically become an accepted job.
- Workers must review and confirm extracted commitments.
- Ambiguous dates must trigger clarification.
- Missing salary information must remain null.
- Schedule changes must be compared with existing commitments.
- The original source text should be retained securely for traceability.

---

## 6.3 Workflow C — Marketplace Job Discovery & Application

```text
Worker Dashboard
       |
       v
 Browse Marketplace
       |
       v
 Search / Filter Jobs
       |
       v
 View Job Details
       |
       v
 View Pay / Venue / Shift
       |
       v
 Check Calendar Availability
       |
       v
 Submit Application
       |
       v
 Application Status: PENDING
       |
       v
 Employer Reviews Application
       |
       v
 Accept / Reject
       |
       v
 Worker Receives Notification
       |
       v
 Accepted Job Added to Calendar
```

An accepted marketplace job becomes an approved calendar commitment.

The system must perform conflict detection before acceptance or commitment finalisation.

---

## 6.4 Workflow D — Employer Job Posting

```text
Employer Login
      |
      v
 Employer Dashboard
      |
      v
 Create Job
      |
      v
 Enter Job Information
      |
      v
 Validate Required Fields
      |
      v
 Publish Job
      |
      v
 Marketplace Listing
      |
      v
 Receive Applications
      |
      v
 Review Worker Profiles
      |
      v
 Accept / Reject Applicants
      |
      v
 Confirm Selected Workers
```

Employers should be able to view a worker's ComCard and relevant public work history before selecting applicants.

---

## 6.5 Workflow E — Automated Conflict-Free Shift Calendar

```text
Marketplace Approved Shifts
             |
             v
External Chat Commitments
             |
             v
Worker-Confirmed AI Extraction
             |
             v
 Unified Commitment Records
             |
             v
  Calendar Conflict Engine
             |
       +-----+------+
       |            |
       v            v
   No Conflict   Conflict
       |            |
       v            v
 Add to Calendar  Show Warning
       |            |
       v            v
 Generate Reminder
       |
       v
 Export .ics / Google Calendar
```

The calendar must distinguish:

- Approved marketplace commitments.
- Worker-confirmed external commitments.
- Pending external commitments.
- Cancelled commitments.
- Completed shifts.

Only approved or worker-confirmed commitments should be treated as final commitments.

Pending external commitments may be displayed as provisional events and must not silently become confirmed employment.

---

## 6.6 Workflow F — Shift Attendance & Verification

**P0 mandatory workflow.**

```text
Worker Opens Confirmed Shift
             |
             v
      Check-In Screen
             |
             v
 Request Camera Permission
             |
             v
 Capture Live Camera Photo
             |
             v
 Capture GPS Coordinates
             |
             v
 Send Evidence to Backend
             |
             v
 Server Validates Request
             |
             v
 Generate Server Timestamp
             |
             v
 Burn Evidence Watermark
             |
             v
 Save Original + Watermarked Image
             |
             v
 Attendance Status: CHECKED_IN
             |
             v
       Complete Shift
             |
             v
      Check-Out Screen
             |
             v
 Capture New Live Camera Photo
             |
             v
 Capture GPS Coordinates
             |
             v
 Server Generates Timestamp
             |
             v
 Burn Check-Out Watermark
             |
             v
 Attendance Status: CHECKED_OUT
             |
             v
 PIC Reviews Evidence
             |
             v
 Verify / Flag for Review
             |
             v
 Calculate Verified Hours
```

Check-in and check-out must be separate attendance events with separate evidence.

A check-in photograph cannot be reused for check-out.

---

## 6.7 Workflow G — Bidirectional Post-Shift Reviews

**P0 mandatory workflow.**

```text
Worker Checks Out
        |
        v
 Shift Completion Recorded
        |
        v
 Review Flow Unlocked
        |
        +-----------------------+
        |                       |
        v                       v
Worker Reviews PIC        PIC Reviews Worker
        |                       |
        v                       v
1-5 Star Rating           1-5 Star Rating
        |                       |
        v                       v
Endorsement Tags          Endorsement Tags
        |                       |
        v                       v
Short Comment             Short Comment
        |                       |
        +-----------+-----------+
                    |
                    v
             Save Reviews
                    |
                    v
        Aggregate Verified Data
                    |
                    v
          Update Public Passport
```

Each party may submit one review per completed shift.

The review system must support independent submissions.

Neither party should need to submit a review before the other party can submit theirs.

---

## 6.8 Workflow H — Public Work Passport

```text
Verified Worker Profile
         |
         v
Completed Shifts
         |
         v
Verified Attendance Hours
         |
         v
Published Mutual Reviews
         |
         v
Employer Endorsements
         |
         v
Aggregate Reputation Data
         |
         v
JomParttime Public Passport
         |
         v
Generate Shareable URL
```

The passport serves as a portable professional identity for part-time workers.

It should provide a concise overview of:

- Worker identity.
- Skills.
- Languages.
- Profile photograph.
- Verified completed shifts.
- Verified working hours.
- Average review rating.
- Number of published reviews.
- Employer endorsements.
- Previous work experience.

Private contact information and sensitive personal attributes must not be publicly exposed by default.

---

# 7. SYSTEM MODULES & FEATURES

## Module 1 — Authentication & User Management

Features:

- Email registration.
- Login and logout.
- Password hashing through the authentication solution.
- Role-based access control.
- Worker onboarding.
- Employer onboarding.
- Session management.
- Account profile management.

## Module 2 — Worker Profile & ComCard Intelligence

Features:

- Worker profile creation.
- ComCard upload.
- Resume upload.
- Profile photograph.
- Portfolio photographs.
- Languages.
- Skills.
- Height and weight fields where voluntarily provided.
- Previous employment experience.
- AI-assisted information extraction.
- Manual profile correction.

ILMU AI parses the worker's personal ComCard/resume and helps populate the worker profile.

It must never interpret a worker ComCard as a job vacancy.

## Module 3 — Job Marketplace

Features:

- Job listing.
- Job details.
- Search.
- Location filtering.
- Job category filtering.
- Pay-rate filtering.
- Date filtering.
- Job application.
- Application management.
- Employer job management.

## Module 4 — JomParttime Bot / Job Capture Engine

Features:

- Paste WhatsApp messages.
- Paste Telegram messages.
- Upload supported screenshots.
- Submit informal job offers.
- ILMU AI extraction.
- Schedule change detection.
- Dress-code extraction.
- Reporting instruction extraction.
- Commitment preview.
- Worker confirmation.
- Source tracking.

## Module 5 — Conflict-Free Shift Calendar

Features:

- Marketplace shift integration.
- External commitment integration.
- Conflict detection.
- Shift status.
- Calendar view.
- Shift details.
- `.ics` export.
- Google Calendar integration where configured.
- Reminder generation.

## Module 6 — Attendance & PIC Verification

Features:

- Live check-in photo.
- Live check-out photo.
- Mandatory GPS capture where permission is granted.
- Server timestamp.
- Venue information.
- Worker name watermark.
- Evidence hashing.
- PIC verification.
- Attendance status.
- Verified hours calculation.

## Module 7 — Mutual Review & Reputation

Features:

- Worker-to-PIC reviews.
- PIC-to-worker reviews.
- Star ratings.
- Quick endorsement tags.
- Text comments.
- Review aggregation.
- Public reputation metrics.

## Module 8 — Public Work Passport

Features:

- Public profile URL.
- Shareable worker profile.
- Verified completed shifts.
- Verified working hours.
- Aggregated ratings.
- Endorsement tags.
- Privacy controls.
- Passport visibility settings.

---

# 8. FUNCTIONAL REQUIREMENTS

Priority definitions:

- **P0:** Mandatory for the four-day MVP.
- **P1:** Important enhancement; implement if time permits.
- **P2:** Future development.

## FR-01 — Authentication & Onboarding

| ID | Requirement | Priority |
|---|---|---|
| FR-01.1 | The system shall allow users to register using email and password. | P0 |
| FR-01.2 | The system shall allow users to log in and log out. | P0 |
| FR-01.3 | The system shall support Worker and Employer roles. | P0 |
| FR-01.4 | The system shall enforce role-based access permissions. | P0 |
| FR-01.5 | The system shall allow users to update their basic profile. | P0 |
| FR-01.6 | The system should support password recovery. | P1 |
| FR-01.7 | The system should support email verification. | P1 |

**Acceptance Criteria:**

- Unauthenticated users cannot access protected dashboard routes.
- Workers cannot publish jobs.
- Employers cannot submit worker applications.
- Users cannot access another user's private profile data.

## FR-02 — Worker Profile & ComCard

| ID | Requirement | Priority |
|---|---|---|
| FR-02.1 | The system shall allow workers to create a professional profile. | P0 |
| FR-02.2 | The system shall allow workers to upload a ComCard or resume. | P0 |
| FR-02.3 | The system shall send supported ComCard/resume content to ILMU AI for extraction. | P0 |
| FR-02.4 | The system shall extract worker name, skills, languages and experience where available. | P0 |
| FR-02.5 | The system shall support optional height and weight extraction. | P0 |
| FR-02.6 | The system shall display extracted information for worker review. | P0 |
| FR-02.7 | The system shall require worker confirmation before updating official profile fields. | P0 |
| FR-02.8 | The system should support multiple portfolio photographs. | P1 |
| FR-02.9 | The system should support editable experience descriptions. | P1 |

**Acceptance Criteria:**

- A ComCard must be classified as a worker document.
- The extraction output must follow the worker profile schema.
- The system must not create a job listing from a ComCard.
- Failed extraction must not prevent manual profile completion.
- Existing profile information must not be silently overwritten.

## FR-03 — Job Marketplace

| ID | Requirement | Priority |
|---|---|---|
| FR-03.1 | Employers shall be able to create job listings. | P0 |
| FR-03.2 | Employers shall be able to edit their own job listings. | P0 |
| FR-03.3 | Employers shall be able to close job listings. | P0 |
| FR-03.4 | Workers shall be able to browse active job listings. | P0 |
| FR-03.5 | Workers shall be able to view complete job information. | P0 |
| FR-03.6 | Workers shall be able to apply for available jobs. | P0 |
| FR-03.7 | Employers shall be able to view applications for their jobs. | P0 |
| FR-03.8 | Employers shall be able to accept or reject applications. | P0 |
| FR-03.9 | The system shall notify workers when application status changes. | P1 |
| FR-03.10 | The system should support advanced search filters. | P1 |

**Acceptance Criteria:**

- Only the job owner can modify or close their listing.
- A worker cannot apply twice for the same job.
- Closed jobs cannot receive new applications.
- Only authorised employers can change application status.

## FR-04 — External Job Capture

| ID | Requirement | Priority |
|---|---|---|
| FR-04.1 | Workers shall be able to paste external job messages. | P0 |
| FR-04.2 | Workers shall be able to upload supported screenshots. | P0 |
| FR-04.3 | The system shall use ILMU AI to extract employment information. | P0 |
| FR-04.4 | The system shall extract dates and working hours. | P0 |
| FR-04.5 | The system shall extract venue and location information. | P0 |
| FR-04.6 | The system shall extract pay rates where available. | P0 |
| FR-04.7 | The system shall extract dress codes and reporting instructions. | P0 |
| FR-04.8 | The system shall detect potential schedule changes. | P0 |
| FR-04.9 | The system shall allow workers to edit extracted information. | P0 |
| FR-04.10 | The system shall require worker confirmation before finalising commitments. | P0 |
| FR-04.11 | The system should retain source references for extracted information. | P1 |
| FR-04.12 | The system should support additional document formats. | P1 |

**Acceptance Criteria:**

- Invalid or incomplete dates must be flagged.
- Missing values must remain null.
- AI must distinguish an offer from a confirmed commitment.
- The original message must not be modified.
- A schedule change must be linked to the relevant existing commitment where identifiable.

## FR-05 — Conflict-Free Shift Calendar

| ID | Requirement | Priority |
|---|---|---|
| FR-05.1 | The system shall display approved marketplace shifts. | P0 |
| FR-05.2 | The system shall display worker-confirmed external commitments. | P0 |
| FR-05.3 | The system shall detect overlapping shift times. | P0 |
| FR-05.4 | The system shall warn workers about conflicting commitments. | P0 |
| FR-05.5 | The system shall support pending and confirmed commitment states. | P0 |
| FR-05.6 | The system shall support commitment cancellation and rescheduling. | P0 |
| FR-05.7 | The system should support `.ics` export. | P1 |
| FR-05.8 | The system should support Google Calendar sync. | P1 |
| FR-05.9 | The system should display travel-time warnings between venues. | P2 |

**Acceptance Criteria:**

- Approved marketplace shifts must appear in the calendar.
- Confirmed external commitments must appear in the calendar.
- Overlapping commitments must be identified.
- The system must not silently delete existing commitments.
- Pending commitments must be visibly distinguished.

## FR-06 — Attendance Verification

| ID | Requirement | Priority |
|---|---|---|
| FR-06.1 | Workers shall check in using a newly captured live camera photograph. | P0 |
| FR-06.2 | Workers shall check out using a separate newly captured live camera photograph. | P0 |
| FR-06.3 | The attendance workflow shall request live device camera access. | P0 |
| FR-06.4 | The system shall not provide a normal gallery-upload fallback for attendance photographs. | P0 |
| FR-06.5 | The backend shall generate a server-verified timestamp. | P0 |
| FR-06.6 | The system shall capture GPS coordinates where permission is available. | P0 |
| FR-06.7 | The system shall apply a watermark containing the worker name. | P0 |
| FR-06.8 | The system shall apply a watermark containing server-verified time. | P0 |
| FR-06.9 | The system shall apply a watermark containing GPS coordinates or venue name. | P0 |
| FR-06.10 | The system shall retain evidence integrity metadata. | P0 |
| FR-06.11 | PICs shall be able to inspect attendance evidence. | P0 |
| FR-06.12 | PICs shall be able to verify or flag attendance records. | P0 |
| FR-06.13 | The system shall calculate verified working hours. | P0 |
| FR-06.14 | The system should provide evidence download capability for authorised users. | P1 |

**Acceptance Criteria:**

- Check-in cannot be completed without a new attendance photograph.
- Check-out cannot be completed without a new attendance photograph.
- Each attendance event must have its own evidence record.
- Timestamps must originate from the server, not the client device.
- The server must apply the final watermark.
- Failed camera permission must not silently switch to gallery upload.
- GPS failure must be recorded as unavailable, not treated as proof of misconduct.
- PICs must be able to flag evidence for manual review.

## FR-07 — Bidirectional Post-Shift Reviews

| ID | Requirement | Priority |
|---|---|---|
| FR-07.1 | The system shall unlock reviews after check-out. | P0 |
| FR-07.2 | Workers shall be able to review the PIC/employer. | P0 |
| FR-07.3 | PICs shall be able to review workers. | P0 |
| FR-07.4 | Reviews shall support a 1–5 star rating. | P0 |
| FR-07.5 | Reviews shall support predefined endorsement tags. | P0 |
| FR-07.6 | Reviews shall support short text comments. | P0 |
| FR-07.7 | Each party shall submit no more than one review per shift. | P0 |
| FR-07.8 | The system shall aggregate published reviews. | P0 |
| FR-07.9 | The system shall update the worker's Public Work Passport. | P0 |
| FR-07.10 | The system should support review reporting. | P1 |
| FR-07.11 | The system should support review moderation. | P1 |

**PIC-to-Worker Endorsement Tags:**

- `Punctual`
- `Zero FFK`
- `Proactive`
- `Professional`
- `Good Communication`
- `Team Player`
- `Fast Learner`
- `Reliable`

**Worker-to-PIC / Employer Endorsement Tags:**

- `Prompt Payment`
- `Clear Briefing`
- `Accurate Job Info`
- `Professional`
- `Responsive PIC`
- `Organised Event`
- `Fair Treatment`

**Acceptance Criteria:**

- Reviews must belong to a completed shift.
- Ratings must be between 1 and 5.
- Endorsement tags must be selected from the supported list.
- Reviews must be associated with their author and recipient.
- One party's review must not block the other party's submission.
- Only eligible reviews should contribute to public aggregate metrics.

## FR-08 — Public Work Passport

| ID | Requirement | Priority |
|---|---|---|
| FR-08.1 | The system shall generate a unique public passport token. | P0 |
| FR-08.2 | Workers shall be able to share their passport URL. | P0 |
| FR-08.3 | The passport shall display verified completed shifts. | P0 |
| FR-08.4 | The passport shall display verified working hours. | P0 |
| FR-08.5 | The passport shall display aggregate review ratings. | P0 |
| FR-08.6 | The passport shall display eligible endorsement tags. | P0 |
| FR-08.7 | The passport shall respect worker visibility settings. | P0 |
| FR-08.8 | Workers should be able to customise public profile sections. | P1 |

**Acceptance Criteria:**

- Passport data must be calculated from persisted records.
- Unverified attendance must not be represented as verified experience.
- Private contact information must not be exposed.
- The public token must not reveal internal database IDs.
- Disabling public visibility must prevent public access.

## FR-09 — Employer & PIC Management

| ID | Requirement | Priority |
|---|---|---|
| FR-09.1 | Employers shall create business profiles. | P0 |
| FR-09.2 | Employers shall manage their job listings. | P0 |
| FR-09.3 | Employers shall view job applications. | P0 |
| FR-09.4 | Employers shall access attendance for their jobs. | P0 |
| FR-09.5 | Employers/PICs shall verify assigned attendance records. | P0 |
| FR-09.6 | Employers/PICs shall submit worker reviews. | P0 |
| FR-09.7 | Employers should support multiple PIC assignments. | P1 |

## FR-10 — Notifications

| ID | Requirement | Priority |
|---|---|---|
| FR-10.1 | The system shall display application status notifications. | P0 |
| FR-10.2 | The system shall display shift reminders. | P0 |
| FR-10.3 | The system shall display schedule conflict warnings. | P0 |
| FR-10.4 | The system shall display attendance status changes. | P0 |
| FR-10.5 | The system should support email notifications. | P1 |
| FR-10.6 | The system should support browser push notifications. | P2 |

For the MVP, notifications may use persisted in-app notification records and client-side polling rather than introducing a queue infrastructure.

---

# 9. BUSINESS RULES & SYSTEM LOGIC

## 9.1 General Business Rules

| Rule ID | Description |
|---|---|
| BR-001 | Every user must have one primary account role. |
| BR-002 | A worker may maintain one active WorkerProfile. |
| BR-003 | An employer may maintain one active EmployerProfile. |
| BR-004 | A ComCard is a worker's personal profile document, not a job advertisement. |
| BR-005 | ILMU AI extraction must not silently overwrite confirmed profile information. |
| BR-006 | All marketplace jobs must have an authorised employer owner. |
| BR-007 | A worker cannot submit duplicate applications for the same job. |
| BR-008 | Accepted marketplace applications create approved shift commitments. |
| BR-009 | External job captures require worker confirmation before becoming confirmed commitments. |
| BR-010 | All dates and times must use the Malaysia timezone (`Asia/Kuala_Lumpur`) for product display and interpretation. |
| BR-011 | Missing AI-extracted fields must remain null. |
| BR-012 | AI-generated information must be editable before confirmation. |

## 9.2 Commitment Status

Supported statuses:

```text
PENDING_CONFIRMATION
CONFIRMED
CONFLICTED
CANCELLED
COMPLETED
```

Status transitions:

```text
PENDING_CONFIRMATION
       |
       +----> CONFIRMED
       |
       +----> CANCELLED

CONFIRMED
       |
       +----> CONFLICTED
       |
       +----> CANCELLED
       |
       +----> COMPLETED

CONFLICTED
       |
       +----> CONFIRMED
       |
       +----> CANCELLED
```

A conflict is a scheduling condition, not an automatic account penalty.

## 9.3 Application Status

```text
PENDING
ACCEPTED
REJECTED
WITHDRAWN
```

Only the employer that owns the job may accept or reject applications.

## 9.4 Attendance Rules

1. Every attendance record belongs to one application and one shift.
2. A shift requires a separate check-in event and check-out event.
3. Each event requires a newly captured photograph.
4. Server time is authoritative.
5. Client time may be retained only as supplementary metadata.
6. GPS coordinates are captured where permission is granted.
7. Venue information may be displayed alongside GPS data.
8. The server applies the final evidence watermark.
9. Original evidence must be retained securely for integrity comparison.
10. PIC verification must be explicit.
11. Working hours are calculated from server-verified attendance timestamps.
12. Manual corrections must record the responsible authorised user and reason.

### Attendance Status

```text
NOT_STARTED
    |
    v
CHECKED_IN
    |
    v
CHECKED_OUT
    |
    v
VERIFIED
```

Additional review state:

```text
FLAGGED_FOR_REVIEW
```

A flagged record must not automatically result in an account penalty.

## 9.5 No Automated FFK Punishment

JomParttime explicitly removes:

- Automated FFK penalty point deductions.
- Automatic reputation deductions for missed check-ins.
- Algorithmic account suspensions.
- Automatic account bans.
- Automatic worker blacklisting.
- Automatic negative reviews.

The system must distinguish between:

- A confirmed no-show.
- A forgotten check-in.
- A device malfunction.
- GPS permission failure.
- Network connectivity failure.
- An incomplete attendance record.
- A legitimate schedule change.

These situations must not be treated as equivalent.

A missed check-in does not independently prove that a worker failed to attend.

### Human-in-the-Loop Accountability

The system relies on:

1. Timestamped attendance evidence.
2. PIC verification.
3. Mutual post-shift reviews.
4. Objective completed-shift records.
5. Human review of disputed information.

Any account restriction for legitimate platform abuse must follow an explicit, documented human-reviewed process. It must never be triggered by an automated FFK score.

## 9.6 Review Rules

- Reviews become available after check-out.
- Reviews are linked to a specific shift.
- Both parties may independently review each other.
- Each party can submit one review per shift.
- Ratings must be integers from 1 to 5.
- Comments must respect configured length limits.
- Endorsements must use predefined tags.
- Public aggregates must exclude deleted, invalid or ineligible reviews.
- The system must not automatically translate a review into a punitive account action.

## 9.7 Calendar Conflict Algorithm

Two commitments overlap when:

```text
A.startTime < B.endTime
AND
B.startTime < A.endTime
```

A commitment conflict exists when:

```text
overlap(A, B) = TRUE
```

The MVP should also support a configurable buffer warning.

Example:

```text
Shift A:
10:00 AM - 2:00 PM

Shift B:
1:00 PM - 6:00 PM

Result:
CONFLICT
```

Adjacent shifts:

```text
Shift A:
10:00 AM - 2:00 PM

Shift B:
2:00 PM - 6:00 PM

Result:
NO DIRECT OVERLAP
```

Travel time may be considered as a future enhancement.

The system must not automatically cancel either shift.

## 9.8 Working Hours Calculation

```text
Gross Duration =
Check-Out Timestamp - Check-In Timestamp
```

```text
Verified Hours =
Gross Duration - Approved Unpaid Break Duration
```

The MVP must not assume unpaid breaks unless explicitly recorded.

All calculations must use server timestamps.

The calculated duration should be marked as pending PIC verification until the attendance record is verified.

---

# 10. AI ARCHITECTURE — ILMU AI INTEGRATION

## 10.1 AI Strategy

JomParttime uses YTL AI Labs' ILMU AI API as its primary runtime AI provider.

The AI layer is designed around Malaysian multilingual employment communication.

The system should handle:

- English.
- Bahasa Melayu.
- Manglish.
- Chinese.
- English-Bahasa Melayu code-switching.
- English-Chinese code-switching.
- Informal abbreviations.
- Malaysian colloquial expressions.

Examples:

```text
"esok 10am-6pm Mid Valley confirm ah"

"Tomorrow kerja event at KLCC,
RM150, wear black shirt."

"星期六要去Sunway做event，
早上9点到，晚上7点结束。"

"Can come tmr? Need 5 promoter,
RM15/hour, report at main entrance."
```

## 10.2 AI Responsibilities

ILMU AI handles four primary responsibilities.

### A. ComCard / Resume Parsing

Input:

- Worker ComCard.
- Worker resume.
- Supported document content.

Output:

- Name.
- Skills.
- Languages.
- Experience.
- Height and weight, if explicitly present.
- Profile introduction.
- Portfolio information.

### B. External Job Extraction

Input:

- Pasted WhatsApp messages.
- Pasted Telegram messages.
- Supported screenshots.

Output:

- Job title.
- Date.
- Start time.
- End time.
- Venue.
- Pay rate.
- Dress code.
- Reporting instructions.
- Contact information, when provided.
- Commitment status recommendation.

### C. Schedule Change Detection

Input:

- Existing commitment.
- New incoming message.

Output:

- Whether the message appears to modify an existing shift.
- Previous information.
- Proposed new information.
- Changed fields.
- Confidence and supporting evidence.
- Clarification requirement.

### D. Clarification Assistance

When important information is ambiguous, the AI should generate a concise clarification request.

Examples:

- "Which date do you mean by tomorrow?"
- "Is RM150 the total payment or hourly rate?"
- "Has the PIC confirmed your shift?"
- "Does the new time replace the original schedule?"

## 10.3 AI Processing Philosophy

```text
User Input
    |
    v
Backend Validation
    |
    v
ILMU AI API
    |
    v
Structured Extraction
    |
    v
Schema Validation
    |
    v
Business Rule Validation
    |
    v
Conflict Detection
    |
    v
Human Confirmation
    |
    v
Persist Structured Data
```

ILMU AI is responsible for language understanding and information extraction.

Deterministic backend logic remains responsible for:

- Authentication.
- Permissions.
- Date validation.
- Conflict detection.
- Attendance calculations.
- Review eligibility.
- Reputation aggregation.
- Database persistence.

AI must never independently approve an application, create verified attendance or publish a worker's unconfirmed information.

## 10.4 Runtime Integration Requirements

- API keys must remain server-side.
- All requests must pass through a central AI service module.
- API calls must have configurable timeouts.
- Responses must be validated against expected JSON schemas.
- Invalid responses must produce recoverable errors.
- Provider errors must not corrupt existing data.
- Sensitive data should be minimised before external transmission.
- AI output must be treated as untrusted input.
- Provider/model configuration must be environment-driven.

Do not assume that a particular model identifier, vision capability, file-upload format or JSON response mode is enabled in the account.

The implementation team must verify the actual ILMU API endpoint, model identifier, authentication method and supported request format against the supplied YTL AI Labs API documentation and credentials.

---

# 11. AI EXTRACTION SCHEMAS & PROMPT CONTRACTS

## 11.1 General AI Response Contract

All AI extraction endpoints should return structured JSON.

Example:

```json
{
  "success": true,
  "task": "job_extraction",
  "data": {},
  "warnings": [],
  "requiresConfirmation": true
}
```

The backend must validate the response before using it.

## 11.2 ComCard Extraction Schema

```json
{
  "documentType": "WORKER_COMCARD",
  "fullName": null,
  "headline": null,
  "languages": [],
  "skills": [],
  "heightCm": null,
  "weightKg": null,
  "experience": [
    {
      "role": null,
      "eventName": null,
      "description": null,
      "year": null
    }
  ],
  "introduction": null,
  "portfolioReferences": [],
  "confidence": 0.0,
  "requiresUserConfirmation": true
}
```

### ComCard Extraction Rules

- Never infer missing height or weight.
- Never invent employment experience.
- Never assume a photograph contains verified identity information.
- Never treat a ComCard as a job advertisement.
- Preserve missing fields as null.
- Require worker confirmation.

## 11.3 External Job Extraction Schema

```json
{
  "documentType": "EXTERNAL_JOB_COMMITMENT",
  "jobTitle": null,
  "companyName": null,
  "jobDate": null,
  "startTime": null,
  "endTime": null,
  "venue": null,
  "address": null,
  "hourlyRate": null,
  "totalPayment": null,
  "currency": "MYR",
  "dressCode": null,
  "reportingInstructions": null,
  "requiredSkills": [],
  "contactPerson": null,
  "contactInformation": null,
  "sourceLanguage": [],
  "commitmentStatus": "PENDING_CONFIRMATION",
  "missingFields": [],
  "ambiguities": [],
  "confidence": 0.0,
  "requiresUserConfirmation": true
}
```

### Important Extraction Rules

1. Do not invent missing information.
2. Distinguish hourly pay from total payment.
3. Preserve Malaysian Ringgit as MYR.
4. Resolve relative dates using the message timestamp and Malaysia timezone.
5. Ask for clarification when date or time cannot be resolved.
6. Preserve the original text for evidence.
7. Never assume that receiving a job offer means accepting it.

## 11.4 Schedule Change Detection Schema

```json
{
  "changeDetected": true,
  "matchedCommitmentId": null,
  "changedFields": [
    {
      "field": "startTime",
      "oldValue": "10:00",
      "newValue": "11:00",
      "evidence": "Start at 11am instead."
    }
  ],
  "changeType": "RESCHEDULE",
  "confidence": 0.92,
  "requiresConfirmation": true
}
```

Supported change types:

- `RESCHEDULE`
- `CANCELLATION`
- `VENUE_CHANGE`
- `PAY_CHANGE`
- `INSTRUCTION_CHANGE`
- `NO_CHANGE`
- `UNKNOWN`

The system must not automatically overwrite a confirmed commitment without worker confirmation.

## 11.5 Prompt Template — ComCard Parsing

```text
SYSTEM:

You are the JomParttime Worker Profile Extraction Assistant.

Your task is to extract structured worker information
from Malaysian ComCards and resumes.

IMPORTANT:

A ComCard is a worker's personal talent/profile card.
It is NOT a job advertisement.

Understand English, Bahasa Melayu, Manglish and Chinese.

Extract only information explicitly present in the document.

Do not invent missing information.

Do not infer height, weight, languages or experience.

Return valid JSON matching the required schema.

All extracted information requires worker confirmation.
```

## 11.6 Prompt Template — External Job Extraction

```text
SYSTEM:

You are the JomParttime Job Extraction Assistant.

Your task is to understand informal Malaysian
part-time employment conversations.

Understand:
- English
- Bahasa Melayu
- Manglish
- Chinese
- Mixed-language messages

Extract:
- Job title
- Date
- Start time
- End time
- Venue
- Pay rate
- Dress code
- Reporting instructions
- Employer information

Understand Malaysian expressions and informal language.

Distinguish:
- Job invitation
- Job offer
- Confirmed commitment
- Schedule change
- Cancellation

Do not assume a worker has accepted a job.

Never invent missing information.

Return structured JSON only.

Set requiresUserConfirmation to true.
```

## 11.7 AI Fallback Behaviour

If ILMU AI is unavailable:

- Display a clear error.
- Preserve the user's original input.
- Allow manual job entry.
- Allow manual ComCard profile completion.
- Never discard an existing commitment.
- Never create a false successful extraction response.

---

# 12. SYSTEM ARCHITECTURE & TECHNOLOGY STACK

## 12.1 Architecture Decision

JomParttime adopts a modular monolith architecture.

All core business logic runs within one Next.js application.

This architecture is selected because:

- The MVP has a four-day development deadline.
- The initial user population is small.
- A single deployment simplifies testing.
- Shared TypeScript types reduce integration problems.
- Prisma provides a consistent database access layer.
- AI integration can be isolated behind service modules.
- Future modular extraction remains possible.

## 12.2 Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | Next.js App Router | Web application |
| Language | TypeScript | Type safety |
| Styling | Tailwind CSS | Responsive styling |
| UI Components | shadcn/ui | Reusable UI |
| Database | PostgreSQL | Persistent data |
| Database Hosting | Supabase | Managed PostgreSQL |
| ORM | Prisma | Database access |
| AI Provider | YTL AI Labs ILMU API | Multilingual AI |
| Authentication | Auth.js or Supabase Auth | User authentication |
| File Storage | Supabase Storage | ComCards and attendance evidence |
| Validation | Zod | Request and AI response validation |
| Calendar | Calendar UI + ICS generation | Shift management |
| Deployment | Vercel + Supabase | MVP hosting |

Choose one authentication implementation during setup. Do not implement Auth.js and Supabase Auth simultaneously.

For the fastest MVP, Supabase Auth is a practical option when using Supabase PostgreSQL and Storage.

## 12.3 High-Level Architecture

```text
                 JomParttime Web App
                         |
                         v
                Next.js App Router
                         |
          +--------------+--------------+
          |              |              |
          v              v              v
      Frontend       API Routes     Server Actions
          |              |              |
          +--------------+--------------+
                         |
                         v
                 Business Logic Layer
                         |
       +-----------------+------------------+
       |                 |                  |
       v                 v                  v
  Auth Service       Job Service       Calendar Service
       |                 |                  |
       v                 v                  v
  User Service      Application       Conflict Engine
       |
       +--------------------+
       |                    |
       v                    v
   ILMU AI Service      Attendance Service
       |                    |
       v                    v
   ILMU AI API          Evidence Storage
                            |
                            v
                      Review Service
                            |
                            v
                      Passport Service
                            |
                            v
                      Prisma ORM
                            |
                            v
                     PostgreSQL
                         Supabase
```

## 12.4 Recommended Project Structure

```text
jomparttime/
│
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   └── register/
│   │
│   ├── (dashboard)/
│   │   ├── dashboard/
│   │   ├── marketplace/
│   │   ├── calendar/
│   │   ├── applications/
│   │   ├── attendance/
│   │   ├── reviews/
│   │   ├── passport/
│   │   ├── profile/
│   │   └── employer/
│   │
│   ├── bot/
│   │   └── page.tsx
│   │
│   ├── passport/
│   │   └── public/
│   │       └── [token]/
│   │           └── page.tsx
│   │
│   ├── api/
│   │   ├── ai/
│   │   │   ├── comcard/
│   │   │   ├── job-extraction/
│   │   │   └── change-detection/
│   │   │
│   │   ├── jobs/
│   │   ├── applications/
│   │   ├── captures/
│   │   ├── attendance/
│   │   ├── reviews/
│   │   ├── calendar/
│   │   └── passport/
│   │
│   ├── layout.tsx
│   └── page.tsx
│
├── components/
│   ├── ui/
│   ├── layout/
│   ├── marketplace/
│   ├── calendar/
│   ├── attendance/
│   ├── profile/
│   ├── reviews/
│   └── passport/
│
├── lib/
│   ├── prisma.ts
│   ├── auth.ts
│   ├── validations/
│   ├── permissions/
│   ├── services/
│   │   ├── ilmu.service.ts
│   │   ├── comcard.service.ts
│   │   ├── job.service.ts
│   │   ├── calendar.service.ts
│   │   ├── attendance.service.ts
│   │   ├── review.service.ts
│   │   └── passport.service.ts
│   │
│   ├── utils/
│   └── constants/
│
├── prisma/
│   └── schema.prisma
│
├── public/
│
├── types/
│
├── tests/
│
├── .env.example
├── package.json
├── tsconfig.json
└── README.md
```

---

# 13. DATABASE DESIGN & PRISMA SCHEMA

## 13.1 Database Design Principles

The MVP database should use eight cohesive Prisma models:

1. `User`
2. `WorkerProfile`
3. `EmployerProfile`
4. `Job`
5. `Application`
6. `JobCapture`
7. `Attendance`
8. `Review`

The schema should avoid unnecessary entities while preserving clear ownership and relationships.

Use PostgreSQL enums for controlled statuses.

Use JSON fields only for genuinely flexible structures, not as a substitute for relational modelling.

## 13.2 Entity Relationship Overview

```text
                 USER
                  |
       +----------+-----------+
       |                      |
       v                      v
 WORKER PROFILE         EMPLOYER PROFILE
       |                      |
       |                      |
       v                      v
 JOB CAPTURE              JOB
       |                      |
       |                      v
       |                 APPLICATION
       |                      |
       |                      v
       |                  ATTENDANCE
       |                      |
       +----------------------+
                              |
                              v
                            REVIEW
```

Relationships:

- One User may have one WorkerProfile.
- One User may have one EmployerProfile.
- One EmployerProfile may own multiple Jobs.
- One Job may receive multiple Applications.
- One WorkerProfile may submit multiple Applications.
- One WorkerProfile may own multiple JobCaptures.
- One Application may have one Attendance record.
- One completed shift may have two Review records: worker-to-employer and employer-to-worker.

## 13.3 Prisma Schema

The following schema is the proposed MVP data model.

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
}

enum UserRole {
  WORKER
  EMPLOYER
}

enum JobStatus {
  DRAFT
  OPEN
  CLOSED
  CANCELLED
}

enum ApplicationStatus {
  PENDING
  ACCEPTED
  REJECTED
  WITHDRAWN
}

enum JobCaptureSource {
  WHATSAPP
  TELEGRAM
  OTHER
}

enum CommitmentStatus {
  PENDING_CONFIRMATION
  CONFIRMED
  CONFLICTED
  CANCELLED
  COMPLETED
}

enum AttendanceStatus {
  NOT_STARTED
  CHECKED_IN
  CHECKED_OUT
  VERIFIED
  FLAGGED_FOR_REVIEW
}

enum AttendanceEventType {
  CHECK_IN
  CHECK_OUT
}

enum AttendanceVerificationStatus {
  PENDING
  VERIFIED
  FLAGGED
}

enum ReviewDirection {
  WORKER_TO_EMPLOYER
  EMPLOYER_TO_WORKER
}

model User {
  id            String   @id @default(cuid())
  email         String   @unique
  passwordHash  String?
  fullName      String
  role          UserRole
  avatarUrl     String?
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  workerProfile   WorkerProfile?
  employerProfile EmployerProfile?

  @@index([role])
}

model WorkerProfile {
  id              String   @id @default(cuid())
  userId          String   @unique
  headline        String?
  bio             String?
  phone           String?
  languages       String[] @default([])
  skills          String[] @default([])
  heightCm        Float?
  weightKg        Float?
  comCardUrl      String?
  resumeUrl       String?
  portfolioUrls   String[] @default([])
  passportToken   String?  @unique
  isPassportPublic Boolean  @default(true)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  user         User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  applications Application[]
  jobCaptures  JobCapture[]
  attendance   Attendance[]
  reviews      Review[]      @relation("WorkerReviews")

  @@index([isPassportPublic])
}

model EmployerProfile {
  id          String   @id @default(cuid())
  userId      String   @unique
  companyName String
  description String?
  industry    String?
  phone       String?
  website     String?
  logoUrl     String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  user    User   @relation(fields: [userId], references: [id], onDelete: Cascade)
  jobs    Job[]
  reviews Review[] @relation("EmployerReviews")
}

model Job {
  id             String    @id @default(cuid())
  employerId     String
  title          String
  description    String
  category       String?
  venue          String
  address        String?
  latitude       Float?
  longitude      Float?
  startAt        DateTime
  endAt          DateTime
  hourlyRate     Decimal?  @db.Decimal(10, 2)
  totalPayment   Decimal?  @db.Decimal(10, 2)
  currency       String    @default("MYR")
  requiredWorkers Int      @default(1)
  dressCode      String?
  instructions   String?
  status         JobStatus @default(DRAFT)
  createdAt      DateTime  @default(now())
  updatedAt      DateTime  @updatedAt

  employer     EmployerProfile @relation(fields: [employerId], references: [id], onDelete: Cascade)
  applications Application[]

  @@index([employerId])
  @@index([status])
  @@index([startAt, endAt])
  @@index([category])
}

model Application {
  id          String            @id @default(cuid())
  jobId       String
  workerId    String
  status      ApplicationStatus @default(PENDING)
  appliedAt   DateTime          @default(now())
  updatedAt   DateTime          @updatedAt

  job        Job           @relation(fields: [jobId], references: [id], onDelete: Cascade)
  worker     WorkerProfile @relation(fields: [workerId], references: [id], onDelete: Cascade)
  attendance Attendance?
  reviews    Review[]

  @@unique([jobId, workerId])
  @@index([jobId, status])
  @@index([workerId, status])
}

model JobCapture {
  id                   String           @id @default(cuid())
  workerId             String
  source               JobCaptureSource
  originalText         String?
  sourceImageUrl       String?
  extractedData        Json
  commitmentStatus     CommitmentStatus @default(PENDING_CONFIRMATION)
  matchedApplicationId String?
  jobTitle             String?
  companyName          String?
  venue                String?
  startAt              DateTime?
  endAt                DateTime?
  hourlyRate           Decimal?         @db.Decimal(10, 2)
  dressCode            String?
  reportingInstructions String?
  createdAt            DateTime         @default(now())
  updatedAt            DateTime         @updatedAt

  worker WorkerProfile @relation(fields: [workerId], references: [id], onDelete: Cascade)

  @@index([workerId, commitmentStatus])
  @@index([startAt, endAt])
}

model Attendance {
  id                 String                        @id @default(cuid())
  applicationId      String                        @unique
  workerId           String
  status             AttendanceStatus              @default(NOT_STARTED)
  checkInAt          DateTime?
  checkOutAt         DateTime?
  checkInImageUrl    String?
  checkOutImageUrl   String?
  checkInOriginalUrl String?
  checkOutOriginalUrl String?
  checkInLatitude    Float?
  checkInLongitude   Float?
  checkOutLatitude   Float?
  checkOutLongitude  Float?
  checkInVenue       String?
  checkOutVenue      String?
  checkInImageHash   String?
  checkOutImageHash  String?
  verifiedHours      Decimal?                      @db.Decimal(8, 2)
  verificationStatus AttendanceVerificationStatus @default(PENDING)
  verifiedByUserId   String?
  verifiedAt         DateTime?
  verificationNote   String?
  createdAt          DateTime                      @default(now())
  updatedAt          DateTime                      @updatedAt

  application Application  @relation(fields: [applicationId], references: [id], onDelete: Cascade)
  worker      WorkerProfile @relation(fields: [workerId], references: [id], onDelete: Cascade)
  reviews     Review[]

  @@index([workerId])
  @@index([status])
  @@index([verificationStatus])
}

model Review {
  id           String         @id @default(cuid())
  attendanceId String
  applicationId String
  authorUserId String
  workerId     String
  employerId   String
  direction    ReviewDirection
  rating       Int
  tags         String[]       @default([])
  comment      String?
  isPublished  Boolean        @default(true)
  createdAt    DateTime       @default(now())
  updatedAt    DateTime       @updatedAt

  attendance Attendance @relation(fields: [attendanceId], references: [id], onDelete: Cascade)
  application Application @relation(fields: [applicationId], references: [id], onDelete: Cascade)
  worker WorkerProfile @relation("WorkerReviews", fields: [workerId], references: [id], onDelete: Cascade)
  employer EmployerProfile @relation("EmployerReviews", fields: [employerId], references: [id], onDelete: Cascade)

  @@unique([attendanceId, direction])
  @@index([workerId, isPublished])
  @@index([employerId, isPublished])
  @@index([attendanceId])
}
```

## 13.4 Important Schema Implementation Notes

### Attendance Evidence

The `Attendance` model stores both original and watermarked image references.

The original image should be immutable after upload.

The watermarked image is the presentation copy.

The image hash should be generated by the server using SHA-256 after receiving the original evidence.

The hash helps detect changes to stored evidence but does not independently prove that a photograph depicts a genuine live event.

### PIC Verification

The MVP stores `verifiedByUserId` as an actor identifier.

The backend must verify that the actor is authorised to verify the corresponding job.

For future versions, PIC assignment should become a dedicated relational model.

For the four-day MVP, one authorised employer representative may perform verification.

### Review Integrity

The database enforces:

```prisma
@@unique([attendanceId, direction])
```

This prevents duplicate reviews for the same direction and attendance record.

Additional application-level validation must ensure:

- `rating` is between 1 and 5.
- The review author is eligible.
- The attendance belongs to the specified application.
- The reviewer corresponds to the correct direction.
- The attendance has reached the required completion state.

### Database-Level Validation

Where practical, add PostgreSQL CHECK constraints through Prisma migrations:

```sql
ALTER TABLE "Review"
ADD CONSTRAINT "review_rating_range"
CHECK ("rating" >= 1 AND "rating" <= 5);
```

Also enforce:

```sql
ALTER TABLE "Job"
ADD CONSTRAINT "job_valid_time_range"
CHECK ("endAt" > "startAt");
```

```sql
ALTER TABLE "JobCapture"
ADD CONSTRAINT "capture_valid_time_range"
CHECK (
  "startAt" IS NULL
  OR "endAt" IS NULL
  OR "endAt" > "startAt"
);
```

## 13.5 Public Passport Aggregation

Passport information should be calculated from verified records.

Recommended calculations:

```text
Completed Shifts =
Count of eligible completed and verified attendances
```

```text
Verified Hours =
Sum of verifiedHours from eligible attendances
```

```text
Average Rating =
Sum of eligible published ratings
/
Number of eligible published ratings
```

```text
Punctual Endorsements =
Count of eligible published reviews
containing the "Punctual" tag
```

For the MVP, these calculations may be performed through Prisma queries.

Do not store duplicate aggregate counters unless there is a clear performance requirement.

---

# 14. API SPECIFICATION & ENDPOINT CONTRACTS

## 14.1 API Conventions

Base path:

```text
/api
```

General requirements:

- JSON request and response formats.
- Authenticated routes must validate sessions.
- All inputs must be validated using Zod.
- All ownership checks must occur server-side.
- Errors must use consistent response structures.
- Database mutations must be performed through server-side services.
- API keys must never be exposed to the browser.

Standard success response:

```json
{
  "success": true,
  "data": {}
}
```

Standard error response:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request."
  }
}
```

## 14.2 Authentication Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Authenticate user |
| POST | `/api/auth/logout` | End session |
| GET | `/api/auth/session` | Get current session |

These routes may be implemented through the selected authentication provider.

## 14.3 Worker Profile Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/profile/worker` | Get worker profile |
| PUT | `/api/profile/worker` | Update worker profile |
| POST | `/api/profile/worker/comcard` | Upload ComCard |
| POST | `/api/ai/comcard` | Extract ComCard information |

Example ComCard extraction request:

```http
POST /api/ai/comcard
Content-Type: multipart/form-data
```

Response:

```json
{
  "success": true,
  "data": {
    "documentType": "WORKER_COMCARD",
    "fullName": "Example Worker",
    "languages": ["English", "Bahasa Melayu"],
    "skills": ["Event Crew", "Promoter"],
    "heightCm": null,
    "weightKg": null,
    "confidence": 0.94,
    "requiresUserConfirmation": true
  }
}
```

## 14.4 Employer Profile Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/profile/employer` | Get employer profile |
| PUT | `/api/profile/employer` | Update employer profile |

## 14.5 Marketplace Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/jobs` | Browse jobs |
| POST | `/api/jobs` | Create job |
| GET | `/api/jobs/:id` | Get job details |
| PUT | `/api/jobs/:id` | Update job |
| DELETE | `/api/jobs/:id` | Close/remove job |
| POST | `/api/jobs/:id/apply` | Apply for job |
| GET | `/api/jobs/:id/applications` | View applications |
| PATCH | `/api/applications/:id/status` | Accept/reject application |
| GET | `/api/applications/my` | View worker applications |

## 14.6 External Job Capture Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/captures` | Create external capture |
| GET | `/api/captures` | List worker captures |
| GET | `/api/captures/:id` | View capture |
| POST | `/api/captures/:id/extract` | Run ILMU extraction |
| PATCH | `/api/captures/:id/confirm` | Confirm extracted commitment |
| PATCH | `/api/captures/:id` | Edit captured information |
| PATCH | `/api/captures/:id/cancel` | Cancel commitment |
| POST | `/api/ai/job-extraction` | Extract job information |
| POST | `/api/ai/change-detection` | Detect schedule changes |

## 14.7 Calendar Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/calendar` | Retrieve unified calendar |
| POST | `/api/calendar/check-conflict` | Check schedule conflict |
| GET | `/api/calendar/export` | Export `.ics` file |
| GET | `/api/calendar/google/connect` | Begin Google Calendar connection |
| GET | `/api/calendar/google/callback` | Complete OAuth callback |
| POST | `/api/calendar/google/sync` | Synchronise calendar |

Google Calendar endpoints are P1 and require appropriate OAuth configuration.

## 14.8 Attendance Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/attendance/:applicationId` | Get attendance |
| POST | `/api/attendance/:applicationId/check-in` | Submit check-in evidence |
| POST | `/api/attendance/:applicationId/check-out` | Submit check-out evidence |
| PATCH | `/api/attendance/:id/verify` | PIC verification |
| PATCH | `/api/attendance/:id/flag` | Flag evidence for review |

### Check-In Request

```http
POST /api/attendance/:applicationId/check-in
Content-Type: multipart/form-data
```

Fields:

```text
photo: File
latitude: number
longitude: number
venue: string
clientCapturedAt: ISO timestamp (optional)
```

The client timestamp is supplementary and must not be authoritative.

### Check-In Response

```json
{
  "success": true,
  "data": {
    "attendanceId": "attendance_123",
    "status": "CHECKED_IN",
    "serverTimestamp": "2026-12-04T10:00:00.000Z",
    "watermarkedImageUrl": "https://storage.example/checkin.jpg",
    "evidenceHash": "sha256-hash"
  }
}
```

The check-out endpoint follows the same evidence requirements but records a separate event.

## 14.9 Review Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/reviews/eligibility/:attendanceId` | Check review eligibility |
| POST | `/api/reviews` | Submit review |
| GET | `/api/reviews/worker/:workerId` | Get eligible worker reviews |
| GET | `/api/reviews/employer/:employerId` | Get employer reviews |

Example request:

```json
{
  "attendanceId": "attendance_123",
  "direction": "EMPLOYER_TO_WORKER",
  "rating": 5,
  "tags": [
    "Punctual",
    "Proactive",
    "Professional"
  ],
  "comment": "Excellent teamwork and communication."
}
```

The backend must derive the authenticated author from the session rather than trusting an arbitrary client-supplied author ID.

## 14.10 Public Passport Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/passport/me` | Get own passport |
| PATCH | `/api/passport/settings` | Update passport visibility |
| GET | `/api/passport/public/:token` | Retrieve public passport |

Example response:

```json
{
  "success": true,
  "data": {
    "worker": {
      "name": "Example Worker",
      "headline": "Part-Time Event Crew",
      "skills": [
        "Event Crew",
        "Promoter"
      ],
      "languages": [
        "English",
        "Bahasa Melayu"
      ]
    },
    "reputation": {
      "averageRating": 4.8,
      "totalReviews": 12,
      "completedShifts": 20,
      "verifiedHours": 156.5
    },
    "endorsements": [
      {
        "tag": "Punctual",
        "count": 10
      },
      {
        "tag": "Proactive",
        "count": 8
      }
    ]
  }
}
```

The public endpoint must return only information approved for public display.

---

# 15. USER INTERFACE & EXPERIENCE REQUIREMENTS

## 15.1 Design Direction

JomParttime should feel like a modern professional networking platform rather than a traditional classified advertisement website.

Design characteristics:

- Clean and modern interface.
- Mobile-first responsive layout.
- Professional typography.
- Clear information hierarchy.
- Minimal navigation complexity.
- Friendly Malaysian tone.
- Strong visual distinction between confirmed and pending information.

Recommended design direction:

- Primary: Deep navy or professional blue.
- Accent: Vibrant orange or teal.
- Background: Neutral white/light grey.
- Cards: Rounded corners.
- Typography: Inter or a similar modern sans-serif.

## 15.2 Worker Navigation

Recommended navigation:

```text
Home
Jobs
My Calendar
JomParttime Bot
Attendance
My Passport
Profile
```

## 15.3 Employer Navigation

```text
Dashboard
My Jobs
Applications
Attendance
Reviews
Company Profile
```

## 15.4 Required MVP Screens

| Screen | Priority |
|---|---|
| Landing Page | P0 |
| Registration / Login | P0 |
| Worker Onboarding | P0 |
| ComCard Upload | P0 |
| Worker Dashboard | P0 |
| Marketplace | P0 |
| Job Details | P0 |
| Application Management | P0 |
| JomParttime Bot | P0 |
| Calendar | P0 |
| Check-In / Check-Out | P0 |
| PIC Attendance Verification | P0 |
| Mutual Review Screen | P0 |
| Public Work Passport | P0 |
| Employer Dashboard | P0 |
| Google Calendar Integration | P1 |

## 15.5 Worker Dashboard

The dashboard should display:

- Welcome message.
- Upcoming shifts.
- Pending applications.
- Confirmed commitments.
- Calendar conflict alerts.
- Attendance reminders.
- Verified completed hours.
- Public passport completion status.

## 15.6 Employer Dashboard

The dashboard should display:

- Active jobs.
- Total applications.
- Selected workers.
- Upcoming shifts.
- Pending attendance verification.
- Recent worker reviews.

---

# 16. ATTENDANCE, VERIFICATION & EVIDENCE MANAGEMENT

## 16.1 Mandatory Live Photo Verification

Both check-in and check-out require separate live camera captures.

This is a P0 requirement and cannot be omitted from the MVP.

The attendance interface should use the device camera with the rear-facing camera preferred.

Example:

```tsx
<input
  type="file"
  accept="image/*"
  capture="environment"
  required
/>
```

However, the HTML `capture` attribute is only a browser/device capture hint. It does not guarantee that every browser will block gallery selection.

Therefore, the implementation should use a live camera stream through `navigator.mediaDevices.getUserMedia()` where supported, with a dedicated capture interface and no normal file-picker fallback.

Example:

```tsx
const stream = await navigator.mediaDevices.getUserMedia({
  video: {
    facingMode: { ideal: "environment" }
  },
  audio: false
});
```

The captured frame should be submitted as a new image file to the backend.

If camera access is unavailable or permission is denied:

- The attendance submission must remain incomplete.
- The system must show a clear error.
- The worker should be able to retry.
- A manual PIC verification process may be used where operationally authorised.
- A missing photograph must never be represented as successfully captured evidence.

A browser-based application cannot independently guarantee that a camera image is physically genuine or that a device is uncompromised. The system must therefore describe this as live-camera capture evidence, not absolute proof against all forms of spoofing.

## 16.2 Evidence Watermark Requirements

The backend must generate a final watermarked image containing:

```text
JOMPARTTIME ATTENDANCE EVIDENCE

Worker: [Worker Name]

Event: CHECK-IN / CHECK-OUT

Server Time:
[Server-Verified Timestamp]

Location:
[Venue Name]

GPS:
[Latitude, Longitude]

Evidence ID:
[Attendance Event ID]
```

Watermark rules:

1. Timestamp must be generated by the backend.
2. Worker name must come from the authenticated database profile.
3. GPS must come from the submitted location data and be labelled as device-reported.
4. Venue name must come from the associated shift or approved location.
5. The final watermark must be burned into the presentation image.
6. The original image must remain separately stored.
7. The server should calculate a SHA-256 hash of the original evidence.
8. Evidence records should be immutable after successful submission, except through an audited correction process.

The system must not claim that a GPS coordinate is independently verified simply because it was submitted by a mobile device.

## 16.3 Evidence Storage

Recommended storage organisation:

```text
attendance/
  {workerId}/
    {attendanceId}/
      check-in-original.jpg
      check-in-watermarked.jpg
      check-out-original.jpg
      check-out-watermarked.jpg
```

Access rules:

- Workers may view their own evidence.
- Authorised PICs may view evidence for assigned jobs.
- Employers may view evidence for jobs they own.
- Unauthenticated public users must not access attendance evidence.
- Public passport endpoints must never expose private evidence URLs.

## 16.4 Attendance Verification

PICs should be able to:

- View worker information.
- View check-in photograph.
- View check-out photograph.
- View server timestamps.
- View submitted location.
- Verify attendance.
- Flag suspicious or incomplete evidence.
- Provide a verification note.

Verification must be performed by an authorised account.

GPS failure, network problems or forgotten check-in must not automatically produce a negative worker reputation score.

---

# 17. REVIEWS & PUBLIC WORK PASSPORT

## 17.1 Review Lifecycle

A review becomes available when a shift has reached `CHECKED_OUT`.

The review should be associated with the relevant application and attendance record.

The platform supports two independent review directions.

### PIC / Employer → Worker

Suggested tags:

```text
Punctual
Zero FFK
Proactive
Professional
Good Communication
Team Player
Fast Learner
Reliable
```

### Worker → PIC / Employer

Suggested tags:

```text
Prompt Payment
Clear Briefing
Accurate Job Info
Professional
Responsive PIC
Organised Event
Fair Treatment
```

## 17.2 Rating System

Rating scale:

| Rating | Meaning |
|---|---|
| 1 | Very Poor |
| 2 | Poor |
| 3 | Average |
| 4 | Good |
| 5 | Excellent |

A short text comment should be optional but encouraged.

Recommended maximum comment length: 500 characters.

## 17.3 Review Integrity

- Reviews must be tied to real platform shift records.
- Review authors must be authenticated.
- Review direction must be validated.
- Duplicate submissions must be rejected.
- Reviews should not be editable indefinitely.
- Reported reviews may be flagged for human moderation.
- Public display must follow platform visibility rules.

## 17.4 Public Work Passport Layout

Recommended sections:

**Header**
- Worker profile photograph.
- Full name.
- Professional headline.
- Public profile URL.

**Professional Summary**
- Introduction.
- Skills.
- Languages.
- Selected experience.

**Verified Experience**
- Completed shift count.
- Verified working hours.
- Relevant experience categories.

**Community Reputation**
- Average rating.
- Review count.
- Endorsement tags.

**Work History**
- Selected verified employment records where disclosure is permitted.

## 17.5 Reputation Philosophy

The passport is designed to demonstrate verified experience rather than calculate a punitive worker score.

The system must not:

- Deduct reputation points automatically for a missed check-in.
- Automatically lower ratings based on GPS availability.
- Automatically suspend accounts due to a calculated FFK score.
- Infer misconduct from incomplete evidence.

Reputation must be based on actual verified work and eligible feedback.

---

# 18. AUTOMATED CONFLICT-FREE SHIFT CALENDAR

## 18.1 Unified Calendar Sources

The calendar combines:

1. Approved marketplace applications.
2. Worker-confirmed external chat commitments.

Pending external commitments may be displayed provisionally.

## 18.2 Conflict Detection

The backend must evaluate:

- Start timestamp.
- End timestamp.
- Commitment status.
- Existing active commitments.
- Applicable buffer settings.

A conflict should be displayed with:

- Conflicting job title.
- Date.
- Time range.
- Venue.
- Commitment source.

## 18.3 Schedule Change Reconciliation

When a new external message indicates a schedule change:

```text
New Message
    |
    v
ILMU AI Extraction
    |
    v
Match Existing Commitment
    |
    v
Compare Fields
    |
    v
Show Old vs New Information
    |
    v
Worker Confirmation
    |
    v
Re-run Conflict Detection
    |
    v
Update Calendar
```

The old commitment should remain intact until the replacement information is confirmed.

## 18.4 Calendar Export

P1 features:

- Download `.ics`.
- Import into Google Calendar.
- OAuth-based Google Calendar integration.
- Synchronise approved commitments.

The MVP should prioritise a reliable internal calendar first.

---

# 19. SECURITY, PRIVACY & DATA PROTECTION

## 19.1 Authentication Security

- Passwords must never be stored in plaintext.
- Use a trusted authentication provider.
- Validate sessions on protected server routes.
- Apply role-based authorisation.
- Prevent unauthorised resource access.

## 19.2 API Security

- Keep ILMU credentials server-side.
- Validate request bodies.
- Validate uploaded files.
- Apply reasonable file-size limits.
- Restrict file MIME types.
- Enforce resource ownership.
- Prevent insecure direct object reference vulnerabilities.
- Use rate limiting where practical.
- Return safe error messages.

## 19.3 File Upload Security

Supported file types should be explicitly configured.

Recommended initial support:

- PDF.
- JPEG.
- PNG.
- WebP.

The system should:

- Reject unsupported file formats.
- Validate file signatures where practical.
- Generate server-side storage filenames.
- Restrict file access through private storage or signed URLs.
- Avoid exposing internal storage paths.
- Apply image-size limits.

## 19.4 AI Privacy

Only necessary information should be sent to ILMU AI.

Examples:

- ComCard extraction requires the relevant document.
- Job extraction requires the relevant conversation or screenshot.
- Schedule comparison requires the existing commitment fields and new message.

Do not transmit unrelated worker records.

AI responses must be treated as untrusted content.

## 19.5 Personal Information

ComCards may contain sensitive personal details.

Height and weight must be optional profile fields.

The worker should control whether these fields are visible to employers.

Public passports should exclude:

- Private phone numbers.
- Private email addresses.
- Home addresses.
- Attendance GPS coordinates.
- Original attendance photographs.
- Internal application information.
- Unpublished reviews.

## 19.6 Attendance Privacy

Attendance evidence should only be accessible to authorised parties.

GPS should be collected only for attendance-related purposes.

The system should clearly inform workers when location information is requested and why.

## 19.7 Malaysia Data Protection

The implementation should be designed with Malaysia's Personal Data Protection Act 2010 (PDPA), applicable amendments and relevant legal requirements in mind.

The team should provide appropriate privacy notices, consent mechanisms, access controls and data-retention policies.

Do not claim legal compliance or certification without an appropriate assessment.

---

# 20. NON-FUNCTIONAL REQUIREMENTS

## 20.1 Performance

| ID | Requirement | Target |
|---|---|---|
| NFR-01 | Normal dashboard loading | Under 3 seconds under pilot conditions |
| NFR-02 | Job listing retrieval | Under 2 seconds under pilot conditions |
| NFR-03 | Calendar retrieval | Under 2 seconds under pilot conditions |
| NFR-04 | AI extraction response | Target under 15 seconds for ordinary inputs |
| NFR-05 | Database query efficiency | Indexed queries for primary lookups |

AI latency depends on the external provider and network.

## 20.2 Availability

- The application should remain usable during normal pilot operation.
- AI provider failure must not disable manual workflows.
- Database errors must be handled safely.
- Failed uploads must not create incomplete attendance records.

## 20.3 Scalability

The MVP should support a small pilot population without requiring distributed infrastructure.

Future scaling may introduce:

- Background jobs.
- Caching.
- Search infrastructure.
- Dedicated notification services.
- Additional storage optimisation.

These are not required for the four-day MVP.

## 20.4 Usability

- Mobile-first responsive design.
- Clear form labels.
- Clear error messages.
- Minimal onboarding steps.
- Easy-to-understand attendance process.
- Simple review submission.
- Accessible colour contrast.

## 20.5 Maintainability

- TypeScript strict mode.
- Modular service files.
- Reusable UI components.
- Zod validation.
- Centralised error handling.
- Shared API types.
- Clear naming conventions.

## 20.6 Reliability

- Database writes must be validated.
- Duplicate submissions must be handled safely.
- AI failure must not corrupt records.
- Attendance events must be traceable.
- Reviews must enforce eligibility.
- Calendar calculations must be deterministic.

---

# 21. ERROR HANDLING & EDGE CASES

| Scenario | Expected Behaviour |
|---|---|
| ILMU API unavailable | Display error and provide manual entry |
| Invalid ComCard | Request another document |
| ComCard extraction incomplete | Allow manual correction |
| Missing job date | Ask worker for clarification |
| Ambiguous pay rate | Do not invent a rate |
| Schedule overlap | Display conflict warning |
| Duplicate application | Reject duplicate submission |
| Job already closed | Prevent new applications |
| Camera permission denied | Do not complete attendance; allow retry |
| Camera unavailable | Show recoverable error |
| GPS permission denied | Record unavailable location; do not penalise |
| Network interruption | Preserve pending form state where practical |
| Duplicate check-in | Reject duplicate event |
| Check-out before check-in | Reject invalid sequence |
| Review before check-out | Reject review submission |
| Duplicate review | Reject duplicate submission |
| Private passport | Return unavailable/not found |
| Unauthorised PIC | Reject verification |
| Invalid evidence image | Reject upload |
| Watermark generation failure | Do not mark evidence submission successful |
| Database failure | Return safe error and preserve recoverable input |

---

# 22. TESTING & QUALITY ASSURANCE

## 22.1 Testing Strategy

Testing should focus on the complete end-to-end MVP lifecycle.

### Unit Tests

Test:

- Calendar conflict algorithm.
- Commitment status transitions.
- Application eligibility.
- Attendance time calculations.
- Review eligibility.
- Rating validation.
- Passport aggregation.
- AI JSON validation.

### Integration Tests

Test:

- Authentication and profile creation.
- ComCard upload and extraction.
- Job creation.
- Application submission.
- External commitment extraction.
- Calendar persistence.
- Attendance evidence submission.
- Watermark generation.
- PIC verification.
- Bidirectional review creation.
- Public passport aggregation.

### End-to-End Tests

Test the full user journey using at least one worker and one employer/PIC account.

## 22.2 Minimum Acceptance Test Cases

| ID | Test Scenario | Expected Result |
|---|---|---|
| TC-01 | Worker registration | Account created |
| TC-02 | Employer registration | Employer account created |
| TC-03 | Worker uploads ComCard | File stored successfully |
| TC-04 | ILMU parses ComCard | Structured worker profile returned |
| TC-05 | Worker edits AI output | Confirmed profile saved |
| TC-06 | Worker submits invalid ComCard | Validation error displayed |
| TC-07 | Employer creates job | Job saved |
| TC-08 | Worker browses jobs | Active listings displayed |
| TC-09 | Worker applies | Application created |
| TC-10 | Duplicate application | Request rejected |
| TC-11 | Employer accepts worker | Application accepted |
| TC-12 | Accepted shift added to calendar | Commitment visible |
| TC-13 | Worker submits WhatsApp text | Capture created |
| TC-14 | ILMU extracts job details | Structured JSON returned |
| TC-15 | AI detects dress code | Dress code extracted |
| TC-16 | AI detects schedule change | Changed fields displayed |
| TC-17 | Worker confirms external job | Calendar updated |
| TC-18 | Worker confirms overlapping job | Conflict warning displayed |
| TC-19 | Worker captures check-in | Evidence stored |
| TC-20 | Worker attempts check-in without photo | Request rejected |
| TC-21 | Worker captures check-out | Separate evidence stored |
| TC-22 | Watermark timestamp | Server timestamp displayed |
| TC-23 | Watermark worker name | Correct worker name displayed |
| TC-24 | GPS unavailable | Evidence records unavailable GPS |
| TC-25 | PIC verifies attendance | Verification status updated |
| TC-26 | Unauthorised PIC verifies attendance | Request rejected |
| TC-27 | Worker submits review | Worker-to-employer review saved |
| TC-28 | PIC submits review | Employer-to-worker review saved |
| TC-29 | Duplicate review | Request rejected |
| TC-30 | Review submitted before check-out | Request rejected |
| TC-31 | Public passport retrieval | Public information returned |
| TC-32 | Private passport retrieval | Access denied |
| TC-33 | Verified hours calculation | Correct duration displayed |
| TC-34 | Public rating aggregation | Correct average calculated |
| TC-35 | GPS failure | No automatic penalty |
| TC-36 | Missed check-in | No automatic suspension |
| TC-37 | ILMU provider timeout | Manual fallback available |
| TC-38 | Malformed AI JSON | Validation error handled |
| TC-39 | Worker views another worker's private evidence | Access denied |
| TC-40 | Employer edits another employer's job | Access denied |

## 22.3 Pilot Testing Requirements

The team should test with:

- At least 5 student workers.
- At least 2 employers/PICs.
- At least 3 marketplace job listings.
- At least 5 external commitment messages.
- At least 2 completed attendance workflows.
- At least 2 bidirectional review workflows.

These are proposed pilot targets, not completed test results.

## 22.4 Evaluation Metrics

| Metric | Measurement |
|---|---|
| Registration Success | Successful registrations / attempted registrations |
| ComCard Extraction Quality | Correct extracted fields / evaluated fields |
| Job Extraction Quality | Correct job fields / evaluated fields |
| Schedule Change Detection | Correct change classifications / evaluated cases |
| Calendar Conflict Detection | Correct conflict outcomes / tested cases |
| Attendance Completion | Successful complete attendance workflows |
| Watermark Completeness | Evidence images containing all required watermark fields |
| Review Completion | Eligible shifts with submitted reviews |
| Passport Accuracy | Aggregated data matching source records |
| User Satisfaction | Pilot feedback questionnaire |

Do not invent AI accuracy or performance results.

Report actual measured results from the pilot.

---

# 23. DEPLOYMENT & ENVIRONMENT CONFIGURATION

## 23.1 Environment Variables

Example `.env.example`:

```env
# Application
NEXT_PUBLIC_APP_URL=http://localhost:3000
NODE_ENV=development

# Database
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/postgres

# Authentication
AUTH_SECRET=replace-with-secure-secret

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLIC_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVER_SIDE_KEY

# ILMU AI
ILMU_API_KEY=YOUR_ILMU_API_KEY
ILMU_API_BASE_URL=YOUR_OFFICIAL_ILMU_ENDPOINT
ILMU_MODEL=YOUR_ENABLED_MODEL_IDENTIFIER

# Storage
SUPABASE_STORAGE_BUCKET=comcards

# Attendance
ATTENDANCE_STORAGE_BUCKET=attendance
```

Important:

- Never commit `.env` files.
- Never expose the service role key to client-side code.
- Never expose the ILMU API key to client-side code.
- Keep production secrets in the hosting provider's environment configuration.
- Use the actual ILMU endpoint and model identifier supplied by YTL AI Labs.

## 23.2 Database Setup

```bash
npm install
```

Generate Prisma Client:

```bash
npx prisma generate
```

Create the initial migration:

```bash
npx prisma migrate dev --name init
```

Inspect the database:

```bash
npx prisma studio
```

## 23.3 Development Server

```bash
npm run dev
```

Default local URL:

```text
http://localhost:3000
```

## 23.4 Production Deployment

Recommended deployment:

- Frontend and Next.js application: Vercel.
- PostgreSQL: Supabase.
- File storage: Supabase Storage.
- AI inference: YTL AI Labs ILMU API.

Before deployment:

- Configure environment variables.
- Apply database migrations.
- Verify storage policies.
- Verify authentication callbacks.
- Test ILMU connectivity.
- Test attendance image processing.
- Test public passport privacy.
- Test production build.

---

# 24. FOUR-DAY DEVELOPMENT ROADMAP

## Day 1 — Foundation & Core Platform

**Objective:** Establish the working application and database.

Tasks:

1. Initialise Next.js App Router project.
2. Configure TypeScript and Tailwind CSS.
3. Install shadcn/ui.
4. Connect Supabase PostgreSQL.
5. Configure Prisma.
6. Create the eight core models.
7. Configure authentication.
8. Implement role-based onboarding.
9. Implement worker profile.
10. Implement employer profile.
11. Create basic dashboards.

Deliverable:

A working application with authentication, role-based navigation and persistent user profiles.

## Day 2 — Marketplace & ILMU AI

**Objective:** Deliver job discovery and intelligent extraction.

Tasks:

1. Implement employer job creation.
2. Implement marketplace listing.
3. Implement job detail page.
4. Implement job application.
5. Implement employer application management.
6. Integrate ILMU AI server-side.
7. Implement ComCard extraction.
8. Implement worker profile confirmation.
9. Implement external job capture.
10. Implement structured job extraction.
11. Implement extraction error handling.

Deliverable:

Workers can apply for jobs and use ILMU AI to parse ComCards and informal external job messages.

## Day 3 — Calendar, Attendance & Reviews

**Objective:** Deliver the platform's main differentiation.

Tasks:

1. Implement unified calendar.
2. Integrate accepted marketplace applications.
3. Integrate confirmed external commitments.
4. Implement conflict detection.
5. Implement schedule change preview.
6. Implement mandatory live camera capture.
7. Implement check-in.
8. Implement check-out.
9. Implement server-side timestamp generation.
10. Implement watermark processing.
11. Implement evidence storage.
12. Implement PIC verification.
13. Implement bidirectional reviews.

Deliverable:

Workers can manage shifts, submit timestamped attendance evidence and exchange post-shift reviews with PICs.

## Day 4 — Public Passport, Testing & Deployment

**Objective:** Complete the demonstrable product lifecycle.

Tasks:

1. Implement Public Work Passport.
2. Implement review aggregation.
3. Implement verified hours aggregation.
4. Implement endorsement aggregation.
5. Implement public passport URL.
6. Complete worker dashboard.
7. Complete employer dashboard.
8. Perform end-to-end testing.
9. Fix critical bugs.
10. Deploy to Vercel.
11. Connect production Supabase.
12. Conduct real student/PIC pilot testing.
13. Prepare demo data.
14. Prepare presentation and demonstration.

Deliverable:

A deployed JomParttime MVP with a complete end-to-end user journey.

## 24.1 Strict Prioritisation

If development falls behind schedule:

**Do not remove:**

- ComCard parsing.
- External job extraction.
- Calendar conflict detection.
- Mandatory check-in and check-out photos.
- Server-side watermarking.
- Bidirectional reviews.
- Public Work Passport.

**Simplify instead:**

- Google Calendar integration.
- Advanced analytics.
- Complex filtering.
- Additional notifications.
- Advanced profile customisation.

The core employment lifecycle must remain functional.

---

# 25. PILOT TESTING & EVALUATION STRATEGY

## 25.1 Pilot Participants

The MVP should be tested with actual Malaysian university students and at least two employer/PIC representatives.

## 25.2 Pilot Scenarios

### Scenario A — New Worker

A student registers, uploads a ComCard and confirms the AI-extracted profile.

### Scenario B — Marketplace Application

The worker finds a job, submits an application and receives employer acceptance.

### Scenario C — External WhatsApp Commitment

The worker pastes:

```text
esok 10am-6pm Mid Valley confirm ah,
RM13/hr, black tee.
```

ILMU extracts the information and the worker confirms the commitment.

### Scenario D — Calendar Conflict

The worker attempts to confirm another job that overlaps with an existing shift.

JomParttime identifies the conflict.

### Scenario E — Attendance

The worker captures check-in and check-out photographs.

The system produces two separate watermarked evidence records.

### Scenario F — PIC Verification

The PIC reviews attendance evidence and verifies the completed shift.

### Scenario G — Mutual Reviews

The worker reviews the PIC.

The PIC reviews the worker.

Both ratings and endorsements contribute to the appropriate reputation records.

### Scenario H — Public Passport

The worker shares their Public Work Passport with another person.

The viewer can inspect verified work history without accessing private attendance evidence.

## 25.3 Pilot Feedback Questions

Workers:

- Was job discovery easy?
- Was ComCard extraction accurate?
- Did the AI understand Manglish and mixed-language messages?
- Was commitment confirmation understandable?
- Was the calendar useful?
- Was attendance verification straightforward?
- Did the passport accurately represent work experience?

Employers/PICs:

- Was job posting straightforward?
- Was worker information useful?
- Was attendance evidence easy to inspect?
- Was the verification process practical?
- Were reviews useful?

## 25.4 Hackathon Demonstration Narrative

Recommended demonstration order:

```text
1. Worker Registers
       |
2. Uploads ComCard
       |
3. ILMU AI Creates Profile
       |
4. Worker Browses Marketplace
       |
5. Worker Applies for Job
       |
6. Employer Accepts Application
       |
7. Worker Pastes WhatsApp Commitment
       |
8. ILMU AI Extracts Job Details
       |
9. Calendar Detects Conflict
       |
10. Worker Checks In
       |
11. Worker Checks Out
       |
12. PIC Verifies Attendance
       |
13. Both Parties Submit Reviews
       |
14. Public Work Passport Updates
```

The demonstration should show the complete value proposition rather than isolated AI features.

---

# 26. FUTURE DEVELOPMENT & SCALABILITY

## 26.1 Product Expansion

Potential future developments:

- Native mobile applications.
- Advanced employer verification.
- University career centre partnerships.
- More sophisticated job matching.
- Multi-employer workforce management.
- Automated payroll integrations.
- Digital work certificates.
- Advanced worker portfolio features.
- Employer subscription plans.
- University-sponsored recruitment programmes.

## 26.2 Future AI Capabilities

- Better multilingual extraction.
- Improved schedule change understanding.
- Intelligent job recommendations.
- Worker skill matching.
- Automated job description improvement.
- AI-assisted reporting instructions.
- Better document understanding.

## 26.3 Future Reputation Features

- Verified employer badges.
- More detailed skill endorsements.
- Portfolio verification.
- Downloadable work history.
- Employer reference statements.
- Cross-platform professional profile sharing.

## 26.4 Scalability Strategy

Maintain the modular monolith until real usage justifies additional infrastructure.

Future services may be separated when there is a demonstrated need:

- AI processing.
- Notifications.
- Media processing.
- Analytics.
- Search.

Redis, message queues and microservices are future architectural decisions, not MVP requirements.

---

# 27. IMPLEMENTATION INSTRUCTIONS FOR ANTIGRAVITY, CLAUDE CODE & CODEX

## 27.1 Development Operating Model

JomParttime will be developed using an AI-assisted multi-agent workflow involving:

- Antigravity.
- Claude Code.
- OpenAI Codex.

All three agents must follow this SRS as the single source of truth.

They should work iteratively rather than independently generating overlapping implementations.

The project must remain a single Next.js modular monolith.

## 27.2 Agent Responsibilities

### Antigravity — Project Orchestration & UI Development

Primary responsibilities:

- Project setup assistance.
- UI/UX implementation.
- Page structure.
- Responsive layout.
- Component development.
- Visual consistency.
- Browser-based testing.
- Integration review.

Suggested tasks:

- Landing page.
- Worker dashboard.
- Employer dashboard.
- Marketplace.
- Job detail page.
- Calendar interface.
- ComCard onboarding.
- Public Work Passport.
- Attendance interface.

### Claude Code — Backend & Data Architecture

Primary responsibilities:

- Prisma schema.
- Database migrations.
- Authentication integration.
- API routes.
- Service-layer implementation.
- Business rules.
- Access control.
- Calendar conflict detection.
- Attendance verification.
- Review and passport logic.

Claude Code should ensure that all database writes and sensitive operations remain server-side.

### Codex — AI Integration, Validation & Engineering Review

Primary responsibilities:

- ILMU AI API integration.
- Structured extraction schemas.
- Prompt development.
- Zod validation.
- Error handling.
- Unit tests.
- Integration tests.
- Code review.
- TypeScript issue resolution.
- Security and edge-case review.

Codex may also implement isolated modules where assigned.

These responsibilities are suggested defaults. Agents may exchange tasks when needed, provided ownership is explicitly agreed and changes are coordinated.

## 27.3 Single Source of Truth

The repository must contain:

```text
docs/
  JOMPARTTIME_SRS_V2.md
  API_CONTRACTS.md
  DATABASE_SCHEMA.md
  DEVELOPMENT_LOG.md
```

The SRS is authoritative.

The API contract and database documentation must reflect the actual implementation.

No agent may independently redefine:

- Core product scope.
- Database relationships.
- API response structures.
- Attendance rules.
- Review eligibility.
- Commitment statuses.
- Passport aggregation logic.

Any necessary specification changes must be recorded before implementation.

## 27.4 Milestone-Based Development

### Milestone 1 — Foundation

Owner: Claude Code

Tasks:

- Create Next.js project.
- Configure TypeScript.
- Configure Prisma.
- Connect Supabase.
- Implement authentication.
- Create database schema.
- Implement role-based access.

Review by: Codex

Visual implementation by: Antigravity

Acceptance:

- Application starts.
- Database connects.
- Prisma Client generates successfully.
- Users can register and log in.
- Worker and employer roles work.

### Milestone 2 — Profiles & ComCard

Owner: Codex + Claude Code

Tasks:

- Implement file upload.
- Implement ComCard storage.
- Integrate ILMU AI.
- Implement extraction schema.
- Implement profile confirmation.
- Implement manual editing.

Visual implementation by: Antigravity

Acceptance:

- Worker uploads ComCard.
- ILMU returns structured worker information.
- User can review and confirm extracted information.
- Profile persists correctly.

### Milestone 3 — Marketplace & Applications

Owner: Antigravity + Claude Code

Tasks:

- Create job listing UI.
- Implement job creation API.
- Implement job browsing.
- Implement applications.
- Implement employer acceptance/rejection.

Review by: Codex

Acceptance:

- Employers can create jobs.
- Workers can apply.
- Employers can manage applications.
- Accepted jobs appear in the worker's commitments.

### Milestone 4 — External Job Extraction

Owner: Codex

Tasks:

- Implement JomParttime Bot interface contract.
- Implement ILMU job extraction.
- Implement schedule change detection.
- Implement worker confirmation.
- Implement JobCapture persistence.

Visual implementation by: Antigravity

Backend integration by: Claude Code

Acceptance:

- Mixed-language Malaysian job messages are processed.
- Structured data follows the extraction schema.
- Missing fields are handled safely.
- Workers can edit and confirm results.

### Milestone 5 — Calendar

Owner: Claude Code

Tasks:

- Implement calendar service.
- Integrate marketplace shifts.
- Integrate confirmed external commitments.
- Implement deterministic conflict detection.
- Implement cancellation and rescheduling.

Visual implementation by: Antigravity

Review by: Codex

Acceptance:

- Confirmed shifts appear correctly.
- Overlapping shifts trigger warnings.
- Pending commitments remain distinguishable.
- Schedule changes do not silently overwrite existing commitments.

### Milestone 6 — Attendance

Owner: Claude Code + Codex

Tasks:

- Implement camera capture UI contract.
- Implement live camera capture.
- Implement check-in endpoint.
- Implement check-out endpoint.
- Implement server timestamps.
- Implement watermark processing.
- Implement evidence hashing.
- Implement secure storage.
- Implement PIC verification.

Visual implementation by: Antigravity

Acceptance:

- Both attendance events require separate new captures.
- No normal gallery-upload fallback is provided.
- Watermarks contain all required fields.
- Server timestamps are authoritative.
- PIC authorisation is enforced.
- Evidence failure does not create false successful attendance.

### Milestone 7 — Reviews & Public Passport

Owner: Claude Code

Tasks:

- Implement review eligibility.
- Implement review submission.
- Implement endorsement tags.
- Implement aggregate calculations.
- Implement public passport API.
- Implement public profile page.
- Implement visibility settings.

Visual implementation by: Antigravity

Testing by: Codex

Acceptance:

- Both review directions work independently.
- Duplicate reviews are rejected.
- Passport metrics match verified source records.
- Private data remains inaccessible.

### Milestone 8 — Integration & Deployment

Owner: All agents

Tasks:

- Run production build.
- Run type checking.
- Run test suite.
- Verify environment configuration.
- Verify database migrations.
- Verify ILMU connectivity.
- Test mobile responsiveness.
- Conduct end-to-end pilot.
- Deploy production MVP.

Acceptance:

- No critical P0 workflow is broken.
- No unresolved authentication bypass.
- No unauthorised data access.
- No incorrect attendance or review aggregation.
- Application is accessible to pilot users.

## 27.5 Mandatory Agent Coding Rules

All agents must follow these instructions:

1. Read the latest SRS before starting work.
2. Inspect the existing repository before modifying files.
3. Do not recreate an existing project unnecessarily.
4. Do not overwrite another agent's work without checking.
5. Use TypeScript.
6. Use Prisma for database access.
7. Use Zod for request validation.
8. Keep ILMU API calls server-side.
9. Never expose secrets in frontend code.
10. Use reusable components.
11. Keep business logic out of UI components.
12. Enforce server-side ownership checks.
13. Do not hardcode user-specific data.
14. Do not invent AI extraction results.
15. Do not create fake attendance evidence.
16. Do not automatically punish workers.
17. Do not introduce unrequested microservices.
18. Do not add Redis or queues for the MVP.
19. Run relevant tests after modifying a module.
20. Report incomplete functionality honestly.

## 27.6 Git Collaboration Rules

Recommended branching:

```text
main
  |
  +-- feature/auth-database
  |
  +-- feature/worker-profile
  |
  +-- feature/marketplace
  |
  +-- feature/ilmu-integration
  |
  +-- feature/calendar
  |
  +-- feature/attendance
  |
  +-- feature/reviews-passport
```

Rules:

- `main` must remain deployable.
- Each agent should work on an assigned feature branch.
- Database schema changes must be coordinated.
- API contracts must be agreed before parallel frontend/backend implementation.
- Avoid multiple agents editing the same file simultaneously.
- Merge completed modules incrementally.
- Run typecheck and production build after important merges.

## 27.7 Agent Handoff Protocol

Every completed module must include:

```text
MODULE:
[Module Name]

FILES CREATED:
[List of files]

FILES MODIFIED:
[List of files]

IMPLEMENTED:
[Completed functionality]

API CONTRACT:
[Endpoints and request/response structure]

DATABASE CHANGES:
[Models or migrations]

ENVIRONMENT VARIABLES:
[Required configuration]

TESTS:
[Tests executed and results]

KNOWN ISSUES:
[Remaining problems]

NEXT DEPENDENCY:
[What the next agent needs]
```

This prevents agents from duplicating work or making incompatible assumptions.

## 27.8 Master Development Prompt

The following prompt should be provided to Antigravity, Claude Code or Codex at the beginning of the project.

```text
PROJECT: JomParttime

ROLE:
Act as a Senior Full-Stack Engineer working on
a production-oriented Malaysian hackathon MVP.

PRODUCT:
JomParttime — LinkedIn for Part-Timers in Malaysia.

TAGLINE:
Your Work. Your Word. Your Reputation.

AUTHORITATIVE SPECIFICATION:
Follow JOMPARTTIME_SRS_V2.md.

TECH STACK:
- Next.js App Router
- TypeScript
- Tailwind CSS
- shadcn/ui
- PostgreSQL via Supabase
- Prisma
- YTL AI Labs ILMU AI API

ARCHITECTURE:
Use a clean modular monolith.

DATABASE:
Use the eight approved core Prisma models:
User, WorkerProfile, EmployerProfile, Job,
Application, JobCapture, Attendance and Review.

CORE FEATURES:
1. Worker onboarding and ComCard parsing.
2. Employer profiles.
3. Job marketplace.
4. Job applications.
5. External WhatsApp/Telegram job extraction.
6. Automated conflict-free shift calendar.
7. Mandatory check-in and check-out live photographs.
8. Server-generated timestamped watermarks.
9. PIC attendance verification.
10. Bidirectional post-shift reviews.
11. Public Work Passport.

AI:
Use ILMU AI through a central server-side service.
Support English, Bahasa Melayu, Manglish and Chinese.
Return structured JSON.
Validate all AI outputs.
Never invent missing information.

ATTENDANCE:
Both check-in and check-out require separate
live camera captures.
Do not provide a normal gallery-upload fallback.
Generate timestamps on the server.
Apply watermarks on the server.
Store original evidence securely.

ACCOUNTABILITY:
Do not implement automated FFK penalty points.
Do not implement automatic worker bans.
Do not automatically deduct reputation.
Use human-reviewed evidence and mutual reviews.

DEVELOPMENT CONSTRAINTS:
- Four-day MVP deadline.
- No unnecessary microservices.
- No Redis.
- No background queues.
- No separate OCR microservices.
- No complex enterprise admin panels.
- Prioritise working end-to-end features.

ENGINEERING REQUIREMENTS:
- TypeScript strict mode.
- Prisma ORM.
- Zod validation.
- Server-side authentication checks.
- Role-based authorisation.
- Secure file uploads.
- Centralised error handling.
- Reusable components.
- Responsive mobile-first UI.

WORKING RULES:
1. Inspect the repository before modifying it.
2. Read the SRS before implementation.
3. Implement one milestone at a time.
4. Do not modify unrelated modules.
5. Coordinate schema and API changes.
6. Never expose API keys.
7. Run tests after changes.
8. Fix TypeScript and build errors.
9. Do not use mock success responses in production paths.
10. Report incomplete functionality honestly.

FIRST ACTION:
Inspect the existing project structure.
Identify completed work and missing modules.
Propose a concise implementation plan.
Do not rewrite the entire application without first
understanding the repository.

Your objective is to deliver a reliable,
demonstrable JomParttime MVP within four days.
```

## 27.9 Final Definition of Done

JomParttime MVP is ready for pilot deployment when:

- [ ] Users can register and log in.
- [ ] Worker and employer roles work.
- [ ] Workers can upload ComCards.
- [ ] ILMU AI can parse ComCards.
- [ ] Workers can confirm extracted profile information.
- [ ] Employers can publish jobs.
- [ ] Workers can apply for jobs.
- [ ] Employers can accept applications.
- [ ] Workers can paste external job messages.
- [ ] ILMU AI can extract job information.
- [ ] Workers can confirm external commitments.
- [ ] Calendar displays approved commitments.
- [ ] Calendar detects overlapping shifts.
- [ ] Check-in requires a new live camera photo.
- [ ] Check-out requires a separate new live camera photo.
- [ ] Both photos receive server-generated watermarks.
- [ ] Original attendance evidence is retained securely.
- [ ] PICs can verify attendance.
- [ ] Workers can review PICs.
- [ ] PICs can review workers.
- [ ] Public Work Passport aggregates verified records.
- [ ] Public passport privacy settings work.
- [ ] No automated FFK penalty system exists.
- [ ] No automated account-ban system exists.
- [ ] Production build succeeds.
- [ ] Critical end-to-end tests pass.
- [ ] Real student/PIC pilot testing is completed.

---

# FINAL PRODUCT SUMMARY

JomParttime is not simply another part-time job marketplace.

It is a professional identity and accountability platform designed around the real working habits of Malaysia's student and gig workforce.

Its value proposition can be summarised in four interconnected pillars:

**1. DISCOVER — Find Opportunities**

A centralised marketplace that connects workers with employers and part-time opportunities.

**2. UNDERSTAND — Capture Commitments**

YTL AI Labs' ILMU AI understands Malaysian multilingual conversations and converts informal job messages into structured commitments.

**3. VERIFY — Build Trust**

Compulsory timestamped attendance photographs, PIC verification and bidirectional reviews establish transparent work records.

**4. GROW — Build Reputation**

The JomParttime Public Work Passport transforms verified work experience into a portable professional identity.

```text
             JomParttime
                   |
                   v
             DISCOVER
                   |
                   v
              COMMIT
                   |
                   v
              PREPARE
                   |
                   v
               WORK
                   |
                   v
              VERIFY
                   |
                   v
               REVIEW
                   |
                   v
             BUILD TRUST
                   |
                   v
          PROFESSIONAL REPUTATION
```

**JomParttime**

*Your Work. Your Word. Your Reputation.*

**End of Document — JomParttime SRS v2.0**