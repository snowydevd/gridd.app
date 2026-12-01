import type { MetadataRoute } from "next"

import { listAllEvents, pastEventHasContent } from "@/lib/convex"
import { site } from "@/lib/site"

// Se arma en cada pedido: los eventos cambian todo el tiempo y el build no tiene que depender de Convex.
export const dynamic = "force-dynamic"

/** Cuántas fichas de eventos entran como máximo (el límite de un sitemap es 50.000 URLs). */
const MAX_EVENTS = 500

/**
 * Sitemap (GRI-22): Inicio (los encuentros), la lista completa, la landing, las páginas legales y la
 * ficha de cada encuentro (`/e/<slug>`), próximo o pasado con descripción: el contenido propio del sitio.
 */
const staticRoutes = [
  { path: "/", changeFrequency: "daily", priority: 1 },
  { path: "/eventos", changeFrequency: "daily", priority: 0.9 },
  { path: "/mapa", changeFrequency: "daily", priority: 0.8 },
  { path: "/nosotros", changeFrequency: "weekly", priority: 0.8 },
  { path: "/testers", changeFrequency: "monthly", priority: 0.6 },
  { path: "/normas", changeFrequency: "yearly", priority: 0.4 },
  { path: "/terminos", changeFrequency: "yearly", priority: 0.3 },
  { path: "/privacidad", changeFrequency: "yearly", priority: 0.3 },
  { path: "/contacto", changeFrequency: "yearly", priority: 0.3 },
] as const satisfies readonly {
  path: string
  changeFrequency: NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>
  priority: number
}[]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date()

  const pages: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    // La raíz va sin barra final, igual que su canónica.
    url: route.path === "/" ? site.url : `${site.url}${route.path}`,
    lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }))

  // Si Convex no responde, el sitemap sale igual con las páginas fijas.
  const events = await listAllEvents(MAX_EVENTS).catch((error) => {
    console.error("[sitemap] no se pudieron leer los eventos:", error)
    return []
  })

  // Los próximos van todos; los que ya pasaron, sólo si tienen descripción (los mismos que la ficha
  // deja indexar, ver `pastEventHasContent`). Así el sitio acumula fichas en vez de perderlas.
  const now = lastModified.getTime()
  const listed = events.filter((event) => event.endsAt >= now || pastEventHasContent(event))

  return [
    ...pages,
    ...listed.map((event) => {
      const upcoming = event.endsAt >= now
      return {
        url: `${site.url}/e/${event.slug}`,
        lastModified: new Date(event.updatedAt ?? event.endsAt),
        changeFrequency: upcoming ? ("daily" as const) : ("monthly" as const),
        priority: upcoming ? 0.7 : 0.5,
      }
    }),
  ]
}
