import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "@/server/api/trpc";
import { cookies } from "next/headers";
import { decrypt } from "@/server/encryption";
import imap from "imap-simple";
import { simpleParser } from "mailparser";
import nodemailer from "nodemailer";

async function getCredentials() {
    const cookieStore = await cookies();
    const session = cookieStore.get("session");
    if (!session) throw new Error("Not authenticated");

    try {
        const decrypted = decrypt(session.value);
        return JSON.parse(decrypted);
    } catch (e) {
        throw new Error("Invalid session");
    }
}

// Global cache for connections
const connectionCache = new Map<string, any>();

async function getIMAPConnection(creds: any) {
    const key = `${creds.imapUser}:${creds.imapHost}`;

    let connection = connectionCache.get(key);

    if (connection) {
        // Check if alive
        try {
            if (connection.imap.state === 'authenticated' || connection.imap.state === 'selected') {
                console.log("Cache HIT for", key);
                return connection;
            }
        } catch (e) {
            // ignore
        }
        // If we are here, connection is dead or not authenticated
        try {
            connection.end();
        } catch (e) { }
        connectionCache.delete(key);
    }

    console.log("Cache MISS for", key, "- Connecting...");
    const config = {
        imap: {
            user: creds.imapUser,
            password: creds.imapPassword,
            host: creds.imapHost,
            port: creds.imapPort,
            tls: true,
            authTimeout: 10000,
            tlsOptions: { rejectUnauthorized: false },
        },
    };

    connection = await imap.connect(config);

    // Handle errors to remove from cache
    connection.imap.once('error', () => {
        console.log("Connection error for", key);
        connectionCache.delete(key);
    });
    connection.imap.once('end', () => {
        console.log("Connection ended for", key);
        connectionCache.delete(key);
    });
    connection.imap.once('close', () => {
        console.log("Connection closed for", key);
        connectionCache.delete(key);
    });

    connectionCache.set(key, connection);
    return connection;
}

// Helper to open box only if needed
async function openMailbox(connection: any, mailboxName: string) {
    // Check if already selected
    if (connection.imap.state === 'selected' && connection.imap._box && connection.imap._box.name === mailboxName) {
        return { messages: { total: connection.imap._box.messages.total } }; // Return mock box with total
    }
    return await connection.openBox(mailboxName);
}

export const mailRouter = createTRPCRouter({
    getMailboxes: publicProcedure.query(async () => {
        const creds = await getCredentials();
        console.log("Fetching mailboxes for:", creds.imapUser);

        const connection = await getIMAPConnection(creds);
        const boxes = await connection.getBoxes();
        // Do not end connection

        // Helper to format boxes
        const formatBoxes = (boxes: any): any[] => {
            const result = [];
            for (const [key, val] of Object.entries(boxes)) {
                const value = val as any;
                result.push({
                    name: key,
                    path: key,
                    children: value.children ? formatBoxes(value.children) : []
                });
            }
            return result;
        };

        return formatBoxes(boxes);
    }),

    getEmails: publicProcedure
        .input(z.object({ mailbox: z.string(), limit: z.number().default(20) }))
        .query(async ({ input }) => {
            const creds = await getCredentials();
            const connection = await getIMAPConnection(creds);

            const box = await openMailbox(connection, input.mailbox);

            // Fetch last N messages using sequence numbers
            const total = box.messages.total;

            if (total === 0) return [];

            const start = Math.max(1, total - input.limit + 1);
            const sequence = `${start}:${total}`;

            const fetchOptions = {
                bodies: [], // No body parts needed
                envelope: true, // Fetch envelope data directly from IMAP server
                markSeen: false,
                struct: false
            };

            const messages = await connection.search([sequence], fetchOptions);

            const emails = messages.map((msg: any) => {
                const envelope = msg.attributes.envelope;
                const fromObj = envelope.from?.[0];
                const fromName = fromObj?.name || (fromObj ? `${fromObj.mailbox}@${fromObj.host}` : "Unknown");

                return {
                    id: msg.attributes.uid,
                    seq: msg.seqNo,
                    subject: envelope.subject || "(No Subject)",
                    from: fromName,
                    date: envelope.date || new Date().toISOString(),
                    text: "", // Snippet disabled for stability
                    flags: msg.attributes.flags,
                };
            });

            return emails.reverse();
        }),

    getEmailContent: publicProcedure
        .input(z.object({ mailbox: z.string(), uid: z.number() }))
        .query(async ({ input }) => {
            const creds = await getCredentials();
            const connection = await getIMAPConnection(creds);

            await openMailbox(connection, input.mailbox);

            const fetchOptions = {
                bodies: [""], // Fetch entire body
                markSeen: true,
            };

            const messages = await connection.search([["UID", input.uid]], fetchOptions);
            if (messages.length === 0) {
                throw new Error("Email not found");
            }

            const msg = messages[0];
            const all = msg.parts.find((part: any) => part.which === "");
            // @ts-ignore
            const parsed = await simpleParser(all?.body);

            // Do not end connection

            return {
                subject: parsed.subject,
                from: (parsed.from as any)?.text || (parsed.from as any)?.value?.[0]?.address,
                to: (parsed.to as any)?.text || (parsed.to as any)?.value?.[0]?.address,
                date: parsed.date,
                html: parsed.html || parsed.textAsHtml,
                text: parsed.text,
            };
        }),

    sendEmail: publicProcedure
        .input(z.object({
            to: z.string(),
            massTo: z.string().optional(),
            subject: z.string(),
            text: z.string(),
            html: z.string().optional(),
            inReplyTo: z.string().optional(),
            references: z.string().optional(),
        }))
        .mutation(async ({ input }) => {
            const creds = await getCredentials();
            const connection = await getIMAPConnection(creds); // Need IMAP connection for appending

            const transporter = nodemailer.createTransport({
                host: creds.smtpHost,
                port: creds.smtpPort,
                secure: creds.smtpPort === 465, // true for 465, false for other ports
                auth: {
                    user: creds.smtpUser,
                    pass: creds.smtpPassword,
                },
            });

            const results: any[] = [];

            // Helper to append to Sent folder
            const appendToSent = async (mailOptions: any) => {
                try {
                    // @ts-ignore
                    const MailComposer = require('nodemailer/lib/mail-composer');
                    const composer = new MailComposer(mailOptions);
                    const message = await composer.compile().build();

                    // Try "Sent" or "Sent Items"
                    try {
                        await connection.append(message, { mailbox: 'Sent', flags: ['\\Seen'] });
                    } catch (e) {
                        try {
                            await connection.append(message, { mailbox: 'Sent Items', flags: ['\\Seen'] });
                        } catch (e2) {
                            console.error("Could not append to Sent folder:", e2);
                        }
                    }
                } catch (e) {
                    console.error("Error building/appending message:", e);
                }
            };

            // 1. Handle Standard Group Email (if 'to' is present and not empty)
            if (input.to.trim()) {
                try {
                    console.log(`Sending group email to: ${input.to}`);
                    const mailOptions = {
                        from: creds.smtpUser,
                        to: input.to,
                        subject: input.subject,
                        text: input.text,
                        html: input.html,
                        inReplyTo: input.inReplyTo,
                        references: input.references,
                    };
                    const info = await transporter.sendMail(mailOptions);
                    results.push({ type: 'group', success: true, messageId: info.messageId });

                    // Append to Sent
                    await appendToSent(mailOptions);

                } catch (error) {
                    console.error("Failed to send group email:", error);
                    results.push({ type: 'group', success: false, error });
                }
            }

            // 2. Handle Mass Email (if 'massTo' is present)
            if (input.massTo && input.massTo.trim()) {
                const recipients = input.massTo
                    .split(/[,;]/)
                    .map(email => email.trim())
                    .filter(email => email.length > 0);

                console.log(`Sending mass email to ${recipients.length} recipients`);

                const massResults = await Promise.all(recipients.map(async (recipient) => {
                    try {
                        console.log(`Sending individual email to: ${recipient}`);
                        const mailOptions = {
                            from: creds.smtpUser,
                            to: recipient, // Send ONLY to this recipient
                            subject: input.subject,
                            text: input.text,
                            html: input.html,
                            inReplyTo: input.inReplyTo,
                            references: input.references,
                        };
                        const info = await transporter.sendMail(mailOptions);

                        // Append to Sent (fire and forget to speed up?) 
                        // Better to await to ensure it's saved, or at least catch errors without blocking
                        await appendToSent(mailOptions);

                        return { success: true, messageId: info.messageId, recipient };
                    } catch (error) {
                        console.error(`Failed to send to ${recipient}:`, error);
                        return { success: false, error, recipient };
                    }
                }));
                results.push(...massResults.map(r => ({ type: 'mass', ...r })));
            }

            // Check if anything was attempted and if at least one succeeded
            if (results.length === 0) {
                // It's possible both are empty, which might be valid if just saving draft, but here we expect sending.
                // However, the frontend should prevent sending if both are empty.
            }

            const successCount = results.filter(r => r.success).length;
            if (successCount === 0 && results.length > 0) {
                throw new Error("Failed to send email to any recipients");
            }

            return {
                success: true,
                results
            };
        }),

    markAsRead: publicProcedure
        .input(z.object({ mailbox: z.string(), uid: z.number() }))
        .mutation(async ({ input }) => {
            const creds = await getCredentials();
            const connection = await getIMAPConnection(creds);
            await openMailbox(connection, input.mailbox);
            await connection.addFlags([["UID", input.uid]], ["\\Seen"]);
            return { success: true };
        }),

    markAsUnread: publicProcedure
        .input(z.object({ mailbox: z.string(), uid: z.number() }))
        .mutation(async ({ input }) => {
            const creds = await getCredentials();
            const connection = await getIMAPConnection(creds);
            await openMailbox(connection, input.mailbox);
            await connection.delFlags([["UID", input.uid]], ["\\Seen"]);
            return { success: true };
        }),

    deleteEmail: publicProcedure
        .input(z.object({ mailbox: z.string(), uid: z.number() }))
        .mutation(async ({ input }) => {
            const creds = await getCredentials();
            const connection = await getIMAPConnection(creds);
            await openMailbox(connection, input.mailbox);

            // Move to Trash if possible, otherwise just delete
            try {
                await connection.moveMessage([["UID", input.uid]], "Trash");
            } catch (e) {
                // If move fails (e.g. no Trash folder), just mark as deleted
                await connection.addFlags([["UID", input.uid]], ["\\Deleted"]);
            }
            return { success: true };
        }),

    archiveEmail: publicProcedure
        .input(z.object({ mailbox: z.string(), uid: z.number() }))
        .mutation(async ({ input }) => {
            const creds = await getCredentials();
            const connection = await getIMAPConnection(creds);
            await openMailbox(connection, input.mailbox);

            // Try "Archive" or "All Mail"
            try {
                await connection.moveMessage([["UID", input.uid]], "Archive");
            } catch (e) {
                try {
                    await connection.moveMessage([["UID", input.uid]], "All Mail");
                } catch (e2) {
                    throw new Error("Could not find Archive folder");
                }
            }
            return { success: true };
        }),
});
