import type { Metadata } from "next";
import { Suspense } from "react";
import { Palette, UserRound } from "lucide-react";

import { PageHeader } from "@/components/app/page-header";
import { ThemeSelector } from "@/components/app/theme-selector";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { getViewer } from "@/lib/data";
import { isPreviewMode } from "@/lib/preview";

export const metadata: Metadata = { title: "Settings" };

function SettingsSection({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 overflow-hidden rounded-card border bg-card shadow-card">
      <div className="border-b px-6 py-4">
        <h2 className="text-heading text-foreground">{title}</h2>
        <p className="mt-0.5 text-meta text-muted-foreground">{description}</p>
      </div>
      <div className="p-6">{children}</div>
    </section>
  );
}

const sections = [
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "appearance", label: "Appearance", icon: Palette },
];

export default function SettingsPage() {
  return (
    <div className="space-y-8">
      <PageHeader title="Settings" description="Your profile and preferences." />
      <div className="grid gap-8 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <nav aria-label="Settings sections" className="lg:sticky lg:top-24 lg:self-start">
          <ul className="flex gap-1 overflow-x-auto lg:flex-col">
            {sections.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="flex items-center gap-2.5 rounded-control px-3 py-2 text-label whitespace-nowrap text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring"
                >
                  <s.icon className="size-4" aria-hidden="true" />
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="space-y-6">
        <SettingsSection id="profile" title="Profile" description="Your name and the email address you sign in with.">
          <Suspense fallback={<Skeleton className="h-40 max-w-md rounded-card" />}>
            <ProfileCard />
          </Suspense>
        </SettingsSection>
        <SettingsSection id="appearance" title="Appearance" description="Choose how Closely looks on this device.">
          <ThemeSelector />
        </SettingsSection>
        </div>
      </div>
    </div>
  );
}

async function ProfileCard() {
  const preview = isPreviewMode();
  const viewer = preview ? null : await getViewer();
  return (
    <div className="max-w-md space-y-4">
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
