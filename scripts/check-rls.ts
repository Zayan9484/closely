// Row Level Security check with two real test accounts.
//
// Signs in as user A and user B with the PUBLISHABLE key (exactly what a
// browser could do) and verifies B can't read, list, update, delete or
// insert A's analyses, and that neither user can write to `analyses` or
// change their own plan directly.
//
// Prerequisites:
//  - both test accounts exist and are confirmed
//  - user A has at least one analysis (create one in the app)
//  - add to .env.local (test accounts only, never real ones):
//      RLS_TEST_A_EMAIL=…  RLS_TEST_A_PASSWORD=…
//      RLS_TEST_B_EMAIL=…  RLS_TEST_B_PASSWORD=…
//
//   npm run check:rls
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const creds = {
  a: { email: process.env.RLS_TEST_A_EMAIL, password: process.env.RLS_TEST_A_PASSWORD },
  b: { email: process.env.RLS_TEST_B_EMAIL, password: process.env.RLS_TEST_B_PASSWORD },
};

let failures = 0;
function check(label: string, ok: boolean, detail = "") {
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? ` (${detail})` : ""}`);
}

async function signIn(who: "a" | "b"): Promise<{ client: SupabaseClient; id: string }> {
  const client = createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { email, password } = creds[who];
  const { data, error } = await client.auth.signInWithPassword({ email: email!, password: password! });
  if (error || !data.user) throw new Error(`Couldn't sign in test user ${who.toUpperCase()}: ${error?.code ?? "no user"}`);
  return { client, id: data.user.id };
}

async function main() {
  if (!url || !key || !creds.a.email || !creds.a.password || !creds.b.email || !creds.b.password) {
    console.error("Missing Supabase env or RLS_TEST_* credentials in .env.local. See the comment at the top of this file.");
    process.exit(1);
  }

  const A = await signIn("a");
  const B = await signIn("b");
  check("test users are different accounts", A.id !== B.id);

  const { data: aRows, error: aErr } = await A.client.from("analyses").select("id, status").limit(1);
  if (aErr || !aRows?.length) {
    console.error("User A has no analyses. Create one in the app first.");
    process.exit(1);
  }
  const target = aRows[0].id as string;

  const byId = await B.client.from("analyses").select("id").eq("id", target);
  check("B cannot read A's analysis by id", !byId.error && byId.data?.length === 0);

  const list = await B.client.from("analyses").select("id, user_id");
  check(
    "B's list contains none of A's analyses",
    !list.error && (list.data ?? []).every((r) => r.user_id === B.id),
    `${list.data?.length ?? 0} rows visible`
  );

  const del = await B.client.from("analyses").delete({ count: "exact" }).eq("id", target);
  check("B cannot delete A's analysis", (del.count ?? 0) === 0);

  const upd = await B.client.from("analyses").update({ title: "hijacked" }, { count: "exact" }).eq("id", target);
  check("B cannot update A's analysis", (upd.count ?? 0) === 0);

  const ownUpd = await A.client.from("analyses").update({ status: "failed" }, { count: "exact" }).eq("id", target);
  check("A cannot update their own analysis (no update policy)", (ownUpd.count ?? 0) === 0);

  const ins = await B.client.from("analyses").insert({
    user_id: B.id,
    title: "direct insert",
    transcript: "x".repeat(250),
    status: "completed",
  });
  check("B cannot insert analyses directly", Boolean(ins.error));

  const insForA = await B.client.from("analyses").insert({
    user_id: A.id,
    title: "insert for A",
    transcript: "x".repeat(250),
  });
  check("B cannot insert analyses for A", Boolean(insForA.error));

  const plan = await B.client.from("profiles").update({ plan: "business" }, { count: "exact" }).eq("id", B.id);
  check("B cannot change their own plan", (plan.count ?? 0) === 0);

  const otherProfile = await B.client.from("profiles").select("id").eq("id", A.id);
  check("B cannot read A's profile", !otherProfile.error && otherProfile.data?.length === 0);

  const stillThere = await A.client.from("analyses").select("id").eq("id", target);
  check("A's analysis is unchanged and still readable by A", stillThere.data?.length === 1);

  console.log(failures ? `\n${failures} check(s) failed.` : "\nAll RLS checks passed.");
  process.exit(failures ? 1 : 0);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : "Unexpected error");
  process.exit(1);
});
