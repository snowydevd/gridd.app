"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowRight01Icon } from "@hugeicons/core-free-icons"
import type { IconSvgElement } from "@hugeicons/react"

import { buttonClass, Icon, text } from "@/components/app/ui"
import { cn } from "@/lib/utils"

export type SheetAction = {
  label: string
  icon: IconSvgElement
  /** Una línea que explica qué hace (opcional). */
  text?: string
  onSelect: () => void
  /** `destructive` va en rojo (reportar, borrar). */
  style?: "default" | "destructive"
}

/** Cuánto hay que arrastrar hacia abajo (px) para que se cierre al soltar, como en la app. */
const DRAG_TO_CLOSE = 80

/**
 * Hoja de opciones que sube desde abajo (`showSheet` de la app, mobile/src/components/bottom-sheet.tsx):
 * manija, título y una fila por opción con ícono, título y una línea de texto. Se cierra tocando
 * afuera, con Escape o arrastrándola hacia abajo. Para preguntas de sí/no sigue `ConfirmDialog`.
 */
export function ActionSheet({
  open,
  title,
  actions,
  onClose,
}: {
  open: boolean
  title?: string
  actions: SheetAction[]
  onClose: () => void
}) {
  const [drag, setDrag] = useState(0)
  const start = useRef<number | null>(null)

  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    document.addEventListener("keydown", esc)
    return () => document.removeEventListener("keydown", esc)
  }, [open, onClose])

  if (!open) return null

  const release = () => {
    if (start.current === null) return
    start.current = null
    if (drag > DRAG_TO_CLOSE) onClose()
    setDrag(0)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 animate-in fade-in duration-200" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse") start.current = e.clientY
        }}
        onPointerMove={(e) => start.current !== null && setDrag(Math.max(0, e.clientY - start.current))}
        onPointerUp={release}
        onPointerCancel={release}
        style={{ transform: drag ? `translateY(${drag}px)` : undefined }}
        className="flex w-full max-w-xl flex-col gap-2 rounded-t-[24px] border-t border-border bg-card px-4 pt-2 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] animate-in slide-in-from-bottom duration-200"
      >
        <span aria-hidden className="mb-2 h-1 w-10 self-center rounded-[2px] bg-border" />
        {title && <p className={cn(text.title, "mb-1 truncate")}>{title}</p>}
        {actions.map((a) => (
          <SheetOption
            key={a.label}
            action={a}
            onSelect={() => {
              onClose()
              a.onSelect()
            }}
          />
        ))}
      </div>
    </div>
  )
}

/** Una opción de la hoja: ícono en un círculo, título, una línea de texto y la flecha. */
export function SheetOption({ action, onSelect }: { action: SheetAction; onSelect: () => void }) {
  const destructive = action.style === "destructive"
  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex w-full items-center gap-4 rounded-[16px] bg-background p-4 text-left outline-none transition-opacity active:opacity-70 focus-visible:ring-[3px] focus-visible:ring-ring/60"
    >
      <span
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-full",
          destructive ? "bg-destructive text-destructive-foreground" : "bg-brand text-brand-foreground"
        )}
      >
        <Icon icon={action.icon} className="size-[22px]" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={cn(text.heading, destructive && "text-destructive")}>{action.label}</span>
        {action.text && <span className={cn(text.caption, "text-muted-foreground")}>{action.text}</span>}
      </span>
      <Icon icon={ArrowRight01Icon} className="size-[18px] text-muted-foreground" />
    </button>
  )
}

/** Confirmación de una acción que no se puede deshacer. */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  destructive,
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  message: string
  confirmLabel: string
  destructive?: boolean
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onCancel()
    document.addEventListener("keydown", esc)
    return () => document.removeEventListener("keydown", esc)
  }, [open, onCancel])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6" onClick={busy ? undefined : onCancel}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        className="flex w-full max-w-sm flex-col gap-3 rounded-[12px] bg-card p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <p className={text.heading}>{title}</p>
        <p className={cn(text.body, "text-muted-foreground")}>{message}</p>
        <div className="mt-2 flex gap-2">
          <button type="button" disabled={busy} onClick={onCancel} className={buttonClass("secondary", "min-h-11 flex-1 px-3")}>
            Volver
          </button>
          <button type="button" disabled={busy} onClick={onConfirm} className={buttonClass(destructive ? "danger" : "primary", "min-h-11 flex-1 px-3")}>
            {busy ? "Un momento…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

/** Un aviso con un solo botón (el `showDialog` de la app con "Entendido"). */
export function NoticeDialog({ open, title, message, onClose }: { open: boolean; title: string; message: string; onClose: () => void }) {
  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    document.addEventListener("keydown", esc)
    return () => document.removeEventListener("keydown", esc)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6" onClick={onClose}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        className="flex w-full max-w-sm flex-col gap-3 rounded-[12px] bg-card p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <p className={text.heading}>{title}</p>
        <p className={cn(text.body, "text-muted-foreground")}>{message}</p>
        <button type="button" onClick={onClose} className={buttonClass("primary", "mt-2 min-h-11")}>
          Entendido
        </button>
      </div>
    </div>
  )
}
