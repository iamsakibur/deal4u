"use client";

import { logoutAction } from "@/features/auth/actions";

export function LogoutButton() {
  return (
    <form action={logoutAction}>
      <button className="inline-flex min-h-10 cursor-pointer items-center rounded-[9px] border-0 bg-transparent px-[10px] py-2 font-semibold text-inherit hover:bg-paper hover:text-brand">
        Logout
      </button>
    </form>
  );
}
