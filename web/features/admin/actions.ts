"use server";

import { updateTag } from "next/cache";
import { api } from "@/lib/api";

export async function adminMutation(
  path: string,
  method: "POST" | "PUT" | "PATCH",
  payload: unknown,
) {
  const result = await api(
    path,
    { method, body: JSON.stringify(payload) },
    true,
  );
  updateTag("products");
  updateTag("categories");
  return result;
}