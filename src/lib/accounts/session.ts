import "server-only";
import { cookies } from "next/headers";
import { accountDatabase, accountsEnabled, findSessionUser, sessionCookie, type SessionUser } from "./store";

/** The signed-in user for this request, or null (also when the database is unreachable). */
export async function currentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(sessionCookie.name)?.value;
  if (!token || !accountsEnabled()) return null;
  try {
    return await findSessionUser(await accountDatabase(), token);
  } catch {
    return null;
  }
}
