"use server"

import { revalidatePath } from "next/cache"

import { withSession, type ActionResult } from "@/lib/authed"
import {
  getEventPhotos,
  getFeed,
  getUserPhotos,
  mutation,
  query,
  type PageOf,
  type PhotoView,
} from "@/lib/convex"
import { getToken } from "@/lib/session"

/**
 * Las acciones del feed de fotos (mobile/src/services/photos.ts, comments, username): likes,
 * comentarios, subir y borrar fotos, el @usuario y "cargar más". Siempre con el token de la sesión;
 * los mensajes de error de Convex llegan en español.
 */

const RETRY = "Revisá tu conexión y probá de nuevo."
const invalid = (message: string) => ({ ok: false, reason: "error", message }) as const
const isId = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length < 64
const isCursor = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length < 2000

/** Lo que cambia (un comentario, una foto borrada) se ve en todas las pantallas. */
const refresh = () => revalidatePath("/", "layout")

/** Like / quitar like (`photos.toggleLike`). Sin refrescar: el cliente ya lo muestra al instante. */
export async function toggleLike(input: { photoId: string }): Promise<ActionResult<{ liked: boolean; likeCount: number }>> {
  if (!isId(input?.photoId)) return invalid("No encontramos la foto.")
  return withSession("foto:like", "No pudimos guardar el me gusta. " + RETRY, (token) =>
    mutation<{ liked: boolean; likeCount: number }>("photos:toggleLike", { photoId: input.photoId }, token)
  )
}

export async function addComment(input: { photoId: string; text: string }): Promise<ActionResult> {
  if (!isId(input?.photoId) || typeof input.text !== "string") return invalid("Escribí algo para comentar.")
  const result = await withSession("comentar", "No pudimos publicar el comentario. " + RETRY, async (token) => {
    await mutation("comments:add", { photoId: input.photoId, text: input.text }, token)
    return null
  })
  if (result.ok) refresh()
  return result
}

export async function removeComment(input: { commentId: string }): Promise<ActionResult> {
  if (!isId(input?.commentId)) return invalid("No encontramos el comentario.")
  const result = await withSession("comentario:borrar", "No pudimos borrar el comentario. " + RETRY, async (token) => {
    await mutation("comments:remove", { commentId: input.commentId }, token)
    return null
  })
  if (result.ok) refresh()
  return result
}

export async function removePhoto(input: { photoId: string }): Promise<ActionResult> {
  if (!isId(input?.photoId)) return invalid("No encontramos la foto.")
  const result = await withSession("foto:borrar", "No pudimos borrar la foto. " + RETRY, async (token) => {
    await mutation("photos:remove", { photoId: input.photoId }, token)
    return null
  })
  if (result.ok) refresh()
  return result
}

/** Permiso para que Gridd la publique en Instagram. `alreadyPublished`: ya salió, no se baja sola. */
export async function setShareConsent(input: { photoId: string; consent: boolean }): Promise<ActionResult<{ alreadyPublished: boolean }>> {
  if (!isId(input?.photoId) || typeof input.consent !== "boolean") return invalid("No encontramos la foto.")
  const result = await withSession("foto:permiso", "No pudimos cambiar el permiso. " + RETRY, (token) =>
    mutation<{ alreadyPublished: boolean }>("photos:setShareConsent", { photoId: input.photoId, consent: input.consent }, token)
  )
  if (result.ok) refresh()
  return result
}

/** URL de un solo uso para subir la foto directo a Convex (`photos.generateUploadUrl`). */
export async function photoUploadUrl(): Promise<ActionResult<string>> {
  return withSession("foto:upload-url", RETRY, (token) => mutation<string>("photos:generateUploadUrl", {}, token))
}

/** Crea el post con la foto ya subida (`photos.create`). Queda en revisión hasta que la aprueba Jev. */
export async function createPhoto(input: {
  eventId: string
  storageId: string
  width: number
  height: number
  caption: string
  shareConsent: boolean
}): Promise<ActionResult> {
  if (
    !isId(input?.eventId) ||
    !isId(input.storageId) ||
    !Number.isFinite(input.width) ||
    !Number.isFinite(input.height) ||
    typeof input.caption !== "string" ||
    typeof input.shareConsent !== "boolean"
  ) {
    return invalid("Elegí el encuentro y la foto.")
  }
  const result = await withSession("foto:crear", "No pudimos subir la foto. " + RETRY, async (token) => {
    await mutation(
      "photos:create",
      {
        eventId: input.eventId,
        storageId: input.storageId,
        width: Math.round(input.width),
        height: Math.round(input.height),
        caption: input.caption.trim() || undefined,
        shareConsent: input.shareConsent,
      },
      token
    )
    return null
  })
  if (result.ok) refresh()
  return result
}

/** Guarda el @usuario (`users.setUsername`); Convex lo normaliza y valida. */
export async function saveUsername(input: { username: string }): Promise<ActionResult<{ username: string }>> {
  if (typeof input?.username !== "string") return invalid("Elegí tu @usuario.")
  const result = await withSession("usuario", "No pudimos guardar tu @usuario. " + RETRY, (token) =>
    mutation<{ username: string }>("users:setUsername", { username: input.username }, token)
  )
  if (result.ok) refresh()
  return result
}

/** Si un @usuario está libre, para avisar mientras se escribe (`users.usernameAvailable`). */
export async function checkUsername(input: { username: string }): Promise<{ ok: boolean; error: string | null }> {
  if (typeof input?.username !== "string" || input.username.length > 40) return { ok: false, error: "Elegí otro @usuario." }
  try {
    return await query<{ ok: boolean; error: string | null }>("users:usernameAvailable", { username: input.username }, await getToken())
  } catch {
    // Sin conexión no se sabe: lo decide `setUsername` al guardar.
    return { ok: true, error: null }
  }
}

/** "Cargar más" del feed y de las grillas: la página siguiente a `cursor`. */
export async function loadPhotos(
  input: { source: "feed"; cursor: string } | { source: "user" | "event"; id: string; cursor: string }
): Promise<PageOf<PhotoView>> {
  const empty = { items: [], cursor: null }
  if (!input || !isCursor(input.cursor)) return empty
  const token = await getToken()
  if (input.source === "feed") return getFeed(input.cursor, token)
  if (!isId(input.id)) return empty
  if (input.source === "user") return getUserPhotos(input.id, input.cursor, token)
  if (input.source === "event") return getEventPhotos(input.id, input.cursor, token)
  return empty
}
