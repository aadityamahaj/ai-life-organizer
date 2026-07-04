import Link from "next/link";
import { Suspense } from "react";
import { Sparkles } from "lucide-react";
import { AuthForm } from "@/components/auth-form";

export default function SignupPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Sparkles size={16} />
          </div>
          <span className="text-sm font-bold text-zinc-900">AI Life Organizer</span>
        </Link>
        <div className="rounded-2xl border border-zinc-200 bg-white p-7 shadow-sm">
          <Suspense>
            <AuthForm mode="signup" />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
