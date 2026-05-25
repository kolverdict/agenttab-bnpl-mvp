import Link from "next/link"

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-4">
      <div className="mb-8">
        <Link href="/" className="text-2xl font-bold tracking-tight text-slate-900">
          AgentTab
        </Link>
      </div>
      <div className="w-full max-w-md">{children}</div>
    </div>
  )
}
