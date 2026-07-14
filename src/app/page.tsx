import { redirect } from "next/navigation";

import { getSessionUser } from "@/server/auth/session";

export default async function HomePage() {
  const session = await getSessionUser();
  if (session.ok) {
    redirect("/app");
  }
  redirect("/login");
}
