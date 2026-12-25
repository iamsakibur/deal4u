"use client";

import { useActionState } from "react";
import type { ActionState } from "@/features/auth/actions";

const fieldClassName =
  "min-h-11 w-full min-w-0 rounded-[10px] border border-[#d8e1d9] bg-white px-3 py-2.5 text-ink transition-[border-color,box-shadow] focus:border-brand focus:shadow-[0_0_0_3px_#176b4518]";

export function AuthForm({
  action,
  kind,
}: {
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  kind: "login" | "register";
}) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form
      action={formAction}
      className="grid w-full max-w-[560px] gap-[18px] rounded-[20px] border border-line bg-gradient-to-br from-white to-[#fbfcfa] p-[clamp(20px,4vw,30px)] shadow-card"
      aria-busy={pending}
    >
      {kind === "register" && (
        <label className="grid gap-[7px] text-[13px] font-bold text-[#34463a]">
          Full name
          <input
            className={fieldClassName}
            name="name"
            autoComplete="name"
            autoCapitalize="words"
            defaultValue={state.name}
            required
          />
        </label>
      )}
      <label className="grid gap-[7px] text-[13px] font-bold text-[#34463a]">
        Email
        <input
          className={fieldClassName}
          name="email"
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          defaultValue={state.email}
          required
        />
      </label>
      <label className="grid gap-[7px] text-[13px] font-bold text-[#34463a]">
        Password
        <input
          className={fieldClassName}
          name="password"
          type="password"
          minLength={8}
          autoComplete={
            kind === "login" ? "current-password" : "new-password"
          }
          required
        />
      </label>
      {state.error && (
        <p
          className="m-0 rounded-[10px] border border-[#f1d0c8] bg-[#fff1ed] p-[14px_16px] text-sm leading-[1.55] text-[#a33d2b]"
          role="alert"
          aria-live="polite"
        >
          {state.error}
        </p>
      )}
      {state.success && (
        <p
          className="m-0 rounded-[10px] border border-[#cfe5d3] bg-[#e8f4eb] p-[14px_16px] text-sm leading-[1.55] text-brand"
          role="status"
          aria-live="polite"
        >
          {state.success}
        </p>
      )}
      <button
        className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[11px] border border-brand bg-brand px-[18px] py-[11px] text-center text-sm font-bold leading-[1.2] text-white shadow-[0_6px_16px_#176b4524] transition-[background-color,border-color,box-shadow,transform] duration-150 hover:-translate-y-px hover:border-brand-dark hover:bg-brand-dark hover:shadow-[0_8px_20px_#104d3330] disabled:cursor-not-allowed disabled:opacity-60"
        disabled={pending}
      >
        {pending
          ? "Please wait…"
          : kind === "login"
            ? "Sign in"
            : "Create account"}
      </button>
    </form>
  );
}
