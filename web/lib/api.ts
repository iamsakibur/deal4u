import "server-only";
import { cookies } from "next/headers";
const base = process.env.API_BASE_URL?.replace(/\/+$/, "");
if (!base) throw new Error("API_BASE_URL is missing. Set it in .env.local.");
export class ApiError extends Error { constructor(public status:number, message:string){super(message);this.name="ApiError";} }
export async function api<T>(path:string, init:RequestInit={}, authenticated=false):Promise<T>{
 const headers=new Headers(init.headers); headers.set("Accept","application/json");
 if(init.body && !headers.has("Content-Type")) headers.set("Content-Type","application/json");
 if(authenticated){const jar=await cookies();const token=jar.get("deal4u_session")?.value;if(token) headers.set("Cookie",`deal4u_session=${token}`);}
 const response=await fetch(new URL(path.replace(/^\//,""),base+"/"),{...init,headers,cache:"no-store",redirect:"manual"});
 const raw=await response.text(); let data:unknown=null; if(raw){try{data=JSON.parse(raw)}catch{data=raw}}
 if(!response.ok){const message=typeof data==="object"&&data&&"error" in data?String((data as {error:unknown}).error):typeof data==="string"?data:`API request failed (${response.status})`;throw new ApiError(response.status,message)}
 return data as T;
}
export async function catalogApi<T>(path: string): Promise<T> {
  const response = await fetch(new URL(path.replace(/^\//, ""), base + "/"), {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new ApiError(
      response.status,
      `Catalog request failed (${response.status})`,
    );
  }
  return response.json() as Promise<T>;
}
