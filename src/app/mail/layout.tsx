import { Sidebar } from "@/components/sidebar"
import { redirect } from "next/navigation"
import { cookies } from "next/headers"

export default async function MailLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const cookieStore = await cookies()
    const session = cookieStore.get("session")

    if (!session) {
        redirect("/")
    }

    return (
        <div className="flex h-screen bg-background overflow-hidden">
            <Sidebar />
            <main className="flex-1 overflow-hidden flex flex-col">
                {children}
            </main>
        </div>
    )
}
