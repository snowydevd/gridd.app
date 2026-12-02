import type { Metadata } from "next"

import { NewPostButton, PhotoFeed } from "@/components/app/photo-list"
import { text } from "@/components/app/ui"
import { getFeed, getUploadsEnabled, getViewer } from "@/lib/convex"
import { pageToken } from "@/lib/session"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Feed",
  description: "Las fotos de los encuentros fierreros de Uruguay, subidas por la comunidad de Gridd.",
  alternates: { canonical: "/feed" },
}

/** La pestaña Feed (mobile/src/app/(tabs)/feed.tsx): las fotos de la comunidad, de la más nueva a la más vieja. */
export default async function FeedPage() {
  const token = await pageToken("/feed")
  const [first, viewer, uploadsEnabled] = await Promise.all([getFeed(null, token), getViewer(token), getUploadsEnabled()])

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col pb-8">
      <header className="px-4 pt-[calc(env(safe-area-inset-top)+1rem)] pb-4">
        <h1 className={text.title}>Feed</h1>
      </header>
      <PhotoFeed
        first={first}
        signedIn={!!viewer}
        empty={
          <div className="flex flex-col items-center gap-4 px-6 pt-16 text-center">
            <p className={cn(text.body, "text-muted-foreground")}>Todavía no hay fotos. Subí la tuya desde un evento.</p>
            {viewer && uploadsEnabled && <NewPostButton hasUsername={!!viewer.username} label="Subir post" />}
          </div>
        }
      />
    </main>
  )
}
