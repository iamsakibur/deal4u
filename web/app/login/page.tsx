import { loginAction } from "@/features/auth/actions";
import { AuthForm } from "@/features/auth/components/auth-form";
import Link from "next/link";

export default function Login() {
  return (
    <div className="grid min-h-[64vh] place-items-center bg-[radial-gradient(ellipse_at_10%_12%,#e8f2e7_0,transparent_34%),radial-gradient(ellipse_at_92%_90%,#fff0d9_0,transparent_30%)] px-5 pt-12 pb-16">
      <div className="w-full max-w-[460px]">
        <h1 className="mb-2 text-[clamp(30px,5vw,38px)] font-extrabold tracking-[-1.4px] leading-[1.1]">
          Welcome back
        </h1>
        <p className="mb-[22px] text-muted">
          Sign in to continue to your account.
        </p>
        <AuthForm action={loginAction} kind="login" />
        <p className="mt-5 mb-0 text-center">
          New to Deal4u?{" "}
          <Link className="font-bold text-brand hover:text-brand-dark" href="/register">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
