import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "@/server/api/trpc";
import { cookies } from "next/headers";
import { encrypt } from "@/server/encryption";
import imap from "imap-simple";

export const authRouter = createTRPCRouter({
    login: publicProcedure
        .input(z.object({
            imapHost: z.string(),
            imapPort: z.number(),
            imapUser: z.string(),
            imapPassword: z.string(),
            smtpHost: z.string(),
            smtpPort: z.number(),
            smtpUser: z.string(),
            smtpPassword: z.string(),
        }))
        .mutation(async ({ input }) => {
            // Verify connection first
            const config = {
                imap: {
                    user: input.imapUser,
                    password: input.imapPassword,
                    host: input.imapHost,
                    port: input.imapPort,
                    tls: true,
                    authTimeout: 10000,
                    tlsOptions: { rejectUnauthorized: false }, // Sometimes needed for local/dev
                },
            };

            try {
                const connection = await imap.connect(config);
                await connection.end();
            } catch (error: any) {
                console.error("IMAP Connection Failed:", error);
                throw new Error(`Connection failed: ${error.message || "Unknown error"}`);
            }

            const sessionData = JSON.stringify(input);
            const encryptedSession = encrypt(sessionData);

            const cookieStore = await cookies();
            cookieStore.set("session", encryptedSession, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                path: "/",
                maxAge: 60 * 60 * 24 * 7, // 1 week
            });

            return { success: true };
        }),

    logout: publicProcedure
        .mutation(async () => {
            const cookieStore = await cookies();
            cookieStore.delete("session");
            return { success: true };
        }),
});
