// End-to-end test session for the browser, without typing any password.
//
//   npm run e2e-session -- <out-file>     create (or reuse) the E2E test user, write a one-time
//                                         sign-in URL for http://127.0.0.1:3100 to <out-file>
//   npm run e2e-session -- --cleanup      delete the E2E user's analyses and the user itself
//
// The user is created with the Supabase secret key, email pre-confirmed and
// no password. The sign-in URL goes through the app's own /auth/confirm route
// (magic-link token), expires quickly and works once. Nothing secret is printed.
import { writeFileSync } from "node:fs";

import { createClient } from "@supabase/supabase-js";

const EMAIL = "e2e-tester@closely.test";
const ORIGIN = process.env.E2E_ORIGIN ?? "http://127.0.0.1:3100";

const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function findUser() {
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error("Couldn't list users.");
    const hit = data.users.find((u) => u.email === EMAIL);
    if (hit) return hit;
    if (data.users.length < 200) return null;
  }
  return null;
}

async function main() {
  if (process.argv.includes("--cleanup")) {
    const user = await findUser();
    if (!user) return console.log("No E2E user to clean up.");
    const { error: delRows } = await admin.from("analyses").delete().eq("user_id", user.id);
    if (delRows) throw new Error("Couldn't delete the E2E user's analyses.");
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) throw new Error("Couldn't delete the E2E user.");
    return console.log("E2E user and its analyses deleted.");
  }

  const out = process.argv[2];
  if (!out) throw new Error("Usage: npm run e2e-session -- <out-file>");
  let user = await findUser();
  if (!user) {
    const { data, error } = await admin.auth.admin.createUser({ email: EMAIL, email_confirm: true, user_metadata: { full_name: "E2E Tester" } });
    if (error || !data.user) throw new Error("Couldn't create the E2E user.");
    user = data.user;
    console.log("Created the E2E test user.");
  }
  const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email: EMAIL });
  if (error || !data.properties?.hashed_token) throw new Error("Couldn't generate a sign-in link.");
  const url = `${ORIGIN}/auth/confirm?token_hash=${data.properties.hashed_token}&type=magiclink&next=/dashboard`;
  writeFileSync(out, url);
  console.log(`Sign-in URL written (one-time, expires soon). User id ends ${user.id.slice(-6)}.`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : "Unexpected error");
  process.exit(1);
});
