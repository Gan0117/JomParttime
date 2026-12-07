import {
  ApplicationStatus,
  AttendanceStatus,
  AttendanceVerificationStatus,
  CommitmentStatus,
  JobCaptureSource,
  JobStatus,
  PrismaClient,
  ReviewDirection,
  ReviewModerationStatus,
  UserRole,
} from "@prisma/client";
import { createClient } from "@supabase/supabase-js";

const prisma = new PrismaClient();

const MYT_OFFSET_MS = 8 * 60 * 60 * 1000;

function mytDate(daysOffset: number, hour: number, minute = 0): Date {
  const nowMyt = new Date(Date.now() + MYT_OFFSET_MS);
  const utcMs = Date.UTC(
    nowMyt.getUTCFullYear(),
    nowMyt.getUTCMonth(),
    nowMyt.getUTCDate() + daysOffset,
    hour - 8,
    minute,
    0,
    0
  );
  return new Date(utcMs);
}

function mytDateString(daysOffset: number): string {
  const nowMyt = new Date(Date.now() + MYT_OFFSET_MS);
  const d = new Date(
    Date.UTC(nowMyt.getUTCFullYear(), nowMyt.getUTCMonth(), nowMyt.getUTCDate() + daysOffset)
  );
  return d.toISOString().slice(0, 10);
}

async function ensureSupabaseDemoUser(
  email: string,
  password: string,
  fullName: string,
  role: "WORKER" | "EMPLOYER"
) {
  const rawSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!rawSupabaseUrl || !serviceRoleKey) {
    console.warn(
      `Skipping Supabase Auth seed for ${email}: missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.`
    );
    return;
  }

  const supabaseUrl = new URL(rawSupabaseUrl).origin;

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { fullName, role },
  });

  if (!createError) {
    return;
  }

  const { data: listData } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  const existing = listData?.users?.find(
    (u) => u.email?.toLowerCase() === email.toLowerCase()
  );

  if (existing) {
    const { error: updateError } = await admin.auth.admin.updateUserById(
      existing.id,
      {
        password,
        email_confirm: true,
        user_metadata: { fullName, role },
      }
    );
    if (updateError) {
      throw new Error(
        `Failed to update Supabase Auth demo user ${email}: ${updateError.message}`
      );
    }
  } else {
    throw new Error(
      `Failed to create Supabase Auth demo user ${email}: ${createError.message}`
    );
  }
}

async function upsertJob(
  employerId: string,
  shift: {
    id: string;
    title: string;
    description: string;
    category: string;
    venue: string;
    address: string;
    latitude: number;
    longitude: number;
    startAt: Date;
    endAt: Date;
    hourlyRate: string;
    totalPayment: string;
    requiredWorkers: number;
    dressCode: string;
    instructions: string;
    status: JobStatus;
  }
) {
  return prisma.job.upsert({
    where: { id: shift.id },
    update: {
      employerId,
      title: shift.title,
      description: shift.description,
      category: shift.category,
      venue: shift.venue,
      address: shift.address,
      latitude: shift.latitude,
      longitude: shift.longitude,
      startAt: shift.startAt,
      endAt: shift.endAt,
      hourlyRate: shift.hourlyRate,
      totalPayment: shift.totalPayment,
      requiredWorkers: shift.requiredWorkers,
      dressCode: shift.dressCode,
      instructions: shift.instructions,
      status: shift.status,
    },
    create: {
      ...shift,
      employerId,
    },
  });
}

async function main() {
  // 0. Ensure Supabase Auth accounts exist (legacy + dedicated showcase accounts)
  await ensureSupabaseDemoUser(
    "employer@jomparttime.my",
    "employer123",
    "Aina Razak (Event PIC)",
    "EMPLOYER"
  );
  await ensureSupabaseDemoUser(
    "worker@jomparttime.my",
    "worker123",
    "Daniel Tan Wei Ming",
    "WORKER"
  );
  await ensureSupabaseDemoUser(
    "demo-worker@jomparttime.my",
    "DemoWorker123!",
    "Aina Sofea binti Ahmad",
    "WORKER"
  );
  await ensureSupabaseDemoUser(
    "demo-employer@jomparttime.my",
    "DemoEmployer123!",
    "Hafiz Rahman",
    "EMPLOYER"
  );
  await ensureSupabaseDemoUser(
    "demo-crew@jomparttime.my",
    "DemoWorker123!",
    "Marcus Lim Jun Jie",
    "WORKER"
  );

  // 1. Legacy Employer & Worker (preserved)
  const legacyEmployerUser = await prisma.user.upsert({
    where: { email: "employer@jomparttime.my" },
    update: {},
    create: {
      email: "employer@jomparttime.my",
      fullName: "Aina Razak (Event PIC)",
      role: UserRole.EMPLOYER,
      employerProfile: {
        create: {
          companyName: "KL Events & Experiential Sdn Bhd",
          description:
            "Malaysian experiential marketing and exhibition staffing agency covering Klang Valley venues.",
          industry: "Events & Exhibitions",
          phone: "60123456789",
          website: "https://jomparttime.my",
        },
      },
    },
    include: { employerProfile: true },
  });

  if (!legacyEmployerUser.employerProfile) {
    throw new Error("Failed to seed legacy EmployerProfile.");
  }

  await prisma.user.upsert({
    where: { email: "worker@jomparttime.my" },
    update: {},
    create: {
      email: "worker@jomparttime.my",
      fullName: "Daniel Tan Wei Ming",
      role: UserRole.WORKER,
      workerProfile: {
        create: {
          headline: "Bilingual Event Crew & Brand Ambassador",
          bio: "Experienced Klang Valley event crew for exhibitions, product launches, and roadshows.",
          phone: "60198765432",
          languages: ["English", "Bahasa Melayu", "Mandarin"],
          skills: ["Event Registration", "Crowd Control", "Product Sampling", "Ushering"],
          isPassportPublic: true,
        },
      },
    },
  });

  const legacyShifts = [
    {
      id: "seed-job-midvalley-crew",
      title: "Mid Valley Event Crew",
      description:
        "Assist with registration counter, lanyard distribution, and booth queue coordination for a 1-day consumer tech fair.",
      category: "Event Crew",
      venue: "Mid Valley Exhibition Centre, Kuala Lumpur",
      address: "Lingkaran Syed Putra, Mid Valley City, 59200 Kuala Lumpur",
      latitude: 3.1185,
      longitude: 101.677,
      startAt: mytDate(5, 9, 0),
      endAt: mytDate(5, 18, 0),
      hourlyRate: "15.00",
      totalPayment: "135.00",
      requiredWorkers: 8,
      dressCode: "Plain black tee, black long pants, covered black shoes",
      instructions: "Report at Hall 1 loading bay 30 minutes prior for briefing with PIC Aina.",
      status: JobStatus.OPEN,
    },
    {
      id: "seed-job-klcc-promoter",
      title: "KLCC Brand Promoter",
      description:
        "Engage mall shoppers, distribute product samples, and guide visitors to the interactive demo zone at Concourse Level.",
      category: "Brand Promoter",
      venue: "Suria KLCC, Kuala Lumpur",
      address: "241, Petronas Twin Tower, Kuala Lumpur City Centre, 50088 Kuala Lumpur",
      latitude: 3.1579,
      longitude: 101.7123,
      startAt: mytDate(7, 10, 0),
      endAt: mytDate(7, 20, 0),
      hourlyRate: "18.00",
      totalPayment: "180.00",
      requiredWorkers: 4,
      dressCode: "Smart casual (brand polo provided on-site), neat dark jeans",
      instructions: "Bring NRIC for mall security pass at Concourse Information Counter.",
      status: JobStatus.OPEN,
    },
    {
      id: "seed-job-sunway-usher",
      title: "Sunway Expo Usher",
      description:
        "Welcome VIP guests, scan e-tickets at main entrance, and direct attendees to breakout seminar halls.",
      category: "Usher",
      venue: "Sunway Pyramid Convention Centre, Selangor",
      address: "No. 3, Jalan PJS 11/15, Bandar Sunway, 47500 Petaling Jaya, Selangor",
      latitude: 3.0733,
      longitude: 101.6067,
      startAt: mytDate(10, 8, 30),
      endAt: mytDate(10, 17, 30),
      hourlyRate: "16.00",
      totalPayment: "144.00",
      requiredWorkers: 6,
      dressCode: "Black blazer or white collared shirt with black slacks",
      instructions: "Gather at Convention Centre Level CP3 foyer at 08:00 MYT.",
      status: JobStatus.OPEN,
    },
  ];

  for (const shift of legacyShifts) {
    await upsertJob(legacyEmployerUser.employerProfile.id, shift);
  }

  // 2. Dedicated Showcase Demo Accounts
  const demoEmployerUser = await prisma.user.upsert({
    where: { email: "demo-employer@jomparttime.my" },
    update: {
      fullName: "Hafiz Rahman",
      role: UserRole.EMPLOYER,
      employerProfile: {
        update: {
          companyName: "KL Experiential Events Sdn Bhd",
          description:
            "Boutique Malaysian experiential marketing and event staffing agency managing roadshows, expos, and mall activations across Klang Valley.",
          industry: "Event Management & Retail Staffing",
          phone: "+60198887766",
          website: "https://klexperiential.my",
        },
      },
    },
    create: {
      email: "demo-employer@jomparttime.my",
      fullName: "Hafiz Rahman",
      role: UserRole.EMPLOYER,
      employerProfile: {
        create: {
          companyName: "KL Experiential Events Sdn Bhd",
          description:
            "Boutique Malaysian experiential marketing and event staffing agency managing roadshows, expos, and mall activations across Klang Valley.",
          industry: "Event Management & Retail Staffing",
          phone: "+60198887766",
          website: "https://klexperiential.my",
        },
      },
    },
    include: { employerProfile: true },
  });

  if (!demoEmployerUser.employerProfile) {
    throw new Error("Failed to seed demo EmployerProfile.");
  }

  const demoWorkerUser = await prisma.user.upsert({
    where: { email: "demo-worker@jomparttime.my" },
    update: {
      fullName: "Aina Sofea binti Ahmad",
      role: UserRole.WORKER,
      workerProfile: {
        update: {
          headline: "Bilingual Event Crew & Brand Ambassador (KL / Selangor)",
          bio: "Experienced Klang Valley event crew, roadshow promoter, and VIP registration lead. Punctual, bilingual, and verified across retail & expo activations.",
          phone: "+60123456789",
          languages: ["English", "Bahasa Melayu", "Mandarin"],
          skills: ["Event Crew", "Brand Promoter", "Registration", "Crowd Control", "POS Cashier"],
          passportToken: "demo-aina-sofea",
          isPassportPublic: true,
          passportShowSkills: true,
          passportShowReviews: true,
          passportShowHistory: true,
        },
      },
    },
    create: {
      email: "demo-worker@jomparttime.my",
      fullName: "Aina Sofea binti Ahmad",
      role: UserRole.WORKER,
      workerProfile: {
        create: {
          headline: "Bilingual Event Crew & Brand Ambassador (KL / Selangor)",
          bio: "Experienced Klang Valley event crew, roadshow promoter, and VIP registration lead. Punctual, bilingual, and verified across retail & expo activations.",
          phone: "+60123456789",
          languages: ["English", "Bahasa Melayu", "Mandarin"],
          skills: ["Event Crew", "Brand Promoter", "Registration", "Crowd Control", "POS Cashier"],
          passportToken: "demo-aina-sofea",
          isPassportPublic: true,
          passportShowSkills: true,
          passportShowReviews: true,
          passportShowHistory: true,
        },
      },
    },
    include: { workerProfile: true },
  });

  if (!demoWorkerUser.workerProfile) {
    throw new Error("Failed to seed demo WorkerProfile.");
  }

  const demoCrewUser = await prisma.user.upsert({
    where: { email: "demo-crew@jomparttime.my" },
    update: {
      fullName: "Marcus Lim Jun Jie",
      role: UserRole.WORKER,
      workerProfile: {
        update: {
          headline: "Part-Time Tech Expo Usher & Logistics Crew",
          bio: "Reliable Klang Valley logistics and ushering crew available for weekend expos.",
          phone: "+60167778899",
          languages: ["English", "Bahasa Melayu", "Cantonese"],
          skills: ["Usher", "Logistics", "Event Setup"],
          passportToken: "demo-marcus-lim",
          isPassportPublic: true,
          passportShowSkills: true,
          passportShowReviews: true,
          passportShowHistory: true,
        },
      },
    },
    create: {
      email: "demo-crew@jomparttime.my",
      fullName: "Marcus Lim Jun Jie",
      role: UserRole.WORKER,
      workerProfile: {
        create: {
          headline: "Part-Time Tech Expo Usher & Logistics Crew",
          bio: "Reliable Klang Valley logistics and ushering crew available for weekend expos.",
          phone: "+60167778899",
          languages: ["English", "Bahasa Melayu", "Cantonese"],
          skills: ["Usher", "Logistics", "Event Setup"],
          passportToken: "demo-marcus-lim",
          isPassportPublic: true,
          passportShowSkills: true,
          passportShowReviews: true,
          passportShowHistory: true,
        },
      },
    },
    include: { workerProfile: true },
  });

  if (!demoCrewUser.workerProfile) {
    throw new Error("Failed to seed demo-crew WorkerProfile.");
  }

  const empId = demoEmployerUser.employerProfile.id;
  const workerId = demoWorkerUser.workerProfile.id;
  const crewId = demoCrewUser.workerProfile.id;

  // 3. Three Completed & VERIFIED Past Shifts (22.5 hrs, 3 shifts, 4.7★)
  const verifiedPastShifts = [
    {
      job: {
        id: "demo-job-klcc-tech-expo",
        title: "KLCC Tech Expo Registration Crew",
        description: "Managed VIP check-in counters, badge printing, and exhibitor enquiries at KLCC Convention Centre.",
        category: "Event Crew",
        venue: "Kuala Lumpur Convention Centre (KLCC)",
        address: "Kuala Lumpur City Centre, 50088 Kuala Lumpur",
        latitude: 3.1536,
        longitude: 101.7133,
        startAt: mytDate(-35, 9, 0),
        endAt: mytDate(-35, 17, 0),
        hourlyRate: "16.00",
        totalPayment: "128.00",
        requiredWorkers: 6,
        dressCode: "Black polo, dark slacks, covered shoes",
        instructions: "Report at Hall 2 registration desk at 08:45 MYT.",
        status: JobStatus.CLOSED,
      },
      verifiedHours: "8.00",
      employerReview: {
        rating: 5,
        tags: ["Punctual", "Zero FFK", "Proactive"],
        comment: "Aina handled the morning registration rush calmly and kept zero queue backlog.",
      },
      workerReview: {
        rating: 5,
        tags: ["Prompt Payment", "Clear Briefing", "Organised Event"],
        comment: "Great PIC coordination and allowance was settled within 48 hours.",
      },
    },
    {
      job: {
        id: "demo-job-midvalley-beauty",
        title: "Mid Valley Beauty Roadshow Promoter",
        description: "Sampled skincare kits, explained promo tiers, and recorded POS redemptions at Centre Court.",
        category: "Brand Promoter",
        venue: "Mid Valley Megamall, Kuala Lumpur",
        address: "Mid Valley City, Lingkaran Syed Putra, 59200 Kuala Lumpur",
        latitude: 3.1178,
        longitude: 101.6774,
        startAt: mytDate(-21, 10, 0),
        endAt: mytDate(-21, 18, 0),
        hourlyRate: "18.00",
        totalPayment: "144.00",
        requiredWorkers: 4,
        dressCode: "White collared shirt & black trousers",
        instructions: "Collect brand apron from Booth B at 09:45 MYT.",
        status: JobStatus.CLOSED,
      },
      verifiedHours: "8.00",
      employerReview: {
        rating: 5,
        tags: ["Professional", "Good Communication", "Reliable"],
        comment: "Strong bilingual engagement with shoppers and hit daily sampling targets.",
      },
      workerReview: null,
    },
    {
      job: {
        id: "demo-job-sunway-launch",
        title: "Sunway Pyramid Brand Launch Usher",
        description: "Guided media guests, managed photo wall flow, and assisted emcee cueing.",
        category: "Usher",
        venue: "Sunway Pyramid Orange Atrium, Selangor",
        address: "3, Jalan PJS 11/15, Bandar Sunway, 47500 Petaling Jaya",
        latitude: 3.073,
        longitude: 101.607,
        startAt: mytDate(-10, 11, 0),
        endAt: mytDate(-10, 17, 30),
        hourlyRate: "16.00",
        totalPayment: "104.00",
        requiredWorkers: 5,
        dressCode: "All black smart casual",
        instructions: "Meet PIC Hafiz at Orange Atrium backstage.",
        status: JobStatus.CLOSED,
      },
      verifiedHours: "6.50",
      employerReview: {
        rating: 4,
        tags: ["Team Player", "Fast Learner"],
        comment: "Quick to adapt to last-minute stage schedule adjustments.",
      },
      workerReview: null,
    },
  ];

  for (const item of verifiedPastShifts) {
    const job = await upsertJob(empId, item.job);
    const app = await prisma.application.upsert({
      where: { jobId_workerId: { jobId: job.id, workerId } },
      update: { status: ApplicationStatus.ACCEPTED },
      create: {
        jobId: job.id,
        workerId,
        status: ApplicationStatus.ACCEPTED,
      },
    });
    const att = await prisma.attendance.upsert({
      where: { applicationId: app.id },
      update: {
        workerId,
        status: AttendanceStatus.VERIFIED,
        checkInAt: item.job.startAt,
        checkOutAt: item.job.endAt,
        checkInVenue: item.job.venue,
        checkOutVenue: item.job.venue,
        verifiedHours: item.verifiedHours,
        verificationStatus: AttendanceVerificationStatus.VERIFIED,
        verifiedByUserId: demoEmployerUser.id,
        verifiedAt: item.job.endAt,
        verificationNote: "Verified by PIC Hafiz Rahman",
      },
      create: {
        applicationId: app.id,
        workerId,
        status: AttendanceStatus.VERIFIED,
        checkInAt: item.job.startAt,
        checkOutAt: item.job.endAt,
        checkInVenue: item.job.venue,
        checkOutVenue: item.job.venue,
        verifiedHours: item.verifiedHours,
        verificationStatus: AttendanceVerificationStatus.VERIFIED,
        verifiedByUserId: demoEmployerUser.id,
        verifiedAt: item.job.endAt,
        verificationNote: "Verified by PIC Hafiz Rahman",
      },
    });

    await prisma.review.upsert({
      where: {
        attendanceId_direction: {
          attendanceId: att.id,
          direction: ReviewDirection.EMPLOYER_TO_WORKER,
        },
      },
      update: {
        authorUserId: demoEmployerUser.id,
        rating: item.employerReview.rating,
        tags: item.employerReview.tags,
        comment: item.employerReview.comment,
        isPublished: true,
        moderationStatus: ReviewModerationStatus.NONE,
        reportedAt: null,
        reportedByUserId: null,
        reportReason: null,
      },
      create: {
        attendanceId: att.id,
        applicationId: app.id,
        authorUserId: demoEmployerUser.id,
        workerId,
        employerId: empId,
        direction: ReviewDirection.EMPLOYER_TO_WORKER,
        rating: item.employerReview.rating,
        tags: item.employerReview.tags,
        comment: item.employerReview.comment,
        isPublished: true,
      },
    });

    if (item.workerReview) {
      await prisma.review.upsert({
        where: {
          attendanceId_direction: {
            attendanceId: att.id,
            direction: ReviewDirection.WORKER_TO_EMPLOYER,
          },
        },
        update: {
          authorUserId: demoWorkerUser.id,
          rating: item.workerReview.rating,
          tags: item.workerReview.tags,
          comment: item.workerReview.comment,
          isPublished: true,
          moderationStatus: ReviewModerationStatus.NONE,
          reportedAt: null,
          reportedByUserId: null,
          reportReason: null,
        },
        create: {
          attendanceId: att.id,
          applicationId: app.id,
          authorUserId: demoWorkerUser.id,
          workerId,
          employerId: empId,
          direction: ReviewDirection.WORKER_TO_EMPLOYER,
          rating: item.workerReview.rating,
          tags: item.workerReview.tags,
          comment: item.workerReview.comment,
          isPublished: true,
        },
      });
    }
  }

  // 4. Yesterday's CHECKED_OUT shift ready for live PIC Verify + Mutual Reviews
  const pavilionJob = await upsertJob(empId, {
    id: "demo-job-pavilion-popup",
    title: "Pavilion KL Weekend Pop-Up Crew",
    description:
      "Support weekend pop-up booth operations, merchandise restocking, and queue management.",
    category: "Event Crew",
    venue: "Pavilion KL, Bukit Bintang",
    address: "168, Jalan Bukit Bintang, 55100 Kuala Lumpur",
    latitude: 3.1489,
    longitude: 101.7133,
    startAt: mytDate(-1, 10, 0),
    endAt: mytDate(-1, 18, 0),
    hourlyRate: "15.00",
    totalPayment: "120.00",
    requiredWorkers: 4,
    dressCode: "Black tee and jeans, covered sneakers",
    instructions: "Report at Centre Court concierge 15 mins before shift.",
    status: JobStatus.OPEN,
  });

  const pavilionApp = await prisma.application.upsert({
    where: { jobId_workerId: { jobId: pavilionJob.id, workerId } },
    update: { status: ApplicationStatus.ACCEPTED },
    create: {
      jobId: pavilionJob.id,
      workerId,
      status: ApplicationStatus.ACCEPTED,
    },
  });

  const pavilionAttendance = await prisma.attendance.upsert({
    where: { applicationId: pavilionApp.id },
    update: {
      workerId,
      status: AttendanceStatus.CHECKED_OUT,
      checkInAt: mytDate(-1, 10, 0),
      checkOutAt: mytDate(-1, 18, 0),
      checkInVenue: "Pavilion KL, Bukit Bintang",
      checkOutVenue: "Pavilion KL, Bukit Bintang",
      verifiedHours: "8.00",
      verificationStatus: AttendanceVerificationStatus.PENDING,
      verifiedByUserId: null,
      verifiedAt: null,
      verificationNote: null,
    },
    create: {
      applicationId: pavilionApp.id,
      workerId,
      status: AttendanceStatus.CHECKED_OUT,
      checkInAt: mytDate(-1, 10, 0),
      checkOutAt: mytDate(-1, 18, 0),
      checkInVenue: "Pavilion KL, Bukit Bintang",
      checkOutVenue: "Pavilion KL, Bukit Bintang",
      verifiedHours: "8.00",
      verificationStatus: AttendanceVerificationStatus.PENDING,
    },
  });

  // Reset any reviews on Pavilion shift so both Demo Worker and Demo Employer have a live "To review" task
  await prisma.review.deleteMany({
    where: { attendanceId: pavilionAttendance.id },
  });

  // 5. Tomorrow's Confirmed Shift (Live Camera Check-In ready + Marcus Lim PENDING applicant)
  const tomorrowJob = await upsertJob(empId, {
    id: "demo-job-midvalley-crew-tomorrow",
    title: "Mid Valley Megamall Event Crew",
    description:
      "Coordinate visitor registration, distribute event packs, and assist booth hosts at Centre Court.",
    category: "Event Crew",
    venue: "Mid Valley Megamall Centre Court, Kuala Lumpur",
    address: "Lingkaran Syed Putra, Mid Valley City, 59200 Kuala Lumpur",
    latitude: 3.1185,
    longitude: 101.677,
    startAt: mytDate(1, 10, 0),
    endAt: mytDate(1, 18, 0),
    hourlyRate: "15.00",
    totalPayment: "120.00",
    requiredWorkers: 6,
    dressCode: "Plain black tee, dark long pants, covered shoes",
    instructions: "Report at Centre Court information counter at 09:45 MYT.",
    status: JobStatus.OPEN,
  });

  const tomorrowWorkerApp = await prisma.application.upsert({
    where: { jobId_workerId: { jobId: tomorrowJob.id, workerId } },
    update: { status: ApplicationStatus.ACCEPTED },
    create: {
      jobId: tomorrowJob.id,
      workerId,
      status: ApplicationStatus.ACCEPTED,
    },
  });

  await prisma.attendance.upsert({
    where: { applicationId: tomorrowWorkerApp.id },
    update: {
      workerId,
      status: AttendanceStatus.NOT_STARTED,
      checkInAt: null,
      checkOutAt: null,
      verifiedHours: null,
      verificationStatus: AttendanceVerificationStatus.PENDING,
      verifiedByUserId: null,
      verifiedAt: null,
      verificationNote: null,
    },
    create: {
      applicationId: tomorrowWorkerApp.id,
      workerId,
      status: AttendanceStatus.NOT_STARTED,
      verificationStatus: AttendanceVerificationStatus.PENDING,
    },
  });

  await prisma.application.upsert({
    where: { jobId_workerId: { jobId: tomorrowJob.id, workerId: crewId } },
    update: { status: ApplicationStatus.PENDING },
    create: {
      jobId: tomorrowJob.id,
      workerId: crewId,
      status: ApplicationStatus.PENDING,
    },
  });

  // 6. Three Upcoming OPEN Marketplace Shifts (unapplied by demo-worker)
  const openMarketplaceShifts = [
    {
      id: "demo-job-oneutama-fashion",
      title: "One Utama Fashion Roadshow Promoter",
      description:
        "Engage shoppers at LG Oval concourse, hand out lookbooks, and guide VIP fitting room bookings.",
      category: "Brand Promoter",
      venue: "1 Utama Shopping Centre, Petaling Jaya",
      address: "1, Lebuh Bandar Utama, Bandar Utama, 47800 Petaling Jaya, Selangor",
      latitude: 3.1502,
      longitude: 101.6156,
      startAt: mytDate(1, 13, 0),
      endAt: mytDate(1, 20, 0),
      hourlyRate: "16.00",
      totalPayment: "112.00",
      requiredWorkers: 4,
      dressCode: "Smart black attire, comfortable covered shoes",
      instructions: "Meet PIC Hafiz at LG Oval concierge at 12:40 MYT.",
      status: JobStatus.OPEN,
    },
    {
      id: "demo-job-klcc-ambassador",
      title: "Suria KLCC Brand Ambassador",
      description:
        "Represent flagship lifestyle brand at Concourse Level, run product demos, and capture QR sign-ups.",
      category: "Brand Promoter",
      venue: "Suria KLCC, Kuala Lumpur",
      address: "241, Petronas Twin Tower, Kuala Lumpur City Centre, 50088 Kuala Lumpur",
      latitude: 3.1579,
      longitude: 101.7123,
      startAt: mytDate(4, 10, 0),
      endAt: mytDate(4, 19, 0),
      hourlyRate: "18.00",
      totalPayment: "162.00",
      requiredWorkers: 3,
      dressCode: "Provided polo + black slacks",
      instructions: "Bring NRIC for mall pass registration at Concourse Desk.",
      status: JobStatus.OPEN,
    },
    {
      id: "demo-job-sunway-velocity",
      title: "Sunway Velocity Expo Usher",
      description:
        "Direct expo attendees, scan QR passes at main atrium entrance, and support stage transitions.",
      category: "Usher",
      venue: "Sunway Velocity Mall, Cheras",
      address: "Lingkaran SV, Sunway Velocity, 55100 Kuala Lumpur",
      latitude: 3.128,
      longitude: 101.7239,
      startAt: mytDate(6, 9, 0),
      endAt: mytDate(6, 17, 0),
      hourlyRate: "14.00",
      totalPayment: "112.00",
      requiredWorkers: 5,
      dressCode: "White shirt, black pants, black shoes",
      instructions: "Gather at Main Atrium Ground Floor at 08:45 MYT.",
      status: JobStatus.OPEN,
    },
  ];

  for (const shift of openMarketplaceShifts) {
    const job = await upsertJob(empId, shift);
    // Keep these unapplied by demo-worker so conflict check & apply demos remain repeatable
    await prisma.application.deleteMany({
      where: { jobId: job.id, workerId },
    });
  }

  // 7. External Chat Captures (JobCapture) for Demo Worker
  await prisma.jobCapture.upsert({
    where: { id: "demo-cap-trx-whatsapp" },
    update: {
      workerId,
      source: JobCaptureSource.WHATSAPP,
      originalText:
        "TRX Mall Coffee Tasting Promoter, +3 days 10am-6pm, RM15/hr, smart casual black tee, report at Ground Floor Atrium.",
      commitmentStatus: CommitmentStatus.CONFIRMED,
      jobTitle: "TRX Mall Coffee Tasting Promoter",
      companyName: "Artisan Brew Malaysia",
      venue: "The Exchange TRX, Kuala Lumpur",
      startAt: mytDate(3, 10, 0),
      endAt: mytDate(3, 18, 0),
      hourlyRate: "15.00",
      dressCode: "Smart casual black tee",
      reportingInstructions: "Report at Ground Floor Atrium 15 mins prior.",
      extractedData: {
        jobTitle: "TRX Mall Coffee Tasting Promoter",
        companyName: "Artisan Brew Malaysia",
        venue: "The Exchange TRX, Kuala Lumpur",
        jobDate: mytDateString(3),
        startTime: "10:00",
        endTime: "18:00",
        hourlyRate: 15,
        payUnit: "HOURLY",
        currency: "MYR",
        dressCode: "Smart casual black tee",
        reportingInstructions: "Report at Ground Floor Atrium 15 mins prior.",
        isConfirmedOffer: true,
      },
    },
    create: {
      id: "demo-cap-trx-whatsapp",
      workerId,
      source: JobCaptureSource.WHATSAPP,
      originalText:
        "TRX Mall Coffee Tasting Promoter, +3 days 10am-6pm, RM15/hr, smart casual black tee, report at Ground Floor Atrium.",
      commitmentStatus: CommitmentStatus.CONFIRMED,
      jobTitle: "TRX Mall Coffee Tasting Promoter",
      companyName: "Artisan Brew Malaysia",
      venue: "The Exchange TRX, Kuala Lumpur",
      startAt: mytDate(3, 10, 0),
      endAt: mytDate(3, 18, 0),
      hourlyRate: "15.00",
      dressCode: "Smart casual black tee",
      reportingInstructions: "Report at Ground Floor Atrium 15 mins prior.",
      extractedData: {
        jobTitle: "TRX Mall Coffee Tasting Promoter",
        companyName: "Artisan Brew Malaysia",
        venue: "The Exchange TRX, Kuala Lumpur",
        jobDate: mytDateString(3),
        startTime: "10:00",
        endTime: "18:00",
        hourlyRate: 15,
        payUnit: "HOURLY",
        currency: "MYR",
        dressCode: "Smart casual black tee",
        reportingInstructions: "Report at Ground Floor Atrium 15 mins prior.",
        isConfirmedOffer: true,
      },
    },
  });

  await prisma.jobCapture.upsert({
    where: { id: "demo-cap-bukit-bintang-tg" },
    update: {
      workerId,
      source: JobCaptureSource.TELEGRAM,
      originalText: "esok 2pm-9pm Bukit Bintang confirm ah, RM15/hr, black tee",
      commitmentStatus: CommitmentStatus.PENDING_CONFIRMATION,
      jobTitle: "Bukit Bintang Street Activation Crew",
      companyName: null,
      venue: "Bukit Bintang, Kuala Lumpur",
      startAt: mytDate(1, 14, 0),
      endAt: mytDate(1, 21, 0),
      hourlyRate: "15.00",
      dressCode: "Black tee",
      reportingInstructions: null,
      extractedData: {
        jobTitle: "Bukit Bintang Street Activation Crew",
        companyName: null,
        venue: "Bukit Bintang, Kuala Lumpur",
        jobDate: mytDateString(1),
        startTime: "14:00",
        endTime: "21:00",
        hourlyRate: 15,
        payUnit: "HOURLY",
        currency: "MYR",
        dressCode: "Black tee",
        reportingInstructions: null,
        isConfirmedOffer: false,
      },
    },
    create: {
      id: "demo-cap-bukit-bintang-tg",
      workerId,
      source: JobCaptureSource.TELEGRAM,
      originalText: "esok 2pm-9pm Bukit Bintang confirm ah, RM15/hr, black tee",
      commitmentStatus: CommitmentStatus.PENDING_CONFIRMATION,
      jobTitle: "Bukit Bintang Street Activation Crew",
      companyName: null,
      venue: "Bukit Bintang, Kuala Lumpur",
      startAt: mytDate(1, 14, 0),
      endAt: mytDate(1, 21, 0),
      hourlyRate: "15.00",
      dressCode: "Black tee",
      reportingInstructions: null,
      extractedData: {
        jobTitle: "Bukit Bintang Street Activation Crew",
        companyName: null,
        venue: "Bukit Bintang, Kuala Lumpur",
        jobDate: mytDateString(1),
        startTime: "14:00",
        endTime: "21:00",
        hourlyRate: 15,
        payUnit: "HOURLY",
        currency: "MYR",
        dressCode: "Black tee",
        reportingInstructions: null,
        isConfirmedOffer: false,
      },
    },
  });

  // 8. One DRAFT Employer Job (for Employer /bot Demo)
  await upsertJob(empId, {
    id: "demo-job-ioi-draft",
    title: "IOI City Mall Weekend Booth Crew",
    description:
      "Drafted from Employer Bot: weekend interactive booth crew for product demos and crowd flow.",
    category: "Event Crew",
    venue: "IOI City Mall, Putrajaya",
    address: "Lebuh IRC, IOI Resort City, 62502 Putrajaya",
    latitude: 2.9708,
    longitude: 101.7138,
    startAt: mytDate(8, 10, 0),
    endAt: mytDate(8, 20, 0),
    hourlyRate: "15.00",
    totalPayment: "150.00",
    requiredWorkers: 4,
    dressCode: "Plain black tee, dark jeans, covered shoes",
    instructions: "Report at East Court Concierge 20 minutes before shift.",
    status: JobStatus.DRAFT,
  });

  // 9. Visualisation-rich history: verified shifts spread across months with
  //    varied ratings (both directions), applications spread over the last two
  //    weeks, and upcoming shifts with partially filled seats + a pending decision.
  type HistoryReview = { rating: number; tags: string[]; comment: string };
  const historyBase = {
    category: "Event Crew",
    dressCode: "Black tee, dark jeans, covered shoes",
    instructions: "Report to the PIC at the event counter 15 minutes before shift.",
  };
  const historyShifts: Array<{
    id: string;
    title: string;
    venue: string;
    address: string;
    latitude: number;
    longitude: number;
    day: number;
    startHour: number;
    endHour: number;
    hourlyRate: string;
    worker: "aina" | "crew";
    picReview: HistoryReview;
    workerReview: HistoryReview;
  }> = [
    {
      id: "demo-hist-bukitjalil-run",
      title: "Bukit Jalil Charity Run Marshal",
      venue: "Bukit Jalil National Stadium",
      address: "Bukit Jalil, 57000 Kuala Lumpur",
      latitude: 3.0548,
      longitude: 101.6911,
      day: -140,
      startHour: 6,
      endHour: 12,
      hourlyRate: "15.00",
      worker: "aina",
      picReview: { rating: 4, tags: ["Punctual", "Team Player"], comment: "Reliable marshal on a long route, kept runners safe at the water station." },
      workerReview: { rating: 4, tags: ["Clear Briefing", "Fair Treatment"], comment: "Briefing was clear; breakfast came a little late." },
    },
    {
      id: "demo-hist-mitec-bookfair",
      title: "MITEC Book Fair Cashier Assistant",
      venue: "MITEC, Kuala Lumpur",
      address: "Jalan Dutamas 2, 50480 Kuala Lumpur",
      latitude: 3.1847,
      longitude: 101.6655,
      day: -110,
      startHour: 10,
      endHour: 18,
      hourlyRate: "14.00",
      worker: "aina",
      picReview: { rating: 5, tags: ["Reliable", "Good Communication", "Fast Learner"], comment: "Picked up the POS system in minutes and handled the weekend crowd." },
      workerReview: { rating: 3, tags: ["Accurate Job Info"], comment: "Job was as described, but payment took two weeks." },
    },
    {
      id: "demo-hist-ioi-merdeka",
      title: "IOI City Merdeka Roadshow Crew",
      venue: "IOI City Mall, Putrajaya",
      address: "Lebuh IRC, 62502 Putrajaya",
      latitude: 2.9708,
      longitude: 101.7138,
      day: -80,
      startHour: 11,
      endHour: 19,
      hourlyRate: "15.00",
      worker: "aina",
      picReview: { rating: 4, tags: ["Professional", "Proactive"], comment: "Engaged shoppers well at the games booth." },
      workerReview: { rating: 5, tags: ["Prompt Payment", "Responsive PIC"], comment: "Paid the same week and the PIC was always reachable." },
    },
    {
      id: "demo-hist-pavilion-xmas",
      title: "Pavilion KL Christmas Light-Up Usher",
      venue: "Pavilion Kuala Lumpur",
      address: "168 Jalan Bukit Bintang, 55100 Kuala Lumpur",
      latitude: 3.149,
      longitude: 101.7134,
      day: -18,
      startHour: 16,
      endHour: 22,
      hourlyRate: "17.00",
      worker: "aina",
      picReview: { rating: 5, tags: ["Punctual", "Zero FFK"], comment: "Managed the queue barrier perfectly during the light-up countdown." },
      workerReview: { rating: 4, tags: ["Organised Event"], comment: "Well organised event, short breaks though." },
    },
    {
      id: "demo-hist-crew-trx",
      title: "TRX Exchange Product Sampling Crew",
      venue: "The Exchange TRX",
      address: "Persiaran TRX, 55188 Kuala Lumpur",
      latitude: 3.1424,
      longitude: 101.7188,
      day: -60,
      startHour: 12,
      endHour: 20,
      hourlyRate: "16.00",
      worker: "crew",
      picReview: { rating: 3, tags: ["Team Player"], comment: "Good with the team, but arrived 15 minutes late." },
      workerReview: { rating: 4, tags: ["Clear Briefing", "Professional"], comment: "Organised briefing and fair breaks." },
    },
    {
      id: "demo-hist-crew-klcc-auto",
      title: "KLCC Auto Show Registration Crew",
      venue: "Kuala Lumpur Convention Centre (KLCC)",
      address: "Kuala Lumpur City Centre, 50088 Kuala Lumpur",
      latitude: 3.1536,
      longitude: 101.7133,
      day: -28,
      startHour: 9,
      endHour: 17,
      hourlyRate: "16.00",
      worker: "crew",
      picReview: { rating: 4, tags: ["Punctual", "Reliable"], comment: "Steady and accurate at the registration desk." },
      workerReview: { rating: 2, tags: ["Accurate Job Info"], comment: "Shift ran an hour over without notice." },
    },
    {
      id: "demo-hist-crew-sunway-lagoon",
      title: "Sunway Lagoon Night Event Crew",
      venue: "Sunway Lagoon",
      address: "3 Jalan PJS 11/11, 47500 Petaling Jaya",
      latitude: 3.0697,
      longitude: 101.6071,
      day: -12,
      startHour: 17,
      endHour: 23,
      hourlyRate: "18.00",
      worker: "crew",
      picReview: { rating: 5, tags: ["Proactive", "Good Communication"], comment: "Took initiative during the rain delay and redirected guests." },
      workerReview: { rating: 5, tags: ["Prompt Payment", "Fair Treatment"], comment: "Great PIC, paid on the night." },
    },
  ];

  for (const [index, shift] of historyShifts.entries()) {
    const startAt = mytDate(shift.day, shift.startHour);
    const endAt = mytDate(shift.day, shift.endHour);
    const hours = shift.endHour - shift.startHour;
    const job = await upsertJob(empId, {
      ...historyBase,
      id: shift.id,
      title: shift.title,
      description: `${shift.title} at ${shift.venue}.`,
      venue: shift.venue,
      address: shift.address,
      latitude: shift.latitude,
      longitude: shift.longitude,
      startAt,
      endAt,
      hourlyRate: shift.hourlyRate,
      totalPayment: (Number(shift.hourlyRate) * hours).toFixed(2),
      requiredWorkers: 4,
      status: JobStatus.CLOSED,
    });
    const shiftWorkerId = shift.worker === "aina" ? workerId : crewId;
    const workerUserId = shift.worker === "aina" ? demoWorkerUser.id : demoCrewUser.id;
    const appliedAt = mytDate(shift.day - 5 - (index % 3), 20);
    const app = await prisma.application.upsert({
      where: { jobId_workerId: { jobId: job.id, workerId: shiftWorkerId } },
      update: { status: ApplicationStatus.ACCEPTED, appliedAt },
      create: { jobId: job.id, workerId: shiftWorkerId, status: ApplicationStatus.ACCEPTED, appliedAt },
    });
    const attendanceData = {
      workerId: shiftWorkerId,
      status: AttendanceStatus.VERIFIED,
      checkInAt: startAt,
      checkOutAt: endAt,
      checkInVenue: shift.venue,
      checkOutVenue: shift.venue,
      verifiedHours: hours.toFixed(2),
      verificationStatus: AttendanceVerificationStatus.VERIFIED,
      verifiedByUserId: demoEmployerUser.id,
      verifiedAt: endAt,
      verificationNote: "Verified by PIC Hafiz Rahman",
    };
    const att = await prisma.attendance.upsert({
      where: { applicationId: app.id },
      update: attendanceData,
      create: { applicationId: app.id, ...attendanceData },
    });
    const reviews = [
      { direction: ReviewDirection.EMPLOYER_TO_WORKER, authorUserId: demoEmployerUser.id, review: shift.picReview },
      { direction: ReviewDirection.WORKER_TO_EMPLOYER, authorUserId: workerUserId, review: shift.workerReview },
    ];
    for (const { direction, authorUserId, review } of reviews) {
      await prisma.review.upsert({
        where: { attendanceId_direction: { attendanceId: att.id, direction } },
        update: { authorUserId, rating: review.rating, tags: review.tags, comment: review.comment, isPublished: true },
        create: {
          attendanceId: att.id,
          applicationId: app.id,
          authorUserId,
          workerId: shiftWorkerId,
          employerId: empId,
          direction,
          rating: review.rating,
          tags: review.tags,
          comment: review.comment,
          isPublished: true,
        },
      });
    }
  }

  // Upcoming shifts: one partially filled (2/4), one with pending decisions.
  const upcomingBase = {
    ...historyBase,
    category: "Promoter",
    requiredWorkers: 4,
    status: JobStatus.OPEN,
  };
  const bangsarJob = await upsertJob(empId, {
    ...upcomingBase,
    id: "demo-upcoming-bangsar-market",
    title: "Bangsar Village Weekend Market Promoter",
    description: "Promote artisan food stalls and hand out tasting vouchers.",
    venue: "Bangsar Village",
    address: "1 Jalan Telawi 1, Bangsar Baru, 59100 Kuala Lumpur",
    latitude: 3.1301,
    longitude: 101.6709,
    startAt: mytDate(5, 10),
    endAt: mytDate(5, 18),
    hourlyRate: "16.00",
    totalPayment: "128.00",
  });
  const ttdiJob = await upsertJob(empId, {
    ...upcomingBase,
    id: "demo-upcoming-ttdi-fun-run",
    title: "TTDI Park Family Fun Run Crew",
    description: "Registration and water-station crew for a family fun run.",
    venue: "Taman Tun Dr Ismail Park",
    address: "Jalan Tun Mohd Fuad, TTDI, 60000 Kuala Lumpur",
    latitude: 3.1442,
    longitude: 101.6247,
    startAt: mytDate(6, 6),
    endAt: mytDate(6, 12),
    hourlyRate: "15.00",
    totalPayment: "90.00",
  });
  const upcomingApplications = [
    { jobId: bangsarJob.id, worker: workerId, status: ApplicationStatus.ACCEPTED, appliedAt: mytDate(-9, 21) },
    { jobId: bangsarJob.id, worker: crewId, status: ApplicationStatus.ACCEPTED, appliedAt: mytDate(-6, 13) },
    { jobId: ttdiJob.id, worker: workerId, status: ApplicationStatus.PENDING, appliedAt: mytDate(-2, 9) },
    { jobId: ttdiJob.id, worker: crewId, status: ApplicationStatus.PENDING, appliedAt: mytDate(-1, 18) },
  ];
  for (const item of upcomingApplications) {
    const app = await prisma.application.upsert({
      where: { jobId_workerId: { jobId: item.jobId, workerId: item.worker } },
      update: { status: item.status, appliedAt: item.appliedAt },
      create: { jobId: item.jobId, workerId: item.worker, status: item.status, appliedAt: item.appliedAt },
    });
    if (item.status === ApplicationStatus.ACCEPTED) {
      await prisma.attendance.upsert({
        where: { applicationId: app.id },
        update: { workerId: item.worker, status: AttendanceStatus.NOT_STARTED },
        create: { applicationId: app.id, workerId: item.worker, status: AttendanceStatus.NOT_STARTED },
      });
    }
  }

  console.log(
    "Seeded legacy accounts, showcase demo accounts (demo-worker, demo-employer, demo-crew), verified shifts, reviews, captures, and draft job."
  );
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
