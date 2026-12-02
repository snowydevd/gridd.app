import type { Metadata } from "next"

import { Comments } from "@/components/app/comments"
import { PhotoPostPage } from "@/components/app/photo-post"
import { ScreenHeader, text } from "@/components/app/ui"
import { displayName, getComments, getPhoto, getViewer } from "@/lib/convex"
import { pageToken } from "@/lib/session"
import { cn } from "@/lib/utils"

export async function generateMetadata({ params }: PageProps<"/foto/[id]">): Promise<Metadata> {
  const { id } = await params
  const photo = await getPhoto(id)
  if (!photo) return { title: "Foto no disponible", robots: { index: false } }
  const who = displayName(photo.author)
  return {
    title: `Foto de ${who} en ${photo.event.title}`,
    description: photo.caption ?? `${who} en ${photo.event.title}, en Gridd.`,
    alternates: { canonical: `/foto/${photo._id}` },
    openGraph: photo.imageUrl ? { images: [{ url: photo.imageUrl, width: photo.width, height: photo.height }] } : undefined,
  }
}

/** Un post con sus comentarios (mobile/src/app/photo/[id].tsx). Los invitados lo ven; para comentar, entrar. */
export default async function PhotoPage({ params }: PageProps<"/foto/[id]">) {
  const { id } = await params
  const token = await pageToken(`/foto/${id}`)
  const [photo, viewer] = await Promise.all([getPhoto(id, token), getViewer(token)])

  if (!photo) {
    return (
      <div className="flex min-h-dvh flex-col">
        <ScreenHeader fallback="/feed" />
        <main className="flex flex-1 items-center justify-center px-6 text-center">
          <p className={cn(text.body, "text-muted-foreground")}>Esta foto no está disponible.</p>
        </main>
      </div>
    )
  }

  const comments = await getComments(photo._id, null, token)

  return (
    <div className="flex min-h-dvh flex-col">
      <ScreenHeader fallback="/feed" />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6">
        <PhotoPostPage photo={photo} signedIn={!!viewer} />
        <Comments photoId={photo._id} comments={comments.items} viewerId={viewer?._id ?? null} hasUsername={!!viewer?.username} />
      </main>
    </div>
  )
}
