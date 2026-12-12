import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/app/page-header";
import { ThemeSelector } from "@/components/app/theme-selector";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { getViewer } from "@/lib/data";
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
        <h2 className="text-subheading text-foreground">{title}</h2>
        <p className="mt-1 text-meta text-muted-foreground">{description}</p>
      </div>
      <div>{children}</div>
    </section>
  );
}

export default function SettingsPage() {
  return (
    <div className="space-y-8">
      <PageHeader title="Settings" description="Your profile and preferences." />
      <div>
        <SettingsSection title="Profile" description="Your name and the email address you sign in with.">
          <Suspense fallback={<Skeleton className="h-52 max-w-md rounded-card" />}>
            <ProfileCard />
          </Suspense>
        </SettingsSection>
        <SettingsSection title="Appearance" description="Choose how Closely looks on this device.">
          <ThemeSelector />
        </SettingsSection>
      </div>
    </div>
  );
}

async function ProfileCard() {
  const preview = isPreviewMode();
  const viewer = preview ? null : await getViewer();
  return (
    <div className="max-w-md space-y-4 rounded-card border bg-card p-5">
      <div className="grid gap-1.5">
        <Label htmlFor="settings-name">Full name</Label>
        <Input
          id="settings-name"
          disabled
          defaultValue={viewer?.name ?? ""}
          placeholder={preview ? "Available after sign-in" : undefined}
        />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="settings-email">Email</Label>
        <Input
          id="settings-email"
          type="email"
          disabled
          defaultValue={viewer?.email ?? ""}
          placeholder={preview ? "Available after sign-in" : undefined}
        />
      </div>
      <p className="text-meta text-muted-foreground">
        {preview
          ? "Profile details appear once you're signed in."
          : "Editing your profile isn't available yet. Contact support to change your email."}
      </p>
    </div>
  );
}
