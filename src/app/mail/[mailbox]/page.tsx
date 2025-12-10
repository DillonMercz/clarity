import { MailboxView } from "@/components/mailbox-view"

export default async function Page({ params }: { params: Promise<{ mailbox: string }> }) {
    const { mailbox } = await params
    return <MailboxView mailbox={decodeURIComponent(mailbox)} />
}
