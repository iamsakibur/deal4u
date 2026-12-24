"use server";
import {revalidateTag} from "next/cache";import {api} from "@/lib/api";
export async function adminMutation(path:string,method:"POST"|"PUT"|"PATCH",payload:unknown){const result=await api(path,{method,body:JSON.stringify(payload)},true);revalidateTag("products","max");revalidateTag("categories","max");return result}
