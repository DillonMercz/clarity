"use client"
import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { X, Loader2, Paperclip, FileCode, Minus, Maximize2, Minimize2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { TagInput } from "@/components/ui/tag-input"
import { api } from "@/trpc/client"
import { cn } from "@/lib/utils"

interface ComposeModalProps {
    isOpen: boolean
    onClose: () => void
    defaults?: {
        to?: string
        subject?: string
        body?: string
        inReplyTo?: string
    }
}

export function ComposeModal({ isOpen, onClose, defaults }: ComposeModalProps) {
    const [to, setTo] = useState<string[]>([])
    const [massTo, setMassTo] = useState<string[]>([])
    const [showMass, setShowMass] = useState(false)
    const [subject, setSubject] = useState("")
    const [body, setBody] = useState("")
    const [isHtml, setIsHtml] = useState(false)
    const [isMinimized, setIsMinimized] = useState(false)
    const [isMaximized, setIsMaximized] = useState(false)

    useEffect(() => {
        if (isOpen && defaults) {
            setTo(defaults.to ? [defaults.to] : [])
            setSubject(defaults.subject || "")
            setBody(defaults.body || "")
        } else if (!isOpen) {
            setTo([])
            setMassTo([])
            setShowMass(false)
            setSubject("")
            setBody("")
            setIsMinimized(false)
            setIsMaximized(false)
        }
    }, [isOpen, defaults])

    const send = api.mail.sendEmail.useMutation({
        onSuccess: () => {
            onClose()
            setTo([])
            setMassTo([])
            setSubject("")
            setBody("")
        }
    })

    const handleSend = () => {
        send.mutate({
            to: to.join(", "),
            massTo: showMass ? massTo.join(", ") : undefined,
            subject,
            text: isHtml ? "" : body,
            html: isHtml ? body : undefined,
        })
    }

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0, y: 50, scale: 0.95 }}
                    animate={{
                        opacity: 1,
                        y: isMinimized ? 0 : 0,
                        scale: 1,
                        height: isMinimized ? "48px" : isMaximized ? "90vh" : "75vh",
                        width: isMaximized ? "80vw" : "600px"
                    }}
                    exit={{ opacity: 0, y: 50, scale: 0.95 }}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    className={cn(
                        "fixed bottom-0 right-24 bg-background border border-border rounded-t-xl shadow-2xl z-50 flex flex-col overflow-hidden",
                        isMaximized && "right-1/2 translate-x-1/2 bottom-10 rounded-xl"
                    )}
                >
                    {/* Header */}
                    <div
                        className="flex items-center justify-between px-4 py-3 bg-secondary/50 border-b border-border cursor-pointer"
                        onClick={() => !isMinimized && setIsMinimized(!isMinimized)}
                    >
                        <h3 className="font-semibold text-foreground text-sm">New Message</h3>
                        <div className="flex items-center gap-1">
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={(e) => { e.stopPropagation(); setIsMinimized(!isMinimized); }}
                                className="h-6 w-6 text-muted-foreground hover:text-foreground"
                            >
                                <Minus className="w-3 h-3" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={(e) => { e.stopPropagation(); setIsMaximized(!isMaximized); setIsMinimized(false); }}
                                className="h-6 w-6 text-muted-foreground hover:text-foreground"
                            >
                                {isMaximized ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={(e) => { e.stopPropagation(); onClose(); }}
                                className="h-6 w-6 text-muted-foreground hover:text-foreground hover:bg-destructive/20 hover:text-destructive"
                            >
                                <X className="w-3 h-3" />
                            </Button>
                        </div>
                    </div>

                    {/* Body */}
                    {!isMinimized && (
                        <>
                            <div className="flex-1 flex flex-col bg-background">
                                <div className="px-4 py-2 border-b border-border/50">
                                    <div className="flex items-center gap-2">
                                        <TagInput
                                            placeholder="To"
                                            value={to}
                                            onChange={setTo}
                                            className="border-0 px-0 min-h-[32px] focus-within:ring-0 flex-1"
                                        />
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => setShowMass(!showMass)}
                                            className={cn("h-6 text-xs px-2", showMass ? "bg-primary/10 text-primary" : "text-muted-foreground")}
                                        >
                                            Mass
                                        </Button>
                                    </div>
                                </div>
                                {showMass && (
                                    <div className="px-4 py-2 border-b border-border/50 bg-primary/5">
                                        <TagInput
                                            placeholder="Mass Email (Individual copies)"
                                            value={massTo}
                                            onChange={setMassTo}
                                            className="border-0 px-0 min-h-[32px] focus-within:ring-0 bg-transparent"
                                        />
                                    </div>
                                )}
                                <div className="px-4 py-2 border-b border-border/50">
                                    <Input
                                        placeholder="Subject"
                                        value={subject}
                                        onChange={e => setSubject(e.target.value)}
                                        className="border-0 px-0 h-8 focus-visible:ring-0 placeholder:text-muted-foreground/50 font-medium"
                                    />
                                </div>

                                <div className="flex-1 relative p-4">
                                    <textarea
                                        className="w-full h-full bg-transparent resize-none focus:outline-none text-foreground placeholder:text-muted-foreground/40 font-sans text-sm leading-relaxed"
                                        placeholder="Write your message..."
                                        value={body}
                                        onChange={e => setBody(e.target.value)}
                                        style={{ fontFamily: isHtml ? 'monospace' : 'inherit' }}
                                    />
                                </div>
                            </div>

                            {/* Footer */}
                            <div className="p-3 border-t border-border flex justify-between items-center bg-background/50 backdrop-blur-sm">
                                <div className="flex items-center gap-1">
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="text-muted-foreground hover:text-foreground h-8 w-8"
                                        title="Attach File"
                                    >
                                        <Paperclip className="w-4 h-4" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className={cn("h-8 w-8", isHtml ? "text-primary bg-primary/10" : "text-muted-foreground hover:text-foreground")}
                                        onClick={() => setIsHtml(!isHtml)}
                                        title="Toggle HTML Mode"
                                    >
                                        <FileCode className="w-4 h-4" />
                                    </Button>
                                </div>
                                <div className="flex items-center gap-3">
                                    <Button variant="ghost" onClick={onClose} className="text-muted-foreground hover:text-foreground">
                                        Discard
                                    </Button>
                                    <Button
                                        onClick={handleSend}
                                        disabled={send.isPending}
                                        className="w-24 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg shadow-primary/20"
                                    >
                                        {send.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Send"}
                                    </Button>
                                </div>
                            </div>
                        </>
                    )}
                </motion.div>
            )}
        </AnimatePresence>
    )
}
