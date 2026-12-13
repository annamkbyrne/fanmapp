// POST /api/console/chat (SSE) and /api/console/approve: the Agent Console, DEMO ONLY.
// No secrets are read here. Real Claude chat and GitHub commits wait for sign-in (docs/04-agent-console.md).
import type { Config } from "@netlify/functions";
import { handleConsole } from "./_lib/console-handler.ts";

export const config: Config = {
  path: ["/api/console/chat", "/api/console/approve"],
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] },
};

export default async (req: Request): Promise<Response> =>
  handleConsole(req, {
    getEnv: () => ({
      disabled: process.env["CONSOLE_DISABLED"],
      allowedOrigins: [process.env["URL"], process.env["DEPLOY_PRIME_URL"]].filter((v): v is string => !!v),
    }),
  });
