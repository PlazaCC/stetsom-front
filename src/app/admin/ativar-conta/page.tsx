import { AuthRecoveryForm } from "../_components/auth-recovery-form";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Ativar conta | CMS Stetsom",
  robots: { index: false, follow: false },
};

export default function ActivateAccountPage() {
  return <AuthRecoveryForm mode="activate" />;
}
