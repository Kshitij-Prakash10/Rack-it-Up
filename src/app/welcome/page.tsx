import { redirect } from "next/navigation";

/** Old address of the landing page, which now lives at /. */
export default function WelcomePage() {
  redirect("/");
}
