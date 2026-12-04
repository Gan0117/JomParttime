import { PrismaClient, JobStatus, UserRole } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";

const prisma = new PrismaClient();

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

  // If user already exists in Supabase Auth, ensure password & email confirmation match demo credentials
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

async function main() {
  // 0. Ensure Supabase Auth demo accounts exist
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

  // 1. Demo Employer User + EmployerProfile
  const employerUser = await prisma.user.upsert({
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

  if (!employerUser.employerProfile) {
    throw new Error("Failed to seed EmployerProfile.");
  }

  // 2. Demo Worker User + WorkerProfile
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

  // 3. Three Malaysian Part-Time Shifts (Asia/Kuala_Lumpur, UTC+8)
  const employerId = employerUser.employerProfile.id;

  const shifts = [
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
      startAt: new Date("2026-12-12T09:00:00+08:00"),
      endAt: new Date("2026-12-12T18:00:00+08:00"),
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
      startAt: new Date("2026-12-13T10:00:00+08:00"),
      endAt: new Date("2026-12-13T20:00:00+08:00"),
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
      startAt: new Date("2026-12-19T08:30:00+08:00"),
      endAt: new Date("2026-12-19T17:30:00+08:00"),
      hourlyRate: "16.00",
      totalPayment: "144.00",
      requiredWorkers: 6,
      dressCode: "Black blazer or white collared shirt with black slacks",
      instructions: "Gather at Convention Centre Level CP3 foyer at 08:00 MYT.",
      status: JobStatus.OPEN,
    },
  ];

  for (const shift of shifts) {
    await prisma.job.upsert({
      where: { id: shift.id },
      update: {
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

  console.log("Seeded demo employer, demo worker, and 3 Malaysian part-time shifts.");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
