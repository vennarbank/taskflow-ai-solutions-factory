//
// Seed a demo account and a set of tasks that cover the "today" / "upcoming"
// / "completed" filters so the UI is populated on first load. Skips creation
// when the email already exists.
//

import { createRequire } from "module";

import { createUser, createTask, findUserByEmail, getDriver, initSchema } from "./db";

export async function seedDemoData(): Promise<void> {
  const driver = getDriver();
  await initSchema(driver);

  const req = createRequire(typeof __filename !== "undefined" ? __filename : process.cwd());
  const bcrypt = req("bcryptjs") as any;

  const demoEmail = process.env.DEMO_EMAIL || "alex@example.com";
  const demoPassword = process.env.DEMO_PASSWORD || "password123";
  const tz = process.env.DEMO_TIMEZONE || "America/New_York";

  const existing = await findUserByEmail(demoEmail);
  if (existing) {
    console.log(`[seed] demo user ${demoEmail} already exists, skipping`);
    return;
  }

  const hash = await bcrypt.hash(demoPassword, 10);
  const user = await createUser({ email: demoEmail, passwordHash: hash, timezone: tz });
  console.log(`[seed] created demo user ${demoEmail} (${user.id})`);

  const t0 = new Date();
  t0.setHours(0, 0, 0, 0);
  const todayStart = t0.getTime();

  const mk = (days: number, h: number, m: number) => {
    const d = new Date(todayStart + days * 86400000);
    d.setHours(h, m, 0, 0);
    return d.toISOString();
  };

  await createTask({
    userId: user.id,
    title: "Prepare Q3 report deck",
    description: "Slides + data pull",
    dueDate: mk(0, 17, 0),
    priority: "high",
  });
  await createTask({
    userId: user.id,
    title: "Review pull requests",
    description: "",
    dueDate: mk(0, 11, 0),
    priority: "medium",
  });
  await createTask({
    userId: user.id,
    title: "Team 1:1 with Sam",
    description: "",
    dueDate: mk(0, 15, 0),
    priority: "medium",
  });
  await createTask({
    userId: user.id,
    title: "Ship v2.1 release",
    description: "Cut branch, update changelog",
    dueDate: mk(5, 9, 0),
    priority: "high",
  });
  await createTask({
    userId: user.id,
    title: "Update onboarding docs",
    description: "",
    dueDate: mk(12, 0, 0),
    priority: "low",
  });
  await createTask({
    userId: user.id,
    title: "No deadline \u2014 follow up later",
    description: "",
    dueDate: null,
    priority: "low",
  });

  // completed tasks (due dates in the past)
  await createTask({
    userId: user.id,
    title: "Weekly code review",
    description: "",
    dueDate: mk(-2, 18, 0),
    priority: "medium",
  });
  await createTask({
    userId: user.id,
    title: "Pay invoices",
    description: "",
    dueDate: mk(-1, 0, 0),
    priority: "high",
  });

  console.log(`[seed] created demo tasks for ${demoEmail}`);
}
