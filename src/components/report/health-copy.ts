/** Deal-health band labels and colours, shared by server and client components. */
export const healthCopy = {
  healthy: { label: "Healthy", className: "text-success" },
  attention: { label: "Needs attention", className: "text-warning" },
  at_risk: { label: "At risk", className: "text-destructive-text" },
} as const;
