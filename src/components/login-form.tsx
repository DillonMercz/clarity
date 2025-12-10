"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { api } from "@/trpc/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { motion } from "framer-motion"
import { Loader2 } from "lucide-react"

export function LoginForm() {
    const router = useRouter()
    const [formData, setFormData] = useState({
        imapHost: "imap.gmail.com",
        imapPort: 993,
        imapUser: "",
        imapPassword: "",
        smtpHost: "smtp.gmail.com",
        smtpPort: 465,
        smtpUser: "",
        smtpPassword: "",
    })

    const login = api.auth.login.useMutation({
        onSuccess: () => {
            router.push("/mail")
        },
    })

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        // Sync SMTP user/pass with IMAP if empty (common case)
        const data = {
            ...formData,
            smtpUser: formData.smtpUser || formData.imapUser,
            smtpPassword: formData.smtpPassword || formData.imapPassword,
        }
        login.mutate(data)
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-md p-8 rounded-xl border border-border bg-black"
        >
            <div className="mb-8 text-center">
                <h2 className="text-2xl font-bold text-white">
                    Connect Account
                </h2>
                <p className="text-muted mt-2 text-sm">Enter your IMAP/SMTP credentials</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="imapHost">IMAP Host</Label>
                            <Input
                                id="imapHost"
                                value={formData.imapHost}
                                onChange={(e) => setFormData({ ...formData, imapHost: e.target.value })}
                                placeholder="imap.example.com"
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="imapPort">Port</Label>
                            <Input
                                id="imapPort"
                                type="number"
                                value={formData.imapPort}
                                onChange={(e) => setFormData({ ...formData, imapPort: parseInt(e.target.value) })}
                                required
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="email">Email / Username</Label>
                        <Input
                            id="email"
                            type="email"
                            value={formData.imapUser}
                            onChange={(e) => setFormData({ ...formData, imapUser: e.target.value })}
                            placeholder="you@example.com"
                            required
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="password">Password / App Password</Label>
                        <Input
                            id="password"
                            type="password"
                            value={formData.imapPassword}
                            onChange={(e) => setFormData({ ...formData, imapPassword: e.target.value })}
                            required
                        />
                    </div>

                    <div className="pt-4 border-t border-border">
                        <p className="text-xs text-muted mb-4">SMTP Settings (Optional if same)</p>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="smtpHost">SMTP Host</Label>
                                <Input
                                    id="smtpHost"
                                    value={formData.smtpHost}
                                    onChange={(e) => setFormData({ ...formData, smtpHost: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="smtpPort">Port</Label>
                                <Input
                                    id="smtpPort"
                                    type="number"
                                    value={formData.smtpPort}
                                    onChange={(e) => setFormData({ ...formData, smtpPort: parseInt(e.target.value) })}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <Button
                    type="submit"
                    className="w-full"
                    variant="dawn"
                    disabled={login.isPending}
                >
                    {login.isPending ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                        "Connect"
                    )}
                </Button>

                {login.error && (
                    <p className="text-danger text-sm text-center mt-4">
                        {login.error.message}
                    </p>
                )}
            </form>
        </motion.div>
    )
}
