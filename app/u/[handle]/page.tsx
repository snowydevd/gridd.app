import type { Metadata } from "next"
import Link from "next/link"
import { Car01Icon, CheckmarkBadge01Icon, Motorbike01Icon } from "@hugeicons/core-free-icons"

import { EventRow } from "@/components/app/event-cards"
import { FollowButton, ProfileMore } from "@/components/app/profile-actions"
import { Icon, ScreenHeader, text } from "@/components/app/ui"
import { StoreButtons } from "@/components/landing/store-buttons"
import { type UserProfile, getProfileByHandle, getUserPhotos, getViewer, profileHandle } from "@/lib/convex"
import { requestTime } from "@/lib/event-time"
import { pageToken } from "@/lib/session"
import { cn } from "@/lib/utils"

/** "@ana.gti", o el nombre si todavía no eligió @usuario. */
const displayName = (profile: UserProfile) => (profile.username ? `@${profile.username}` : (profile.name ?? "Usuario"))

/** El mismo texto que comparte la app (mobile/src/lib/profile-link.ts), sin el link (va aparte). */
function shareMessage(profile: UserProfile) {
  const who = displayName(profile)
  const upcoming = profile.events?.upcoming.length ?? 0
  if (!profile.events) return `Mirá las fotos de ${who} en Gridd.`
  return upcoming > 0
    ? `Mirá los encuentros de ${who} en Gridd: tiene ${upcoming === 1 ? "1 próximo" : `${upcoming} próximos`}.`
    : `Seguí a ${who} en Gridd para enterarte de sus próximos encuentros.`
}

export async function generateMetadata({ params }: PageProps<"/u/[handle]">): Promise<Metadata> {
  const { handle } = await params
  const profile = await getProfileByHandle(decodeURIComponent(handle))
  if (!profile) return { title: "Perfil no encontrado", robots: { index: false } }
  const who = displayName(profile)
  return {
    title: profile.name && profile.username ? `${profile.name} (@${profile.username})` : who,
    description: profile.events ? `Los encuentros y las fotos de ${who} en Gridd.` : `Las fotos y los autos de ${who} en Gridd.`,
    alternates: { canonical: `/u/${profileHandle(profile)}` },
    openGraph: profile.image ? { images: [profile.image] } : undefined,
  }
}

/**
 * Perfil público de cualquier usuario (mobile/src/components/public-profile.tsx): foto, @usuario,
 * seguidores, seguidos, seguir, sus eventos si organiza, sus autos y sus fotos.
 * El link es gridd.app/u/<@usuario>, o el id para quien no tiene @usuario; con la app instalada, lo abre ella.
 */
export default async function UserProfilePage({ params }: PageProps<"/u/[handle]">) {
  const { handle } = await params
  const path = `/u/${handle}`
  const token = await pageToken(path)
  const [profile, viewer] = await Promise.all([getProfileByHandle(decodeURIComponent(handle), token), getViewer(token)])

  if (!profile) {
    return (
      <div className="flex min-h-dvh flex-col">
        <ScreenHeader fallback="/" />
        <main className="flex flex-1 items-center justify-center px-6 text-center">
          <p className={cn(text.body, "text-muted-foreground")}>Este perfil no existe.</p>
        </main>
      </div>
    )
  }

  const photos = await getUserPhotos(profile._id, token)
  const canonicalPath = `/u/${profileHandle(profile)}`
  const who = displayName(profile)
  const now = requestTime()
  const eventCount = profile.events ? profile.events.upcoming.length + profile.events.past.length : 0
  const stats = [
    { value: profile.followerCount, label: profile.followerCount === 1 ? "Seguidor" : "Seguidores" },
    { value: profile.followingCount, label: "Seguidos" },
    ...(profile.events ? [{ value: eventCount, label: eventCount === 1 ? "Evento" : "Eventos" }] : []),
  ]
  const eventSections = profile.events
    ? [
        { label: "Próximos", events: profile.events.upcoming, dimmed: false },
        { label: "Anteriores", events: profile.events.past, dimmed: true },
      ].filter((section) => section.events.length > 0)
    : []

  return (
    <div className="flex min-h-dvh flex-col">
      <ScreenHeader
        fallback="/"
        action={
          <ProfileMore
            id={profile._id}
            path={canonicalPath}
            name={who}
            message={shareMessage(profile)}
            isMe={profile.isMe}
            signedIn={!!viewer}
          />
        }
      />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 pb-[calc(env(safe-area-inset-bottom)+2rem)]">
        <div className="flex flex-col items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={profile.image ?? "/app/avatar.jpg"} alt="" className="size-24 rounded-full border-2 border-border object-cover" />
          <div className="flex items-center gap-1.5">
            <h1 className={text.title}>{profile.name ?? who}</h1>
            {profile.isOrganizer && <Icon icon={CheckmarkBadge01Icon} className="size-[18px] text-brand-text" />}
          </div>
          {profile.username && <p className={cn(text.label, "text-muted-foreground")}>@{profile.username}</p>}
        </div>

        <dl className="flex">
          {stats.map((s, i) => (
            <div key={s.label} className={cn("flex flex-1 flex-col-reverse items-center gap-0.5", i > 0 && "border-l border-border")}>
              <dt className={cn(text.caption, "text-muted-foreground")}>{s.label}</dt>
              <dd className={text.title}>{s.value}</dd>
            </div>
          ))}
        </dl>

        {!profile.isMe && <FollowButton id={profile._id} path={canonicalPath} following={profile.isFollowing} signedIn={!!viewer} />}

        {profile.events && eventCount === 0 && (
          <p className={cn(text.body, "text-center text-muted-foreground")}>Todavía no publicó eventos.</p>
        )}
        {eventSections.map((section) => (
          <section key={section.label} className="flex flex-col gap-1">
            <h2 className={cn(text.overline, "text-muted-foreground")}>{section.label}</h2>
            {section.events.map((e) => (
              <EventRow key={e._id} event={e} now={now} dimmed={section.dimmed} />
            ))}
          </section>
        ))}

        {profile.cars.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className={cn(text.overline, "text-muted-foreground")}>Autos</h2>
            {profile.cars.map((car) => (
              <p key={car._id} className={cn(text.body, "flex items-center gap-2")}>
                <Icon icon={car.type === "motorcycle" ? Motorbike01Icon : Car01Icon} className="size-5 text-muted-foreground" />
                <span>
                  {[car.make, car.model, car.version, car.year].filter(Boolean).join(" ")}
                  {car.isModified ? " · modificado" : ""}
                </span>
              </p>
            ))}
          </section>
        )}

        <section className="flex flex-col gap-3">
          <h2 className={cn(text.overline, "text-muted-foreground")}>Fotos</h2>
          {photos.length > 0 ? (
            <div className="-mx-4 grid grid-cols-3 gap-0.5">
              {photos.map((photo) => (
                <Link
                  key={photo._id}
                  href={`/e/${photo.event.slug}`}
                  title={photo.caption ?? photo.event.title}
                  className="relative aspect-square overflow-hidden bg-card">
                  {photo.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photo.imageUrl} alt={photo.caption ?? `Foto en ${photo.event.title}`} loading="lazy" className="size-full object-cover" />
                  )}
                </Link>
              ))}
            </div>
          ) : (
            <p className={cn(text.body, "text-center text-muted-foreground")}>
              {profile.isMe ? "Todavía no subiste fotos. Subilas desde la app." : "Todavía no subió fotos."}
            </p>
          )}
        </section>

        <section className="mt-2 flex flex-col items-center gap-3 rounded-[12px] border border-border bg-card p-5 text-center">
          <p className={text.heading}>Mirá todas las fotos, comentá y seguí a {who} desde la app</p>
          <StoreButtons androidOnly />
        </section>
      </main>
    </div>
  )
}
