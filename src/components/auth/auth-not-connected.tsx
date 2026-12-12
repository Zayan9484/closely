import Link from "next/link";

import { FormAlert } from "@/components/auth/form-alert";

/**
 * Preview mode only: shown after a valid submission while authentication
 * isn't connected.
 */
export function AuthNotConnected({ action }: { action: string }) {
  return (
    <FormAlert variant="warning" title={`${action} isn't available in preview`}>
      <p>
        Authentication isn&apos;t connected yet. Your details were checked in the browser only and were not sent or
        stored.
      </p>
      <p>
        <Link href="/dashboard">Explore the dashboard preview</Link>
      </p>
    </FormAlert>
  );
}
