import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { NewPost } from "@/components/app/new-post"
import { ScreenHeader, text } from "@/components/app/ui"
import { getUploadableEvents, getUploadsEnabled, getViewer } from "@/lib/convex"
import { requestTime } from "@/lib/event-time"
import { loginUrl, pageToken } from "@/lib/session"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Nuevo post", robots: { index: false } }

/**
 * Crear un post (mobile/src/app/photo/new.tsx). `?evento=<id>&titulo=<título>` llega desde la ficha
 * del evento, con el encuentro ya elegido. Pide sesión y @usuario.
 */
export default async function NewPhotoPage({ searchParams }: PageProps<"/foto/nueva">) {
  const params = await searchParams
  const str = (v: string | string[] | undefined) => (typeof v === "string" && v.length < 200 ? v : undefined)
  const eventId = str(params.evento)
  const title = str(params.titulo)
  const self = eventId ? `/foto/nueva?${new URLSearchParams({ evento: eventId, titulo: title ?? "" })}` : "/foto/nueva"

  const token = await pageToken(self)
  const viewer = await getViewer(token)
  if (!token || !viewer) redirect(loginUrl(self))
  if (!viewer.username) redirect(`/usuario?next=${encodeURIComponent(self)}`)

  if (!(await getUploadsEnabled())) {
    return (
      <div className="flex min-h-dvh flex-col">
        <ScreenHeader title="Muy pronto" icon="close" fallback="/feed" />
        <main className="flex flex-1 items-center justify-center px-6 text-center">
          <p className={cn(text.body, "text-muted-foreground")}>Vas a poder subir fotos de los encuentros a los que fuiste.</p>
        </main>
      </div>
    )
  }

  const options = eventId ? [] : await getUploadableEvents(token)
  return <NewPost fixedEvent={eventId ? { id: eventId, title: title ?? "" } : null} options={options} now={requestTime()} />
}
