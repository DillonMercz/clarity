"use client"

import { useState, useEffect } from "react"
import { api } from "@/trpc/client"
import { cn } from "@/lib/utils"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Inbox, Send, Trash, Archive, File, Folder, LogOut, PenSquare, ChevronDown, PanelLeftClose, PanelLeftOpen } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"
import { ComposeModal } from "@/components/compose-modal"
import { Tooltip } from "@/components/ui/tooltip"
import { motion, AnimatePresence } from "framer-motion"

export function Sidebar() {
    const pathname = usePathname()
    const router = useRouter()
    const [isComposeOpen, setIsComposeOpen] = useState(false)
    const [isCollapsed, setIsCollapsed] = useState(false)
    const { data: mailboxes, isLoading } = api.mail.getMailboxes.useQuery()
    const logout = api.auth.logout.useMutation({
        onSuccess: () => router.push("/"),
    })

    const getIcon = (name: string) => {
        const lower = name.toLowerCase()
        if (lower.includes("inbox")) return Inbox
        if (lower.includes("sent")) return Send
        if (lower.includes("trash") || lower.includes("bin")) return Trash
        if (lower.includes("draft")) return File
        if (lower.includes("archive")) return Archive
        return Folder
    }

    return (
        <>
            <motion.div
                initial={false}
                animate={{ width: isCollapsed ? 80 : 260 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="border-r border-sidebar-border h-screen bg-sidebar flex flex-col p-4 relative z-20"
            >
                {/* Header & Toggle */}
                <div className={cn("mb-6 flex items-center", isCollapsed ? "justify-center" : "px-2")}>
                    <button
                        onClick={() => setIsCollapsed(!isCollapsed)}
                        className="flex items-center gap-3 group focus:outline-none"
                    >
                        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shadow-lg shadow-primary/10 shrink-0 transition-transform group-hover:scale-105 group-active:scale-95">
                            <div className="w-3 h-3 rounded-full bg-sidebar" />
                        </div>
                        {!isCollapsed && (
                            <motion.h2
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="text-xl font-bold text-sidebar-foreground tracking-tight whitespace-nowrap"
                            >
                                Clarity
                            </motion.h2>
                        )}
                    </button>
                </div>

                {/* Compose Button */}
                <div className="mb-8 px-1">
                    <Tooltip content="Compose" side="right" className={cn(!isCollapsed && "hidden")}>
                        <Button
                            className={cn(
                                "w-full bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg shadow-primary/5 transition-all hover:shadow-primary/10 hover:-translate-y-0.5",
                                isCollapsed ? "h-12 w-12 rounded-xl p-0 justify-center" : "h-12 justify-start gap-3 rounded-xl px-4"
                            )}
                            onClick={() => setIsComposeOpen(true)}
                        >
                            <PenSquare className="w-5 h-5 shrink-0" />
                            {!isCollapsed && <span className="font-semibold text-base whitespace-nowrap">Compose</span>}
                        </Button>
                    </Tooltip>
                </div>

                {/* Navigation */}
                <div className="flex-1 overflow-y-auto space-y-6 px-1 no-scrollbar">
                    <div className="space-y-1">
                        {isLoading ? (
                            <div className="text-muted-foreground text-sm px-3 py-2 animate-pulse">
                                {isCollapsed ? "..." : "Loading folders..."}
                            </div>
                        ) : (
                            [...(mailboxes || [])].reverse().map((box: any) => {
                                const Icon = getIcon(box.name)
                                const isActive = pathname === `/mail/${encodeURIComponent(box.path)}`

                                const LinkContent = (
                                    <Link
                                        href={`/mail/${encodeURIComponent(box.path)}`}
                                        className={cn(
                                            "flex items-center rounded-lg text-sm font-medium transition-all duration-200 group relative overflow-hidden",
                                            isCollapsed
                                                ? "justify-center w-12 h-12"
                                                : "gap-3 px-4 py-2.5",
                                            isActive
                                                ? "text-white bg-sidebar-accent"
                                                : "text-muted-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                                        )}
                                    >
                                        {isActive && (
                                            <div className="absolute left-0 top-0 bottom-0 w-1 bg-sidebar-primary rounded-r-full" />
                                        )}
                                        <Icon className={cn("w-4 h-4 transition-colors shrink-0", isActive ? "text-sidebar-primary" : "text-muted-foreground group-hover:text-sidebar-foreground")} />
                                        {!isCollapsed && <span className="whitespace-nowrap">{box.name}</span>}
                                    </Link>
                                )

                                return (
                                    <div key={box.path}>
                                        {isCollapsed ? (
                                            <Tooltip content={box.name} side="right">
                                                {LinkContent}
                                            </Tooltip>
                                        ) : (
                                            LinkContent
                                        )}
                                    </div>
                                )
                            })
                        )}
                    </div>

                    <div className="space-y-1">
                        {!isCollapsed && (
                            <div className="px-4 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center justify-between group cursor-pointer hover:text-sidebar-foreground transition-colors">
                                Labels
                                <ChevronDown className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                        )}

                        {["Personal", "Work", "Finance"].map((label) => {
                            const ButtonContent = (
                                <button
                                    className={cn(
                                        "flex items-center rounded-lg text-sm font-medium text-muted-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-foreground transition-all",
                                        isCollapsed
                                            ? "justify-center w-12 h-12"
                                            : "w-full gap-3 px-4 py-2"
                                    )}
                                >
                                    <Folder className="w-4 h-4 shrink-0" />
                                    {!isCollapsed && <span className="whitespace-nowrap">{label}</span>}
                                </button>
                            )

                            return (
                                <div key={label}>
                                    {isCollapsed ? (
                                        <Tooltip content={label} side="right">
                                            {ButtonContent}
                                        </Tooltip>
                                    ) : (
                                        ButtonContent
                                    )}
                                </div>
                            )
                        })}
                    </div>
                </div>

                {/* Footer */}
                <div className={cn("pt-4 border-t border-sidebar-border mt-auto", isCollapsed && "flex justify-center")}>
                    <Tooltip content="Sign Out" side="right" className={cn(!isCollapsed && "hidden")}>
                        <Button
                            variant="ghost"
                            className={cn(
                                "text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg",
                                isCollapsed ? "w-12 h-12 justify-center p-0" : "w-full justify-start gap-3 px-4"
                            )}
                            onClick={() => logout.mutate()}
                        >
                            <LogOut className="w-4 h-4 shrink-0" />
                            {!isCollapsed && <span className="whitespace-nowrap">Sign Out</span>}
                        </Button>
                    </Tooltip>
                </div>
            </motion.div>
            <ComposeModal isOpen={isComposeOpen} onClose={() => setIsComposeOpen(false)} />
        </>
    )
}
