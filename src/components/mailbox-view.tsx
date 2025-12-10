"use client"

import { EmailList } from "@/components/email-list"
import { EmailDisplay } from "@/components/email-display"
import { useSearchParams } from "next/navigation"

export function MailboxView({ mailbox }: { mailbox: string }) {
    const searchParams = useSearchParams()
    const selectedId = searchParams.get("id")

    return (
        <div className="flex h-full bg-background">
            <div className={`${selectedId ? 'hidden md:flex' : 'flex'} w-full md:w-[400px] flex-col border-r border-border bg-background`}>
                <div className="p-4 border-b border-border flex items-center justify-between">
                    <h1 className="text-lg font-bold text-foreground capitalize tracking-tight">{mailbox}</h1>
                    <span className="text-xs text-muted-foreground font-medium">124 messages</span>
                </div>
                <EmailList mailbox={mailbox} selectedId={selectedId} />
            </div>
            <div className={`${!selectedId ? 'hidden md:flex' : 'flex'} flex-1 bg-background relative flex flex-col`}>

                {selectedId ? (
                    <EmailDisplay mailbox={mailbox} uid={parseInt(selectedId)} />
                ) : (
                    <div className="flex flex-col items-center justify-center h-full text-muted-foreground z-10 gap-4">
                        <div className="w-16 h-16 rounded-full bg-accent/10 flex items-center justify-center">
                            <div className="w-8 h-8 rounded-full bg-accent/20" />
                        </div>
                        <p className="font-medium">Select an email to read</p>
                    </div>
                )}
            </div>
        </div>
    )
}
