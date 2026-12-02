import { permanentRedirect } from "next/navigation"

/**
 * El perfil de organizador ahora es el perfil público de todos (`/u/<id>`, que acepta el id o el
 * @usuario): los links viejos van ahí.
 */
export default async function OrganizadorPage({ params }: PageProps<"/organizador/[id]">) {
  const { id } = await params
  permanentRedirect(`/u/${encodeURIComponent(id)}`)
}
