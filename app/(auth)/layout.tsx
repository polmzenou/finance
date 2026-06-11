import { Wallet } from "lucide-react"

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-muted/30 p-4">
      <div className="mb-8 flex items-center gap-2 text-2xl font-bold">
        <Wallet className="size-7 text-primary" />
        <span>FlowFinance</span>
      </div>
      <div className="w-full max-w-md">{children}</div>
    </div>
  )
}
