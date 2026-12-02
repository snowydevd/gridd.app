"use client"

import Link from "next/link"
import { useEffect, useRef, useState, useTransition } from "react"

import { PhotoPost } from "@/components/app/photo-post"
import { buttonClass, text } from "@/components/app/ui"
import type { PageOf, PhotoView } from "@/lib/convex"
import { loadPhotos } from "@/lib/feed-actions"
import { cn } from "@/lib/utils"

type Source = { source: "feed" } | { source: "user" | "event"; id: string }

/**
 * Las fotos de `first` y las páginas siguientes, que se piden solas al llegar al final (como el
 * `onEndReached` de la app). `remove` saca una que el dueño borró.
 */
function usePhotoPages(first: PageOf<PhotoView>, from: Source) {
  const [photos, setPhotos] = useState(first.items)
  const [cursor, setCursor] = useState(first.cursor)
  const [loading, startLoading] = useTransition()
  const sentinel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const node = sentinel.current
    if (!node || !cursor) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || loading) return
        startLoading(async () => {
          const next = await loadPhotos({ ...from, cursor } as Parameters<typeof loadPhotos>[0])
          setPhotos((list) => [...list, ...next.items.filter((p) => !list.some((q) => q._id === p._id))])
          setCursor(next.cursor)
        })
      },
      { rootMargin: "600px" }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [cursor, from, loading])

  const remove = (id: string) => setPhotos((list) => list.filter((p) => p._id !== id))
  return { photos, remove, loading, sentinel }
}

/** El feed: un post debajo del otro, con "cargar más" automático. */
export function PhotoFeed({ first, signedIn, empty }: { first: PageOf<PhotoView>; signedIn: boolean; empty: React.ReactNode }) {
  const [from] = useState<Source>({ source: "feed" })
  const { photos, remove, loading, sentinel } = usePhotoPages(first, from)
  if (photos.length === 0) return <>{empty}</>
  return (
    <div className="flex flex-col gap-8">
      {photos.map((photo) => (
        <PhotoPost key={photo._id} photo={photo} signedIn={signedIn} onRemoved={() => remove(photo._id)} />
      ))}
      <div ref={sentinel} aria-hidden />
      {loading && <Spinner />}
    </div>
  )
}

/** Grilla de 3 columnas (mobile/src/components/photo-grid.tsx): cada foto abre su post. */
export function PhotoGrid({ first, from }: { first: PageOf<PhotoView>; from: { source: "user" | "event"; id: string } }) {
  const [source] = useState(from)
  const { photos, loading, sentinel } = usePhotoPages(first, source)
  return (
    <>
      <div className="grid grid-cols-3 gap-0.5">
        {photos.map((photo) => (
          <Link
            key={photo._id}
            href={`/foto/${photo._id}`}
            title={photo.caption ?? photo.event.title}
            className="relative aspect-square overflow-hidden bg-card outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
          >
            {photo.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo.imageUrl} alt={photo.caption ?? `Foto en ${photo.event.title}`} loading="lazy" className="size-full object-cover text-transparent" />
            )}
            {photo.status === "pending" && (
              <span className={cn(text.caption, "absolute top-1.5 left-1.5 rounded-[6px] bg-background px-1.5 py-0.5")}>Revisando…</span>
            )}
          </Link>
        ))}
      </div>
      <div ref={sentinel} aria-hidden />
      {loading && <Spinner />}
    </>
  )
}

export function Spinner() {
  return (
    <span role="status" aria-label="Cargando" className="mx-auto my-4 block size-6 animate-spin rounded-full border-2 border-border border-t-brand-text" />
  )
}

/** "Subir mi primer post", para tu perfil y el feed vacío. */
export function NewPostButton({ hasUsername, label = "Subir mi primer post" }: { hasUsername: boolean; label?: string }) {
  return (
    <Link href={hasUsername ? "/foto/nueva" : `/usuario?next=${encodeURIComponent("/foto/nueva")}`} className={buttonClass("primary")}>
      {label}
    </Link>
  )
}
