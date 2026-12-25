import { registerAction } from "@/features/auth/actions";
import { AuthForm } from "@/features/auth/components/auth-form";
import Link from "next/link";

export default function Register() {
  return (
    <div className="grid min-h-[64vh] place-items-center bg-[radial-gradient(ellipse_at_10%_12%,#e8f2e7_0,transparent_34%),radial-gradient(ellipse_at_92%_90%,#fff0d9_0,transparent_30%)] px-5 pt-12 pb-16">
      <div className="w-full max-w-[460px]">
        <h1 className="mb-2 text-[clamp(30px,5vw,38px)] font-extrabold tracking-[-1.4px] leading-[1.1]">
          Create account
        </h1>
        <p className="mb-[22px] text-muted">
          Join Deal4u and make checkout easier.
        </p>
        <AuthForm action={registerAction} kind="register" />
        <p className="mt-5 mb-0 text-center">
          Already registered?{" "}
          <Link className="font-bold text-brand hover:text-brand-dark" href="/login">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
