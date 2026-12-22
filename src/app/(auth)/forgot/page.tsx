import { ForgotForm } from "@/components/auth/forgot-form";
import { isEmailEnabled } from "@/lib/email";

export default function ForgotPage() {
  return <ForgotForm emailEnabled={isEmailEnabled()} />;
}
