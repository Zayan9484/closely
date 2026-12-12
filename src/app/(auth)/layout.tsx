import { Logo } from "@/components/brand/logo";

/** Centered single-column auth layout on the canvas colour. */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col items-center bg-background px-4 py-10 sm:py-16">
      <Logo size="md" />
      <main id="main" className="mt-8 w-full max-w-[400px]">
        {children}
      </main>
    </div>
  );
}
