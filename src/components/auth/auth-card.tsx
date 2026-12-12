/** Auth card: title, muted subtitle, form; an optional footer line sits below the card. */
export function AuthCard({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <>
      <div className="rounded-xl border bg-card p-6 sm:p-8">
        <h1 className="text-page-title text-foreground">{title}</h1>
        {description && <p className="mt-1.5 text-body text-pretty text-muted-foreground">{description}</p>}
        <div className="mt-6">{children}</div>
      </div>
      {footer && <p className="mt-6 text-center text-body text-muted-foreground">{footer}</p>}
    </>
  );
}
