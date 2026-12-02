"use client"

import { useRouter } from "next/navigation"
import { useEffect, useRef, useState, useTransition } from "react"
import { ArrowLeft01Icon, Cancel01Icon, Image01Icon } from "@hugeicons/core-free-icons"

import { NoticeDialog } from "@/components/app/dialog"
import { buttonClass, Icon, iconButtonClass, text } from "@/components/app/ui"
import type { GriddEvent } from "@/lib/convex"
import { DEFAULT_COVER, whenLabel } from "@/lib/event-format"
import { createPhoto, photoUploadUrl } from "@/lib/feed-actions"
import { clampPhotoAspect } from "@/lib/time-ago"
import { IMAGE_ACCEPT, uploadImage } from "@/lib/upload"
import { cn } from "@/lib/utils"

/** Largo máximo de la descripción (`MAX_CAPTION` en mobile/convex/lib/photoRules.ts). */
const MAX_CAPTION = 200
/** Lado más largo de la foto que se sube: entra en el feed y en lo que acepta Jev (≤ 1568 px). */
const PHOTO_MAX_SIDE = 1440

type Step = "event" | "photo" | "details"

const TITLES: Record<Step, { title: string; text: string }> = {
  event: { title: "¿De qué encuentro es?", text: "Elegí uno de los encuentros a los que fuiste o vas hoy." },
  photo: { title: "Elegí la foto", text: "Se publica con su forma, sin recortar." },
  details: { title: "Contá algo", text: "Una descripción (si querés) y si Gridd la puede compartir." },
}

type Picked = { file: File; url: string; width: number; height: number }

/**
 * Crear un post en pasos (mobile/src/app/photo/new.tsx). Con el encuentro ya elegido (desde su ficha):
 * foto → descripción. Si no: encuentro → foto → descripción, con los encuentros a los que estás
 * anotado que hoy aceptan fotos.
 */
export function NewPost({
  fixedEvent,
  options,
  now,
}: {
  fixedEvent: { id: string; title: string } | null
  options: GriddEvent[]
  now: number
}) {
  const router = useRouter()
  const steps: Step[] = fixedEvent ? ["photo", "details"] : ["event", "photo", "details"]
  const [index, setIndex] = useState(0)
  const step = steps[index]
  const isLast = index === steps.length - 1
  const [chosen, setChosen] = useState<{ id: string; title: string } | null>(fixedEvent)
  const [picked, setPicked] = useState<Picked | null>(null)
  const [caption, setCaption] = useState("")
  const [consent, setConsent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [uploading, startUpload] = useTransition()
  const fileInput = useRef<HTMLInputElement>(null)

  // La vista previa usa una URL local: se libera al cambiar de foto o salir.
  useEffect(() => () => void (picked && URL.revokeObjectURL(picked.url)), [picked])

  const pick = async (file: File | undefined) => {
    if (!file) return
    try {
      const bitmap = await createImageBitmap(file)
      setPicked({ file, url: URL.createObjectURL(file), width: bitmap.width, height: bitmap.height })
      bitmap.close()
    } catch {
      setError("No pudimos abrir esa imagen. Probá con una JPG o PNG.")
    }
  }

  const publish = () => {
    if (!picked || !chosen) return
    startUpload(async () => {
      const url = await photoUploadUrl()
      if (!url.ok) return fail(url)
      let uploaded: { storageId: string; width: number; height: number }
      try {
        uploaded = await uploadImage(url.value, picked.file, { maxWidth: PHOTO_MAX_SIDE, maxHeight: PHOTO_MAX_SIDE })
      } catch {
        return setError("No pudimos subir la foto. Revisá tu conexión y probá de nuevo.")
      }
      const result = await createPhoto({ eventId: chosen.id, ...uploaded, caption, shareConsent: consent })
      if (!result.ok) return fail(result)
      setDone(true)
    })
  }

  const fail = (result: { reason: "auth" } | { reason: "error"; message: string; needsUsername?: true }) => {
    if (result.reason === "auth") return router.push(`/ingresar?next=${encodeURIComponent("/foto/nueva")}`)
    if (result.needsUsername) return router.push(`/usuario?next=${encodeURIComponent("/foto/nueva")}`)
    setError(result.message)
  }

  const ready = step === "event" ? !!chosen : step === "photo" ? !!picked : true
  const back = () => (index === 0 ? router.back() : setIndex(index - 1))

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 bg-background/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-xl items-center gap-4 px-4 pt-2 pb-3">
          <button type="button" onClick={back} aria-label={index === 0 ? "Cerrar" : "Volver"} className={iconButtonClass()}>
            <Icon icon={index === 0 ? Cancel01Icon : ArrowLeft01Icon} strokeWidth={2} />
          </button>
          <div className="flex flex-1 gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={index + 1}>
            {steps.map((s, i) => (
              <span key={s} className={cn("h-1 flex-1 rounded-full", i <= index ? "bg-brand-text" : "bg-border")} />
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 pt-4 pb-8">
        <div className="flex flex-col gap-2">
          <p className={cn(text.overline, "text-muted-foreground")}>
            Paso {index + 1} de {steps.length}
            {step !== "event" && chosen ? ` · ${chosen.title}` : ""}
          </p>
          <h1 className={text.display}>{TITLES[step].title}</h1>
          <p className={cn(text.body, "text-muted-foreground")}>{TITLES[step].text}</p>
        </div>

        {step === "event" &&
          (options.length === 0 ? (
            <p className={cn(text.body, "text-muted-foreground")}>
              No tenés encuentros para subir fotos. Anotate con «Voy!» y subí tus fotos el día del encuentro o en la semana siguiente.
            </p>
          ) : (
            <div role="radiogroup" aria-label="Encuentro" className="flex flex-col gap-1">
              {options.map((event) => {
                const selected = chosen?.id === event._id
                const when = whenLabel(event, now)
                return (
                  <button
                    key={event._id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setChosen({ id: event._id, title: event.title })}
                    className={cn(
                      "flex items-center gap-3 rounded-[16px] border p-2 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
                      selected ? "border-brand-text bg-card" : "border-transparent"
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={event.imageUrl ?? DEFAULT_COVER} alt="" className="h-[72px] w-[54px] shrink-0 rounded-[12px] bg-raised object-cover" />
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className={cn(text.overline, when.isToday ? "text-brand-text" : "text-muted-foreground")}>
                        {when.day} · {when.time}
                      </span>
                      <span className={cn(text.heading, "truncate")}>{event.title}</span>
                      <span className={cn(text.caption, "truncate text-muted-foreground")}>{event.placeName}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          ))}

        {step === "photo" && (
          <>
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              aria-label={picked ? "Cambiar foto" : "Elegir foto"}
              style={{ aspectRatio: picked ? clampPhotoAspect(picked.width, picked.height) : 4 / 5 }}
              className="w-full overflow-hidden rounded-[16px] border border-border bg-card outline-none active:opacity-80 focus-visible:ring-[3px] focus-visible:ring-ring/60"
            >
              {picked ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={picked.url} alt="La foto elegida" className="size-full object-cover" />
              ) : (
                <span className="flex size-full flex-col items-center justify-center gap-2 text-muted-foreground">
                  <Icon icon={Image01Icon} className="size-9" />
                  <span className={text.body}>Tocá para elegir una foto</span>
                </span>
              )}
            </button>
            <input
              ref={fileInput}
              type="file"
              accept={IMAGE_ACCEPT}
              hidden
              onChange={(e) => void pick(e.target.files?.[0])}
            />
          </>
        )}

        {step === "details" && (
          <>
            {picked && (
              <div className="flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={picked.url} alt="" className="h-[70px] w-14 rounded-[8px] bg-card object-cover" />
                <p className={cn(text.label, "line-clamp-2 flex-1 text-muted-foreground")}>{chosen?.title}</p>
              </div>
            )}
            <div className="flex flex-col gap-1">
              <textarea
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                maxLength={MAX_CAPTION}
                aria-label="Descripción"
                placeholder="Escribí una descripción (opcional)"
                className="min-h-[120px] rounded-[12px] border border-border bg-card p-4 text-base outline-none placeholder:text-disabled focus-visible:ring-[3px] focus-visible:ring-ring/60"
              />
              <span className={cn(text.caption, "self-end text-muted-foreground")}>
                {caption.length}/{MAX_CAPTION}
              </span>
            </div>
            <label className="flex cursor-pointer items-start gap-3">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-5 accent-[var(--brand)]" />
              <span className={text.body}>Autorizo a Gridd a publicar esta foto en sus redes sociales</span>
            </label>
          </>
        )}
      </main>

      <div className="sticky bottom-0 mx-auto w-full max-w-xl bg-background px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
        <button
          type="button"
          disabled={!ready || uploading}
          onClick={() => (isLast ? publish() : setIndex(index + 1))}
          className={buttonClass("primary", "w-full")}
        >
          {uploading ? "Subiendo…" : isLast ? "Publicar" : "Siguiente"}
        </button>
      </div>

      <NoticeDialog open={error !== null} title="No pudimos subir la foto" message={error ?? ""} onClose={() => setError(null)} />
      <NoticeDialog
        open={done}
        title="¡Listo!"
        message="Estamos revisando tu foto. Aparece en el feed en unos minutos."
        onClose={() => router.replace("/perfil")}
      />
    </div>
  )
}
