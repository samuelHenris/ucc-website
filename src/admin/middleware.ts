/** Everything under /admin/ needs a signed-in admin, except the sign-in page itself. */
import { defineMiddleware } from "astro:middleware";

export const onRequest = defineMiddleware(async (ctx, next) => {
  const path = ctx.url.pathname;
  if (ctx.isPrerendered || !/^\/admin(\/|$)/.test(path)) return next();

  const { COOKIE, db } = await import("./request");
  const { sessionEmail } = await import("../server/auth");

  // Changes are only taken from our own pages, never from a form on another site.
  if (!["GET", "HEAD"].includes(ctx.request.method) && ctx.request.headers.get("origin") !== ctx.url.origin) {
    return new Response("Not allowed", { status: 403 });
  }
  const email = await sessionEmail(db(), ctx.cookies.get(COOKIE)?.value);
  if (email) ctx.locals.adminEmail = email;

  const isLogin = /^\/admin\/login\/?$/.test(path);
  let res: Response;
  if (!email && !isLogin) {
    res = path.startsWith("/admin/api/") ? Response.json({ error: "signed-out" }, { status: 401 }) : ctx.redirect("/admin/login/");
  } else if (email && isLogin) res = ctx.redirect("/admin/");
  else res = await next();

  res = new Response(res.body, res);
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("X-Frame-Options", "SAMEORIGIN");
  res.headers.set("Content-Security-Policy", "frame-ancestors 'self'; base-uri 'self'; form-action 'self'");
  res.headers.set("Referrer-Policy", "same-origin");
  res.headers.set("X-Content-Type-Options", "nosniff");
  return res;
});
