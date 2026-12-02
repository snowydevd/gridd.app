import { TabBar } from "@/components/app/tab-bar"
import { getUploadsEnabled, getViewer, isPublisher } from "@/lib/convex"
import { getToken } from "@/lib/session"

/**
 * Las pestañas de la app (Inicio, Feed, Mapa, Perfil) con la barra fija abajo y el "+" en el medio.
 * Las demás pantallas (la ficha, un post, el garage, publicar…) se abren encima, sin barra, como en la app.
 *
 * El token es el que haya, sin renovar: si venció, la página lo renueva y vuelve. `getViewer` está
 * cacheado por token, así no se pide dos veces con la página.
 */
export default async function TabsLayout({ children }: { children: React.ReactNode }) {
  const [viewer, uploadsEnabled] = await Promise.all([getToken().then(getViewer), getUploadsEnabled()])
  return (
    <div className="flex min-h-dvh flex-1 flex-col pb-[calc(4rem+env(safe-area-inset-bottom))]">
      {children}
      <TabBar
        create={{
          signedIn: !!viewer,
          hasUsername: !!viewer?.username,
          isPublisher: !!viewer && isPublisher(viewer),
          uploadsEnabled,
        }}
      />
    </div>
  )
}
