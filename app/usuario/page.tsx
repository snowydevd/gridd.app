import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { ScreenHeader } from "@/components/app/ui"
import { UsernameForm } from "@/components/app/username-form"
import { getViewer } from "@/lib/convex"
import { loginUrl, pageToken, safeNext } from "@/lib/session"

export const metadata: Metadata = { title: "Tu @usuario", robots: { index: false } }

/** Elegir el @usuario (mobile/src/app/username.tsx). `next` es a dónde volver después de guardarlo. */
export default async function UsernamePage({ searchParams }: PageProps<"/usuario">) {
  const { next } = await searchParams
  const back = safeNext(next, "/perfil")
  const self = `/usuario?next=${encodeURIComponent(back)}`
  const token = await pageToken(self)
  const viewer = await getViewer(token)
  if (!token || !viewer) redirect(loginUrl(self))

  return (
    <div className="flex min-h-dvh flex-col">
      <ScreenHeader icon="close" fallback={back} />
      <UsernameForm current={viewer.username} next={back} />
    </div>
  )
}
