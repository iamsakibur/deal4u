"use client";

import { useActionState } from "react";
import type { ActionState } from "@/actions/auth";

export function AuthForm({
  action,
  kind,
}: {
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  kind: "login" | "register";
}) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="form-card" aria-busy={pending}>
      {kind === "register" && (
        <label>
          Full name
          <input
            name="name"
            autoComplete="name"
            autoCapitalize="words"
            defaultValue={state.name}
            required
          />
        </label>
      )}
      <label>
        Email
        <input
          name="email"
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          defaultValue={state.email}
          required
        />
      </label>
      <label>
        Password
        <input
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
        <p className="alert error" role="alert" aria-live="polite">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="alert success" role="status" aria-live="polite">
          {state.success}
        </p>
      )}
      <button className="button button-primary" disabled={pending}>
        {pending
          ? "Please wait…"
          : kind === "login"
            ? "Sign in"
            : "Create account"}
      </button>
    </form>
  );
}
