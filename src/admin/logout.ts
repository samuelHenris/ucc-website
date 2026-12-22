import type { APIRoute } from "astro";
import { logout } from "../server/auth";
import { COOKIE, db } from "./request";

export const POST: APIRoute = async ({ cookies, redirect }) => {
  await logout(db(), cookies.get(COOKIE)?.value);
  cookies.delete(COOKIE, { path: "/", secure: true });
  return redirect("/admin/login/");
};
