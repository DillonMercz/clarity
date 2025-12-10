import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";

export default async function Home() {
  const cookieStore = await cookies();
  const session = cookieStore.get("session");

  if (session) {
    redirect("/mail");
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-black">
      <div className="z-10 w-full flex flex-col items-center gap-8">
        <div className="flex items-center gap-3">
          <div className="w-4 h-4 rounded-full bg-accent" />
          <h1 className="text-4xl font-bold tracking-tight text-white">
            Clarity
          </h1>
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
