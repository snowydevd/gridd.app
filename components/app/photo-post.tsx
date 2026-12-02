"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { Comment01Icon, Delete02Icon, FavouriteIcon, Flag02Icon, MoreHorizontalIcon, Share08Icon, UserIcon } from "@hugeicons/core-free-icons"

import { ActionSheet, ConfirmDialog, NoticeDialog, type SheetAction } from "@/components/app/dialog"
import { Icon, text } from "@/components/app/ui"
import { displayName, type PhotoView } from "@/lib/convex"
import { removePhoto, setShareConsent, toggleLike } from "@/lib/feed-actions"
import { clampPhotoAspect, timeAgo } from "@/lib/time-ago"
import { cn } from "@/lib/utils"

const loginFor = (path: string) => `/ingresar?next=${encodeURIComponent(path)}`

/** El link al perfil de alguien: gridd.app/u/<@usuario>, o el id si no tiene. */
export const profilePath = (person: { _id: string; username: string | null }) => `/u/${person.username ?? person._id}`

/** Foto de perfil chica, o el ícono de persona si no tiene. */
export function Avatar({ src, size = 36 }: { src: string | null; size?: number }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" style={{ width: size, height: size }} className="shrink-0 rounded-full bg-card object-cover" />
  ) : (
    <span style={{ width: size, height: size }} className="flex shrink-0 items-center justify-center rounded-full bg-card text-muted-foreground">
      <Icon icon={UserIcon} className="size-[18px]" />
    </span>
  )
}

/**
 * Un post del feed (mobile/src/components/photo-post.tsx): quién la subió, en qué evento, la foto con
 * su forma, likes, comentarios y el texto. El like se ve al instante; si falla, vuelve atrás.
 * `compact` lo deja sin el texto (Inicio). `onRemoved` avisa cuando el dueño la borra.
 */
export function PhotoPost({
  photo,
  signedIn,
  compact,
  onRemoved,
}: {
  photo: PhotoView
  signedIn: boolean
  compact?: boolean
  onRemoved?: () => void
}) {
  const router = useRouter()
  const author = displayName(photo.author)
  const photoPath = `/foto/${photo._id}`
  const [like, setLike] = useState({ liked: photo.likedByMe, count: photo.likeCount })
  const [consent, setConsent] = useState(photo.shareConsent)
  const [menu, setMenu] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [notice, setNotice] = useState<{ title: string; message: string } | null>(null)
  const [busy, startTransition] = useTransition()

  const onLike = () => {
    if (!signedIn) return router.push(loginFor(photoPath))
    const before = like
    setLike({ liked: !like.liked, count: Math.max(0, like.count + (like.liked ? -1 : 1)) })
    startTransition(async () => {
      const result = await toggleLike({ photoId: photo._id })
      if (result.ok) return setLike({ liked: result.value.liked, count: result.value.likeCount })
      setLike(before)
      if (result.reason === "auth") router.push(loginFor(photoPath))
    })
  }

  const onToggleConsent = () =>
    startTransition(async () => {
      const result = await setShareConsent({ photoId: photo._id, consent: !consent })
      if (!result.ok) {
        if (result.reason === "auth") return router.push(loginFor(photoPath))
        return setNotice({ title: "No pudimos cambiar el permiso", message: result.message })
      }
      setConsent(!consent)
      if (result.value.alreadyPublished) {
        setNotice({
          title: "Tu foto ya se publicó",
          message: "Ya salió en el Instagram de Gridd. Escribinos desde Contacto y la bajamos.",
        })
      }
    })

  const onDelete = () =>
    startTransition(async () => {
      const result = await removePhoto({ photoId: photo._id })
      setConfirmDelete(false)
      if (result.ok) return onRemoved?.()
      if (result.reason === "auth") router.push(loginFor(photoPath))
      else setNotice({ title: "No pudimos borrar la foto", message: result.message })
    })

  const share = async () => {
    const url = `${window.location.origin}${photoPath}`
    try {
      if (navigator.share) await navigator.share({ title: `Foto de ${author}`, text: `${author} en ${photo.event.title}`, url })
      else await navigator.clipboard.writeText(url)
    } catch {
      // Cerró el menú de compartir.
    }
  }

  const actions: SheetAction[] = photo.isMine
    ? [
        {
          icon: Share08Icon,
          label: consent ? "Quitar permiso para redes" : "Dar permiso para redes",
          text: consent ? "Gridd no va a poder publicarla en Instagram." : "Gridd la puede elegir para publicarla en Instagram.",
          onSelect: onToggleConsent,
        },
        { icon: Delete02Icon, label: "Borrar foto", style: "destructive", onSelect: () => setConfirmDelete(true) },
      ]
    : [
        { icon: Share08Icon, label: "Compartir", text: "Mandá el link de la foto.", onSelect: () => void share() },
        {
          icon: Flag02Icon,
          label: "Reportar foto",
          text: "Si es ofensiva, no es suya o no es de autos.",
          style: "destructive",
          onSelect: () =>
            router.push(
              signedIn
                ? `/reportar?foto=${photo._id}&titulo=${encodeURIComponent(`la foto de ${author}`)}&volver=${encodeURIComponent(photoPath)}`
                : loginFor(photoPath)
            ),
        },
      ]

  const authorPath = profilePath(photo.author)

  return (
    <article className="flex flex-col gap-2">
      <header className="flex items-center gap-2 px-4">
        <Link href={authorPath} aria-label={`Ver perfil de ${author}`} className="rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60">
          <Avatar src={photo.author.image} />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col">
          <Link href={authorPath} className={cn(text.heading, "truncate outline-none hover:underline focus-visible:underline")}>
            {author}
          </Link>
          <Link href={`/e/${photo.event.slug}`} className={cn(text.caption, "truncate text-muted-foreground outline-none hover:underline focus-visible:underline")}>
            {photo.event.title} · <span suppressHydrationWarning>{timeAgo(photo.createdAt)}</span>
          </Link>
        </div>
        <button type="button" onClick={() => setMenu(true)} aria-label="Más opciones" className="p-1 text-muted-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60">
          <Icon icon={MoreHorizontalIcon} className="size-[22px]" />
        </button>
      </header>

      <Link href={photoPath} aria-label="Abrir foto" className="relative block bg-card outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60">
        {photo.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo.imageUrl}
            alt={photo.caption ?? `Foto de ${author} en ${photo.event.title}`}
            loading="lazy"
            style={{ aspectRatio: clampPhotoAspect(photo.width, photo.height) }}
            className="block w-full object-cover text-transparent"
          />
        )}
        {photo.status === "pending" && (
          <span className={cn(text.caption, "absolute top-3 left-3 rounded-[6px] bg-background px-2 py-0.5")}>Revisando…</span>
        )}
      </Link>

      <div className="flex gap-4 px-4">
        <button
          type="button"
          onClick={onLike}
          aria-pressed={like.liked}
          aria-label={like.liked ? "Quitar me gusta" : "Me gusta"}
          className="flex items-center gap-1 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
        >
          <Icon icon={FavouriteIcon} className={cn("size-6", like.liked ? "text-destructive [&_path]:fill-current" : "text-foreground")} />
          <span className={text.label}>{like.count}</span>
        </button>
        <Link href={photoPath} aria-label="Comentarios" className="flex items-center gap-1 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60">
          <Icon icon={Comment01Icon} className="size-[22px]" />
          <span className={text.label}>{photo.commentCount}</span>
        </Link>
      </div>

      {!compact && photo.caption && (
        <p className={cn(text.body, "px-4 break-words")}>
          <span className="font-semibold">{author} </span>
          {photo.caption}
        </p>
      )}

      <ActionSheet open={menu} title={author} actions={actions} onClose={() => setMenu(false)} />
      <ConfirmDialog
        open={confirmDelete}
        title="Borrar foto"
        message="Se borra con sus likes y comentarios. No se puede deshacer."
        confirmLabel="Borrar"
        destructive
        busy={busy}
        onConfirm={onDelete}
        onCancel={() => setConfirmDelete(false)}
      />
      <NoticeDialog open={notice !== null} title={notice?.title ?? ""} message={notice?.message ?? ""} onClose={() => setNotice(null)} />
    </article>
  )
}

/** El post en su propia pantalla (`/foto/<id>`): si el dueño lo borra, vuelve al feed. */
export function PhotoPostPage({ photo, signedIn }: { photo: PhotoView; signedIn: boolean }) {
  const router = useRouter()
  return <PhotoPost photo={photo} signedIn={signedIn} onRemoved={() => router.replace("/feed")} />
}
