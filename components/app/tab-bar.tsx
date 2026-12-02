"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useState } from "react"
import { Add01Icon, Calendar03Icon, DashboardSquare01Icon, Image01Icon, MapsIcon, UserIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"

import { ActionSheet, NoticeDialog, type SheetAction } from "@/components/app/dialog"
import { cn } from "@/lib/utils"

/** Las pestañas de la app (mobile/src/components/tab-bar.tsx): sólo íconos, el texto es para lectores. */
const TABS: { href: string; label: string; icon: IconSvgElement }[] = [
  { href: "/", label: "Inicio", icon: DashboardSquare01Icon },
  { href: "/feed", label: "Feed", icon: Image01Icon },
  { href: "/mapa", label: "Mapa", icon: MapsIcon },
  { href: "/perfil", label: "Perfil", icon: UserIcon },
]

/** Alto de la barra sin la zona segura, como `TabBarHeight` en la app. */
export const TAB_BAR_HEIGHT = 64

export type CreateState = {
  signedIn: boolean
  /** Ya eligió @usuario (subir un post lo pide). */
  hasUsername: boolean
  isPublisher: boolean
  /** El servidor acepta fotos (`photos.uploadsEnabled`). */
  uploadsEnabled: boolean
}

/**
 * Barra de pestañas fija abajo, con la zona segura del iPhone. En el medio, el "+" flúor para todos:
 * sube un post y, a organizadores, les pregunta entre post y evento (como `createOptions` en la app).
 */
export function TabBar({ create }: { create: CreateState }) {
  const pathname = usePathname()
  const router = useRouter()
  const [sheet, setSheet] = useState(false)
  const [soon, setSoon] = useState(false)

  const newPost = () =>
    router.push(create.hasUsername ? "/foto/nueva" : `/usuario?next=${encodeURIComponent("/foto/nueva")}`)
  const newEvent = () => router.push("/organizadores/panel/nuevo")
  const options: SheetAction[] = [
    ...(create.uploadsEnabled
      ? [{ icon: Image01Icon, label: "Subir post", text: "Compartí una foto de un encuentro al que fuiste.", onSelect: newPost }]
      : []),
    ...(create.isPublisher
      ? [{ icon: Calendar03Icon, label: "Publicar evento", text: "Organizá un encuentro y que la gente se anote.", onSelect: newEvent }]
      : []),
  ]

  const onCreate = () => {
    if (!create.signedIn) return router.push(`/ingresar?next=${encodeURIComponent(pathname)}`)
    if (options.length === 0) return setSoon(true)
    if (options.length === 1) return options[0].onSelect()
    setSheet(true)
  }

  return (
    <>
      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto flex h-16 w-full max-w-xl items-stretch">
          {TABS.map((tab, i) => {
            const active = tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href)
            return (
              <div key={tab.href} className="contents">
                {i === 2 && (
                  <div className="flex flex-1 items-center justify-center">
                    <button
                      type="button"
                      onClick={onCreate}
                      aria-label="Crear"
                      className="flex size-[52px] items-center justify-center rounded-full bg-brand text-brand-foreground outline-none transition-transform active:scale-95 focus-visible:ring-[3px] focus-visible:ring-ring/60"
                    >
                      <HugeiconsIcon icon={Add01Icon} strokeWidth={2.2} aria-hidden className="size-6.5" />
                    </button>
                  </div>
                )}
                <Link
                  href={tab.href}
                  aria-label={tab.label}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex flex-1 items-center justify-center outline-none focus-visible:bg-raised",
                    active ? "text-foreground" : "text-muted-foreground"
                  )}
                >
                  <HugeiconsIcon icon={tab.icon} strokeWidth={active ? 2 : 1.7} aria-hidden className="size-[22px]" />
                  {active && <span aria-hidden className="absolute -top-px h-0.5 w-6 rounded-[1px] bg-brand-text" />}
                </Link>
              </div>
            )
          })}
        </div>
      </nav>
      <ActionSheet open={sheet} title="Crear" actions={options} onClose={() => setSheet(false)} />
      <NoticeDialog
        open={soon}
        title="Muy pronto"
        message="Vas a poder subir fotos de los encuentros a los que fuiste."
        onClose={() => setSoon(false)}
      />
    </>
  )
}
