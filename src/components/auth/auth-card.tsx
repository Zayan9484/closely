/** Auth form block: title, muted subtitle, form; an optional footer line sits below. */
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
      <div>
        <h1 className="text-title text-foreground">{title}</h1>
        {description && <p className="mt-2 text-prose text-muted-foreground">{description}</p>}
      </div>
      <div className="mt-8 rounded-card border bg-card p-6 shadow-card sm:p-7">{children}</div>
      {footer && <p className="mt-6 text-center text-body text-muted-foreground">{footer}</p>}
    </>
  );
}
