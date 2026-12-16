import { redirect } from "next/navigation";

/** Sign-in is the front page; old links to /login keep working. */
export default function LoginPage() {
  redirect("/");
}
