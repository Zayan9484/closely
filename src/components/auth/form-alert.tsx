import { CircleAlert, Info, MailCheck } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

type FormAlertProps = {
  variant: "destructive" | "warning" | "success" | "info";
  title: string;
  children?: React.ReactNode;
};

const icons = { destructive: CircleAlert, warning: Info, success: MailCheck, info: Info };

/** One form-level message above the fields (credential errors, "not connected", success). */
export function FormAlert({ variant, title, children }: FormAlertProps) {
  const Icon = icons[variant];
  return (
    <Alert variant={variant} aria-live="polite">
      <Icon aria-hidden="true" />
      <AlertTitle>{title}</AlertTitle>
      {children && <AlertDescription>{children}</AlertDescription>}
    </Alert>
  );
}
