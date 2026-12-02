"use client"

import { useRouter } from "next/navigation"
import { useEffect, useState, useTransition } from "react"

import { buttonClass, text } from "@/components/app/ui"
import { checkUsername, saveUsername } from "@/lib/feed-actions"
import { cn } from "@/lib/utils"

/** El mismo formato que valida Convex (mobile/convex/lib/username.ts). */
const PATTERN = /^[a-z0-9._]{3,20}$/

/**
 * Elegir o cambiar el @usuario (mobile/src/app/username.tsx): mientras se escribe avisa si está tomado;
 * al guardar vuelve a `next` (lo que se quería hacer: seguir, comentar, subir).
 */
export function UsernameForm({ current, next }: { current: string | null; next: string }) {
  const router = useRouter()
  const [value, setValue] = useState(current ?? "")
  const [status, setStatus] = useState<{ ok: boolean; error: string | null } | null>(null)
  const [saving, startSaving] = useTransition()

  const clean = value.trim().toLowerCase()
  const formatError =
    clean && !PATTERN.test(clean) ? "Entre 3 y 20 caracteres: letras, números, punto o guion bajo." : null

  // Se consulta un rato después de dejar de escribir.
  useEffect(() => {
    if (!clean || formatError || clean === current) return
    let live = true
    const timer = setTimeout(async () => {
      const result = await checkUsername({ username: clean })
      if (live) setStatus(result)
    }, 350)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [clean, formatError, current])

  const error = formatError ?? (status && !status.ok ? status.error : null)

  const save = () =>
    startSaving(async () => {
      const result = await saveUsername({ username: clean })
      if (result.ok) return router.replace(next)
      if (result.reason === "auth") return router.push(`/ingresar?next=${encodeURIComponent(`/usuario?next=${next}`)}`)
      setStatus({ ok: false, error: result.message })
    })

  return (
    <>
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 pt-2">
        <div className="flex flex-col gap-2">
          <h1 className={text.display}>{current ? "Cambiá tu @usuario" : "Elegí tu @usuario"}</h1>
          <p className={cn(text.body, "text-muted-foreground")}>Así te van a ver en las fotos y comentarios.</p>
        </div>
        <div className="flex flex-col gap-2">
          <label className="flex h-14 items-center gap-1 rounded-[12px] border border-border bg-card px-4 focus-within:ring-[3px] focus-within:ring-ring/60">
            <span className="text-lg font-semibold text-muted-foreground">@</span>
            <input
              value={value}
              onChange={(e) => {
                setStatus(null)
                setValue(e.target.value.replace(/^@/, "").toLowerCase())
              }}
              autoFocus
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              maxLength={20}
              aria-label="@usuario"
              aria-invalid={!!error}
              placeholder="tu.usuario"
              className="h-full flex-1 bg-transparent text-lg outline-none placeholder:text-disabled"
            />
          </label>
          {error && (
            <p role="alert" className={cn(text.label, "text-destructive")}>
              {error}
            </p>
          )}
        </div>
      </main>
      <div className="sticky bottom-0 mx-auto w-full max-w-xl bg-background px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
        <button type="button" onClick={save} disabled={!clean || !!error || saving} className={buttonClass("primary", "w-full")}>
          {saving ? "Guardando…" : "Guardar"}
        </button>
      </div>
    </>
  )
}
