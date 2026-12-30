"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { api } from "@/lib/api";
import type { User } from "@/lib/types";

export type ActionState = {
  error?: string;
  success?: string;
  name?: string;
  email?: string;
};

export async function loginAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || !password) {
    return { error: "Email and password are required.", email };
  }

  let user: User;
  try {
    const base = process.env.API_URL?.replace(/\/+$/, "");
    if (!base) return { error: "API_URL is not configured.", email };

    const res = await fetch(`${base}/api/v1/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
    });

    const raw = await res.text();
    let data: unknown = null;
    try {
      data = JSON.parse(raw);
    } catch {}

    if (!res.ok) {
      const error =
        typeof data === "object" && data && "error" in data
          ? String((data as { error: unknown }).error)
          : "Login failed";
      return { error, email };
    }

    const match = res.headers
      .get("set-cookie")
      ?.match(/deal4u_session=([^;]+)/);
    if (!match) {
      return {
        error: "Backend did not return the expected session cookie.",
        email,
      };
    }

    const jar = await cookies();
    jar.set("deal4u_session", match[1], {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    user = data as User;
  } catch {
    return { error: "Unable to connect to the server.", email };
  }

  redirect(user.role === "admin" ? "/admin" : "/account");
}

export async function registerAction(
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!name || !email || password.length < 8) {
    return {
      error:
        "Enter your name, a valid email and a password of at least 8 characters.",
      name,
      email,
    };
  }

  try {
    await api<User>("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });
    return { success: "Account created. You can now sign in.", name, email };
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "Registration failed.",
      name,
      email,
    };
  }
}

export async function logoutAction() {
  try {
    await api("/api/v1/auth/logout", { method: "POST" }, true);
  } finally {
    const jar = await cookies();
    jar.delete("deal4u_session");
    redirect("/");
  }
}