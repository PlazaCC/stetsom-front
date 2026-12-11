import { AuthRecoveryForm } from "../_components/auth-recovery-form";

export const dynamic = "force-dynamic";

export default function ResetPasswordPage() {
  return <AuthRecoveryForm mode="reset" />;
}
