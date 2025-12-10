import { createTRPCRouter } from "@/server/api/trpc";
import { authRouter } from "@/server/api/routers/auth";
import { mailRouter } from "@/server/api/routers/mail";

export const appRouter = createTRPCRouter({
    auth: authRouter,
    mail: mailRouter,
});

export type AppRouter = typeof appRouter;
