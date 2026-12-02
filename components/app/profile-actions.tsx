"use client"

import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { Add01Icon, Flag02Icon, MoreHorizontalIcon, Share08Icon, Tick02Icon } from "@hugeicons/core-free-icons"

import { ActionSheet, type SheetAction } from "@/components/app/dialog"
import { buttonClass, Icon, iconButtonClass, text } from "@/components/app/ui"
import { toggleFollow } from "@/lib/actions"
import { site } from "@/lib/site"
import { cn } from "@/lib/utils"

/** "Seguir" / "Siguiendo", al instante (como el optimistic update de la app). `path` es la URL del perfil. */
export function FollowButton({ id, path, following, signedIn }: { id: string; path: string; following: boolean; signedIn: boolean }) {
  const router = useRouter()
  const [value, setValue] = useState(following)
  const [error, setError] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  const follow = () => {
    if (!signedIn) return router.push(`/ingresar?next=${encodeURIComponent(path)}`)
    setError(null)
    setValue(!value)
    startTransition(async () => {
      const result = await toggleFollow({ organizerId: id })
      if (result.ok) return
      setValue(value)
      if (result.reason === "auth") router.push(`/ingresar?next=${encodeURIComponent(path)}`)
      // Seguir a un usuario común pide @usuario: se elige y vuelve al perfil.
      else if (result.needsUsername) router.push(`/usuario?next=${encodeURIComponent(path)}`)
      else setError(result.message)
    })
  }

  return (
    <>
      <button type="button" onClick={follow} aria-pressed={value} className={buttonClass(value ? "secondary" : "primary")}>
        <Icon icon={value ? Tick02Icon : Add01Icon} className="size-[18px]" strokeWidth={2} />
        {value ? "Siguiendo" : "Seguir"}
      </button>
      {error && (
        <p role="alert" className={cn(text.label, "text-destructive")}>
          {error}
        </p>
      )}
    </>
  )
}

/** "Más opciones": compartir el perfil (con su link gridd.app/u/…) y reportar al usuario. */
export function ProfileMore({
  id,
  path,
  name,
  message,
  isMe,
  signedIn,
}: {
  id: string
  path: string
  name: string
  message: string
  isMe: boolean
  signedIn: boolean
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)

  const share = async () => {
    const url = `${site.url}${path}`
    try {
      if (navigator.share) await navigator.share({ title: name, text: message, url })
      else await navigator.clipboard.writeText(`${message}\n${url}`)
    } catch {
      // Cerró el menú de compartir.
    }
  }

  const actions: SheetAction[] = [
    { label: "Compartir perfil", icon: Share08Icon, text: "Con el link a gridd.app.", onSelect: () => void share() },
    ...(isMe
      ? []
      : [
          {
            label: "Reportar usuario",
            icon: Flag02Icon,
            text: "Si se hace pasar por otro, publica spam o acosa.",
            style: "destructive" as const,
            onSelect: () =>
              signedIn
                ? router.push(`/reportar?usuario=${id}&titulo=${encodeURIComponent(name)}&volver=${encodeURIComponent(path)}`)
                : router.push(`/ingresar?next=${encodeURIComponent(path)}`),
          },
        ]),
  ]

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Más opciones" className={iconButtonClass()}>
        <Icon icon={MoreHorizontalIcon} />
      </button>
      <ActionSheet open={open} title={name} actions={actions} onClose={() => setOpen(false)} />
    </>
  )
}
