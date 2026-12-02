import type { Metadata } from "next"
import Link from "next/link"

import { PublicProfile } from "@/components/app/public-profile"
import { buttonClass, text } from "@/components/app/ui"
import { getProfile, getUploadsEnabled, getUserPhotos, getViewer } from "@/lib/convex"
import { requestTime } from "@/lib/event-time"
import { pageToken } from "@/lib/session"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Mi perfil", robots: { index: false } }

/**
 * La pestaña Perfil (mobile/src/app/(tabs)/profile.tsx): tu perfil público, con Guardados y la tuerca de
 * Ajustes arriba. Sin sesión, la invitación a entrar.
 */
export default async function PerfilPage() {
  const token = await pageToken("/perfil")
  const viewer = await getViewer(token)

  if (!token || !viewer) {
    return (
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-3 px-4 pt-[env(safe-area-inset-top)] text-center">
        <h1 className={text.title}>Estás como invitado</h1>
        <p className={cn(text.body, "text-muted-foreground")}>Creá una cuenta para anotarte a encuentros, subir fotos y seguir a otros.</p>
        <Link href="/ingresar?next=/perfil" className={buttonClass("primary", "mt-3 self-stretch")}>
          Iniciar sesión o registrarme
        </Link>
      </main>
    )
  }

  const [profile, photos, uploadsEnabled] = await Promise.all([
    getProfile(viewer._id, token),
    getUserPhotos(viewer._id, null, token),
    getUploadsEnabled(),
  ])
  if (!profile) return null

  return <PublicProfile profile={profile} photos={photos} signedIn uploadsEnabled={uploadsEnabled} now={requestTime()} asTab />
}
