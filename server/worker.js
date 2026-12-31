import { onRequest } from "../functions/api/private/[[path]].js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (
      url.pathname === "/api/private" ||
      url.pathname.startsWith("/api/private/")
    ) {
      const login =
        url.pathname === "/api/private/login" && request.method === "GET";
      const response = await onRequest({ request, env });
      if (login && !response.ok && response.status !== 303) {
        const reason =
          !env.ACCESS_AUD || !env.ALLOWED_EMAILS ? "unavailable" : "denied";
        return new Response(null, {
          status: 303,
          headers: {
            "Cache-Control": "private, no-store",
            Location: "/?garden=" + reason,
          },
        });
      }
      return response;
    }
    return env.ASSETS.fetch(request);
  },
};
