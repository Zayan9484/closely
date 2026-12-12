import type { Metadata } from "next";

import { PageHeader } from "@/components/app/page-header";
import { ThemeSelector } from "@/components/app/theme-selector";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isPreviewMode } from "@/lib/preview";

export const metadata: Metadata = { title: "Settings" };

function SettingsSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-4 border-t py-8 first:border-t-0 first:pt-0 md:grid-cols-[15rem_1fr] md:gap-8">
      <div>
        <h2 className="text-card-title text-foreground">{title}</h2>
        <p className="mt-1 text-body text-pretty text-muted-foreground">{description}</p>
      </div>
      <div>{children}</div>
    </section>
  );
}

export default function SettingsPage() {
  const preview = isPreviewMode();

  return (
    <div className="space-y-8">
      <PageHeader title="Settings" description="Your profile and preferences." />

      <div>
        <SettingsSection title="Profile" description="Your name and the email address you sign in with.">
          <div className="max-w-md space-y-4 rounded-xl border bg-card p-5">
            <div className="grid gap-1.5">
              <Label htmlFor="settings-name">Full name</Label>
              <Input id="settings-name" disabled placeholder={preview ? "Available after sign-in" : undefined} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="settings-email">Email</Label>
              <Input
                id="settings-email"
                type="email"
                disabled
                placeholder={preview ? "Available after sign-in" : undefined}
              />
            </div>
            <div className="flex items-center justify-between gap-3 pt-1">
              <p className="text-meta text-muted-foreground">
                {preview ? "Profile editing turns on once you're signed in." : ""}
              </p>
              <Button disabled>Save changes</Button>
            </div>
          </div>
        </SettingsSection>

        <SettingsSection title="Appearance" description="Choose how CallProof looks on this device.">
          <ThemeSelector />
        </SettingsSection>
      </div>
    </div>
  );
}
