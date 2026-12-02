import type { Metadata } from "next"

import { PublicProfile } from "@/components/app/public-profile"
import { ScreenHeader, text } from "@/components/app/ui"
import { displayName, getProfileByHandle, getUploadsEnabled, getUserPhotos, getViewer, profileHandle } from "@/lib/convex"
import { requestTime } from "@/lib/event-time"
import { pageToken } from "@/lib/session"
import { cn } from "@/lib/utils"

export async function generateMetadata({ params }: PageProps<"/u/[handle]">): Promise<Metadata> {
  const { handle } = await params
  const profile = await getProfileByHandle(decodeURIComponent(handle))
  if (!profile) return { title: "Perfil no encontrado", robots: { index: false } }
  const who = displayName(profile)
  return {
    title: profile.name && profile.username ? `${profile.name} (@${profile.username})` : who,
    description: profile.events ? `Los encuentros y las fotos de ${who} en Gridd.` : `Las fotos y los autos de ${who} en Gridd.`,
    alternates: { canonical: `/u/${profileHandle(profile)}` },
    openGraph: profile.image ? { images: [profile.image] } : undefined,
  }
}

/**
 * Perfil público de cualquier usuario (components/app/public-profile.tsx). El link es
 * gridd.app/u/<@usuario>, o el id para quien no tiene @usuario; con la app instalada, lo abre ella.
 */
export default async function UserProfilePage({ params }: PageProps<"/u/[handle]">) {
  const { handle } = await params
  const token = await pageToken(`/u/${handle}`)
  const [profile, viewer, uploadsEnabled] = await Promise.all([
    getProfileByHandle(decodeURIComponent(handle), token),
    getViewer(token),
    getUploadsEnabled(),
  ])

  if (!profile) {
    return (
      <div className="flex min-h-dvh flex-col">
        <ScreenHeader fallback="/" />
        <main className="flex flex-1 items-center justify-center px-6 text-center">
          <p className={cn(text.body, "text-muted-foreground")}>Este perfil no existe.</p>
        </main>
      </div>
    )
  }

  const photos = await getUserPhotos(profile._id, null, token)
  return (
    <PublicProfile profile={profile} photos={photos} signedIn={!!viewer} uploadsEnabled={uploadsEnabled} now={requestTime()} />
  )
}
