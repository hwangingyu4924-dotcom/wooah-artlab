import { redirect } from "next/navigation";
import { getOrganizerSession } from "@/lib/auth/session";

export default async function SignupPage() {
  if (await getOrganizerSession()) redirect("/dashboard");
  redirect("/login?signup=disabled");
}
