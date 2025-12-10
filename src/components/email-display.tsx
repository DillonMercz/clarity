"use client"
import { useState } from "react"
import { api } from "@/trpc/client"
import { Loader2, Reply, Forward, Trash2, MoreVertical, Mail, ArrowLeft, Printer, Star } from "lucide-react"
import { Button } from "./ui/button"
import { ComposeModal } from "./compose-modal"

interface EmailDisplayProps {
    mailbox: string
    uid: number
}

export function EmailDisplay({ mailbox, uid }: EmailDisplayProps) {
    const [isComposeOpen, setIsComposeOpen] = useState(false)
    const [composeDefaults, setComposeDefaults] = useState<{ to?: string, subject?: string, body?: string, inReplyTo?: string }>({})

    const utils = api.useUtils()

    const { data: email, isLoading, error } = api.mail.getEmailContent.useQuery({
        mailbox,
        uid
    }, {
        retry: false,
        refetchOnWindowFocus: false
    })

    const deleteEmail = api.mail.deleteEmail.useMutation({
        onSuccess: () => {
            utils.mail.getEmails.invalidate()
        }
    })

    const markUnread = api.mail.markAsUnread.useMutation({
        onSuccess: () => utils.mail.getEmails.invalidate()
    })

    const handleReply = () => {
        if (!email) return
        setComposeDefaults({
            to: email.from,
            subject: (email.subject || "").startsWith("Re:") ? email.subject : `Re: ${email.subject || ""}`,
            inReplyTo: (email as any).messageId,
            body: `\n\nOn ${new Date(email.date!).toLocaleString()}, ${email.from} wrote:\n> ${email.text?.replace(/\n/g, "\n> ")}`
        })
        setIsComposeOpen(true)
    }

    const handleForward = () => {
        if (!email) return
        setComposeDefaults({
            subject: `Fwd: ${email.subject || ""}`,
            body: `\n\n---------- Forwarded message ---------\nFrom: ${email.from}\nDate: ${new Date(email.date!).toLocaleString()}\nSubject: ${email.subject}\nTo: ${email.to}\n\n${email.text}`
        })
        setIsComposeOpen(true)
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-full bg-background">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="w-8 h-8 text-primary animate-spin" />
                    <p className="text-muted-foreground text-sm animate-pulse">Loading message...</p>
                </div>
            </div>
        )
    }

    if (error) {
        return (
            <div className="flex items-center justify-center h-full bg-background">
                <div className="text-destructive flex flex-col items-center gap-2">
                    <span className="font-bold">Error loading email</span>
                    <span className="text-sm text-muted-foreground">{error.message}</span>
                </div>
            </div>
        )
    }

    if (!email) return <div className="p-8 text-muted-foreground text-center">Select an email to view</div>

    return (
        <div className="flex flex-col h-full overflow-hidden bg-background">
            {/* Toolbar */}
            <div className="flex items-center justify-between px-6 py-3 border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-10">
                <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" onClick={handleReply} title="Reply" className="text-muted-foreground hover:text-foreground">
                        <Reply className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={handleForward} title="Forward" className="text-muted-foreground hover:text-foreground">
                        <Forward className="w-4 h-4" />
                    </Button>
                    <div className="h-4 w-px bg-border mx-2" />
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteEmail.mutate({ mailbox, uid })}
                        title="Delete"
                        className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                    >
                        <Trash2 className="w-4 h-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => markUnread.mutate({ mailbox, uid })}
                        title="Mark as Unread"
                        className="text-muted-foreground hover:text-foreground"
                    >
                        <Mail className="w-4 h-4" />
                    </Button>
                </div>
                <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground">
                        <Printer className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground">
                        <MoreVertical className="w-4 h-4" />
                    </Button>
                </div>
            </div>

            {/* Email Content */}
            <div className="flex-1 overflow-y-auto p-8">
                <div className="max-w-4xl mx-auto">
                    {/* Header */}
                    <div className="mb-6 border-b border-border/40 pb-6">
                        {/* Metadata Row (Sender, Date, To) */}
                        <div className="flex items-start justify-between mb-4">
                            <div className="flex flex-col gap-0.5">
                                <span className="font-semibold text-foreground text-base">{email.from}</span>
                                <span className="text-xs text-muted-foreground">To: {email.to}</span>
                            </div>
                            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                <span>
                                    {new Date(email.date!).toLocaleString(undefined, {
                                        dateStyle: 'long',
                                        timeStyle: 'short'
                                    })}
                                </span>
                            </div>
                        </div>

                        {/* Subject Row */}
                        <div className="flex items-start justify-between gap-4">
                            <h1 className="text-xl font-bold text-foreground leading-tight tracking-tight">{email.subject || "(No Subject)"}</h1>
                            <div className="flex items-center gap-2 shrink-0">
                                <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-yellow-400 h-8 w-8">
                                    <Star className="w-4 h-4" />
                                </Button>
                            </div>
                        </div>
                    </div>

                    {/* Body */}
                    <div className="bg-card rounded-xl border border-border/50 shadow-sm overflow-hidden">
                        <div className="p-8 bg-white text-black min-h-[300px]">
                            <div
                                className="prose prose-sm max-w-none font-sans"
                                dangerouslySetInnerHTML={{ __html: email.html || email.text?.replace(/\n/g, "<br/>") || "" }}
                            />
                        </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="mt-8 flex gap-3">
                        <Button variant="outline" onClick={handleReply} className="gap-2">
                            <Reply className="w-4 h-4" /> Reply
                        </Button>
                        <Button variant="outline" onClick={handleForward} className="gap-2">
                            <Forward className="w-4 h-4" /> Forward
                        </Button>
                    </div>
                </div>
            </div>

            <ComposeModal
                isOpen={isComposeOpen}
                onClose={() => setIsComposeOpen(false)}
                defaults={composeDefaults}
            />
        </div>
    )
}
