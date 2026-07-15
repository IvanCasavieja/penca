import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import LoginScreen from "@/components/login-screen";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/partidos");
  }

  return <LoginScreen />;
}
