import { createRequire } from "module";
import { authOptions } from "@/lib/auth";

// Load next-auth at runtime so the import never touches env at module load
// time (keeps `next build` / type-check safe).
async function nextAuth() {
  const req = createRequire(typeof __filename !== "undefined" ? __filename : process.cwd());
  const NextAuth = req("next-auth");
  return NextAuth(authOptions);
}

export async function GET(request: Request) {
  const NextAuth = await nextAuth();
  return NextAuth(request as any);
}

export async function POST(request: Request) {
  const req = createRequire(typeof __filename !== "undefined" ? __filename : process.cwd());
  const NextAuth = req("next-auth");
  return NextAuth(authOptions)(request as any);
}
