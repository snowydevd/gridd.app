import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Cancel01Icon, Clock01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"

import { ScreenHeader } from "@/components/app/ui"
import { OrganizerRequestForm } from "@/components/profile/organizer-request-form"
import { getViewer, isPublisher, query, type PublisherRequest } from "@/lib/convex"
import { loginUrl, pageToken } from "@/lib/session"

export const metadata: Metadata = { title: "Organizar encuentros", robots: { index: false } }

/**
 * Un usuario común pide permiso para publicar eventos; un admin lo aprueba desde el dashboard
 * (mobile/src/app/organizer-request.tsx).
 */
export default async function OrganizarPage() {
  const token = await pageToken("/perfil/organizar")
  const viewer = await getViewer(token)
  if (!token || !viewer) redirect(loginUrl("/perfil/organizar"))
  // Ya puede publicar (por ejemplo, lo aprobaron mientras tenía la página abierta).
  if (isPublisher(viewer)) redirect("/organizadores/panel")

  const request = await query<PublisherRequest>("publisherRequests:mine", {}, token)

  return (
    <div className="flex min-h-dvh flex-col">
      <ScreenHeader title="Organizar" fallback="/ajustes" />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 pb-[calc(env(safe-area-inset-bottom)+2rem)]">

        {request?.status === "pending" ? (
          <Status icon={Clock01Icon} title="Tu solicitud está en revisión">
            Cuando la aprobemos vas a poder publicar eventos desde tu perfil.
          </Status>
        ) : (
          <>
            {request?.status === "rejected" && (
              <Status icon={Cancel01Icon} tone="danger" title="No aprobamos tu última solicitud">
                Podés mandar otra con más detalles sobre los encuentros que organizás.
              </Status>
            )}
            <p className="text-base leading-7 text-muted-foreground">
              Para publicar eventos en Gridd necesitamos saber quién sos. Contanos qué encuentros organizás, dónde,
              y dejanos un Instagram o grupo donde podamos verlos.
            </p>
            <OrganizerRequestForm />
          </>
        )}
      </main>
    </div>
  )
}

function Status({
  icon,
  title,
  tone,
  children,
}: {
  icon: typeof Clock01Icon
  title: string
  tone?: "danger"
  children: React.ReactNode
}) {
  return (
    <div className="flex items-start gap-4 rounded-[16px] border border-border bg-card p-4">
      <HugeiconsIcon
        icon={icon}
        strokeWidth={1.8}
        aria-hidden
        className={tone === "danger" ? "size-6 shrink-0 text-destructive" : "size-6 shrink-0 text-brand-text"}
      />
      <div className="flex flex-col gap-1">
        <span className="font-medium">{title}</span>
        <span className="text-sm text-muted-foreground">{children}</span>
      </div>
    </div>
  )
}
