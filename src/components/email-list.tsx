"use client"
import { api } from "@/trpc/client"
import { cn } from "@/lib/utils"
import { useRouter, usePathname, useSearchParams } from "next/navigation"
import { Star, Trash2, Archive, Mail, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"

export function EmailList({ mailbox, selectedId }: { mailbox: string, selectedId: string | null }) {
    const router = useRouter()
    const pathname = usePathname()
    const searchParams = useSearchParams()

    const { data: emails, isLoading } = api.mail.getEmails.useQuery({ mailbox })

    const selectEmail = (uid: number) => {
        const params = new URLSearchParams(searchParams)
        params.set("id", uid.toString())
        router.push(`${pathname}?${params.toString()}`)
    }

    if (isLoading) return (
        <div className="p-4 space-y-2">
            {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
                <div key={i} className="h-24 rounded-lg bg-muted/40 animate-pulse" />
            ))}
        </div>
    )

    return (
        <div className="flex-1 overflow-y-auto bg-background/50 backdrop-blur-xl no-scrollbar">
            <div className="flex flex-col">
                {emails?.map((email: any) => {
                    const isRead = email.flags.includes("\\Seen");
                    const isSelected = selectedId === email.id.toString();

                    // Logic: Extract name and email. If name is empty, fallback to email.
                    let senderName = email.from || "Unknown";

                    if (senderName.includes("<")) {
                        const parts = senderName.split("<");
                        const namePart = parts[0].trim().replace(/"/g, "");
                        const emailPart = parts[1] ? parts[1].replace(">", "").trim() : "";

                        // Use name if present, otherwise email, otherwise original string
                        senderName = namePart || emailPart || senderName;
                    } else if (senderName.includes("@")) {
                        // It's just an email address, keep it
                    }

                    return (
                        <div
                            key={email.id}
                            onClick={() => selectEmail(email.id)}
                            className={cn(
                                "group flex items-start gap-3 px-4 py-3 border-b border-border/40 cursor-pointer transition-all duration-200 hover:bg-accent/5 relative overflow-hidden",
                                isSelected ? "bg-accent/10" : "hover:bg-accent/5",
                                !isRead && "bg-background"
                            )}
                        >
                            {isSelected && (
                                <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />
                            )}

                            {/* Checkbox & Star (Top aligned) */}
                            <div className="flex items-center gap-2 shrink-0 text-muted-foreground mt-0.5">
                                <div className="w-4 h-4 border border-muted-foreground/40 rounded-[4px] group-hover:border-muted-foreground/70 transition-colors" />
                                <Star className="w-4 h-4 hover:text-yellow-400 hover:fill-yellow-400 transition-colors cursor-default" />
                            </div>

                            {/* Content (Vertical Stack) */}
                            <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                                {/* Top Row: Sender & Date */}
                                <div className="flex items-center justify-between gap-2">
                                    <span className={cn(
                                        "truncate text-sm",
                                        !isRead ? "font-bold text-foreground" : "font-medium text-foreground/80"
                                    )}>
                                        {senderName}
                                    </span>
                                    <span className={cn(
                                        "text-xs tabular-nums shrink-0",
                                        !isRead ? "font-bold text-primary" : "text-muted-foreground"
                                    )}>
                                        {new Date(email.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                    </span>
                                </div>

                                {/* Bottom Row: Subject & Snippet (New Line) */}
                                <div className="flex flex-col">
                                    <span className={cn(
                                        "truncate text-sm leading-tight",
                                        !isRead ? "font-semibold text-foreground" : "font-medium text-foreground/70"
                                    )}>
                                        {email.subject || "(No Subject)"}
                                    </span>
                                    <span className="text-xs text-muted-foreground line-clamp-2 break-words mt-0.5 leading-normal">
                                        {email.text?.slice(0, 150) || "No preview available"}
                                    </span>
                                </div>
                            </div>

                            {/* Hover Actions (Absolute positioned on right, centered vertically) */}
                            <div className="absolute right-2 top-1/2 -translate-y-1/2 hidden group-hover:flex items-center gap-1 bg-background/95 shadow-sm border border-border/50 rounded-lg px-1 py-0.5 z-10 animate-in fade-in slide-in-from-right-2 duration-200">
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground rounded-md">
                                    <Archive className="w-4 h-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive rounded-md">
                                    <Trash2 className="w-4 h-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground rounded-md">
                                    <Mail className="w-4 h-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground rounded-md">
                                    <Clock className="w-4 h-4" />
                                </Button>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    )
}
