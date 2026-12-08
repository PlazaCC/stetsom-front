import { cn } from "@/lib/utils";

type AdminInputProps = React.ComponentProps<"input">;

type AdminTextareaProps = React.ComponentProps<"textarea">;

interface AdminSelectProps extends React.ComponentProps<"select"> {
  children: React.ReactNode;
}

interface AdminLabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  children: React.ReactNode;
  required?: boolean;
  variant?: "field" | "control";
}

const inputBase =
  "h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary aria-invalid:border-destructive aria-invalid:ring-1 aria-invalid:ring-destructive disabled:cursor-not-allowed disabled:opacity-60";

const textareaBase =
  "w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary aria-invalid:border-destructive aria-invalid:ring-1 aria-invalid:ring-destructive disabled:cursor-not-allowed disabled:opacity-60";

const labelBase = "mb-1 block text-sm font-medium text-foreground";
const controlLabelBase =
  "mb-0 inline-flex items-center gap-2 text-sm font-medium text-foreground";

export function AdminInput({ className, ...props }: AdminInputProps) {
  return <input className={cn(inputBase, className)} {...props} />;
}

export function AdminTextarea({ className, ...props }: AdminTextareaProps) {
  return (
    <textarea
      className={cn(textareaBase, "resize-none", className)}
      {...props}
    />
  );
}

export function AdminSelect({
  className,
  children,
  ...props
}: AdminSelectProps) {
  return (
    <select className={cn(inputBase, "h-9 py-0", className)} {...props}>
      {children}
    </select>
  );
}

export function AdminLabel({
  className,
  children,
  required = false,
  variant = "field",
  ...props
}: AdminLabelProps) {
  return (
    <label
      className={cn(
        variant === "control" ? controlLabelBase : labelBase,
        className,
      )}
      {...props}
    >
      {children}
      {required && (
        <span aria-hidden className="ml-0.5 text-destructive">
          *
        </span>
      )}
    </label>
  );
}
