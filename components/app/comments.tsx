"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { Delete02Icon, Flag02Icon, MoreHorizontalIcon, SentIcon } from "@hugeicons/core-free-icons"

import { ActionSheet, NoticeDialog, type SheetAction } from "@/components/app/dialog"
import { Avatar, profilePath } from "@/components/app/photo-post"
import { Icon, text } from "@/components/app/ui"
import { displayName, type CommentView } from "@/lib/convex"
import { addComment, removeComment } from "@/lib/feed-actions"
import { timeAgo } from "@/lib/time-ago"
import { cn } from "@/lib/utils"

/** Largo máximo de un comentario (`MAX_COMMENT` en mobile/convex/lib/photoRules.ts). */
const MAX_COMMENT = 500

/**
 * Los comentarios de un post (mobile/src/app/photo/[id].tsx y comment-row.tsx), del más viejo al más
 * nuevo, y el campo para escribir uno. Borrar: tu comentario o cualquiera en tu foto.
 */
export function Comments({
  photoId,
  comments,
  viewerId,
  hasUsername,
}: {
  photoId: string
  comments: CommentView[]
  viewerId: string | null
  hasUsername: boolean
}) {
  const router = useRouter()
  const here = `/foto/${photoId}`
  const [draft, setDraft] = useState("")
  const [hidden, setHidden] = useState<string[]>([])
  const [menu, setMenu] = useState<CommentView | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [sending, startSending] = useTransition()

  const send = () => {
    if (!viewerId) return router.push(`/ingresar?next=${encodeURIComponent(here)}`)
    if (!hasUsername) return router.push(`/usuario?next=${encodeURIComponent(here)}`)
    if (!draft.trim()) return
    startSending(async () => {
      const result = await addComment({ photoId, text: draft })
      if (result.ok) return setDraft("")
      if (result.reason === "auth") router.push(`/ingresar?next=${encodeURIComponent(here)}`)
      else if (result.needsUsername) router.push(`/usuario?next=${encodeURIComponent(here)}`)
      else setNotice(result.message)
    })
  }

  const remove = (comment: CommentView) =>
    startSending(async () => {
      setHidden((list) => [...list, comment._id])
      const result = await removeComment({ commentId: comment._id })
      if (result.ok) return
      setHidden((list) => list.filter((id) => id !== comment._id))
      setNotice(result.reason === "error" ? result.message : "Iniciá sesión de nuevo.")
    })

  const actionsFor = (comment: CommentView): SheetAction[] => {
    const author = displayName(comment.author)
    return [
      ...(comment.canDelete
        ? [{ icon: Delete02Icon, label: "Borrar comentario", style: "destructive" as const, onSelect: () => remove(comment) }]
        : []),
      ...(comment.author._id !== viewerId
        ? [
            {
              icon: Flag02Icon,
              label: "Reportar comentario",
              text: "Si es ofensivo, spam o se hace pasar por otro.",
              style: "destructive" as const,
              onSelect: () =>
                router.push(
                  viewerId
                    ? `/reportar?comentario=${comment._id}&titulo=${encodeURIComponent(`el comentario de ${author}`)}&volver=${encodeURIComponent(here)}`
                    : `/ingresar?next=${encodeURIComponent(here)}`
                ),
            },
          ]
        : []),
    ]
  }

  const visible = comments.filter((c) => !hidden.includes(c._id))

  return (
    <>
      <section aria-label="Comentarios" className="flex flex-col gap-4 px-4">
        {visible.length === 0 ? (
          <p className={cn(text.body, "py-6 text-center text-muted-foreground")}>Todavía no hay comentarios.</p>
        ) : (
          visible.map((comment) => (
            <div key={comment._id} className="flex items-start gap-3">
              <Link href={profilePath(comment.author)} aria-label={`Ver perfil de ${displayName(comment.author)}`} className="rounded-full">
                <Avatar src={comment.author.image} size={32} />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className={cn(text.body, "break-words")}>
                  <Link href={profilePath(comment.author)} className="font-semibold hover:underline">
                    {displayName(comment.author)}
                  </Link>{" "}
                  {comment.text}
                </p>
                <span suppressHydrationWarning className={cn(text.caption, "text-muted-foreground")}>
                  {timeAgo(comment.createdAt)}
                </span>
              </div>
              {actionsFor(comment).length > 0 && (
                <button type="button" onClick={() => setMenu(comment)} aria-label="Más opciones" className="p-1 text-muted-foreground">
                  <Icon icon={MoreHorizontalIcon} className="size-5" />
                </button>
              )}
            </div>
          ))
        )}
      </section>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          send()
        }}
        className="sticky bottom-0 mt-4 flex items-end gap-2 border-t border-border bg-background px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]"
      >
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault()
              send()
            }
          }}
          rows={1}
          maxLength={MAX_COMMENT}
          aria-label="Comentario"
          placeholder="Agregá un comentario…"
          className="max-h-32 min-h-11 flex-1 resize-none rounded-[12px] border border-border bg-card px-4 py-2.5 text-[15px] outline-none placeholder:text-disabled focus-visible:ring-[3px] focus-visible:ring-ring/60"
        />
        <button
          type="submit"
          disabled={sending || (!!viewerId && !draft.trim())}
          aria-label="Publicar comentario"
          className="flex size-11 items-center justify-center text-brand-text disabled:opacity-40"
        >
          <Icon icon={SentIcon} className="size-[22px]" />
        </button>
      </form>

      <ActionSheet
        open={menu !== null}
        title={menu ? displayName(menu.author) : undefined}
        actions={menu ? actionsFor(menu) : []}
        onClose={() => setMenu(null)}
      />
      <NoticeDialog open={notice !== null} title="No pudimos hacerlo" message={notice ?? ""} onClose={() => setNotice(null)} />
    </>
  )
}
