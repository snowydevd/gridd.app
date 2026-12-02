import Link from "next/link"
import { ArrowRight02Icon } from "@hugeicons/core-free-icons"

import { PhotoPost } from "@/components/app/photo-post"
import { Icon, SectionHeader, text } from "@/components/app/ui"
import type { PhotoView } from "@/lib/convex"
import { clampPhotoAspect } from "@/lib/time-ago"

/** Encabezado del post (avatar 36 + separación), como `PREVIEW_HEADER` en la app. */
const HEADER = 44
/** Franja del color del fondo al final, donde va "Ir al feed →". */
const SOLID = 64

/**
 * "Fotos de la comunidad" en Inicio (mobile/src/app/(tabs)/index.tsx): un solo post, cortado a 3/4 del
 * ancho y fundido con el fondo desde arriba de la foto, con "Ir al feed →" encima.
 * El alto sale del ancho real con unidades de contenedor (`cqw`).
 */
export function FeedPreview({ photo, signedIn }: { photo: PhotoView; signedIn: boolean }) {
  const aspect = clampPhotoAspect(photo.width, photo.height)
  const visible = `min(${100 / aspect}cqw, 75cqw)`
  return (
    <section className="mt-8">
      <SectionHeader title="Fotos de la comunidad" />
      <div className="-mx-4 [container-type:inline-size]">
        <div className="relative overflow-hidden" style={{ height: `calc(${HEADER}px + ${visible})` }}>
          <PhotoPost photo={photo} signedIn={signedIn} compact />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0"
            style={{
              top: HEADER,
              bottom: SOLID,
              backgroundImage:
                "linear-gradient(180deg, transparent 0%, color-mix(in srgb, var(--background) 25%, transparent) 30%, color-mix(in srgb, var(--background) 70%, transparent) 65%, var(--background) 100%)",
            }}
          />
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 bg-background" style={{ height: SOLID }} />
          <Link
            href="/feed"
            className="absolute inset-x-0 bottom-4 mx-auto flex w-fit items-center gap-1.5 rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
          >
            <span className={text.heading}>Ir al feed</span>
            <Icon icon={ArrowRight02Icon} className="size-[18px]" />
          </Link>
        </div>
      </div>
    </section>
  )
}
