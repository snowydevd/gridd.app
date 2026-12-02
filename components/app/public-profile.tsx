import Link from "next/link"
import { Add01Icon, Bookmark02Icon, Car01Icon, CheckmarkBadge01Icon, Edit02Icon, Motorbike01Icon, Settings02Icon } from "@hugeicons/core-free-icons"

import { EventRow } from "@/components/app/event-cards"
import { NewPostButton, PhotoGrid } from "@/components/app/photo-list"
import { FollowButton, ProfileMore } from "@/components/app/profile-actions"
import { BackButton } from "@/components/app/back-button"
import { buttonClass, Icon, iconButtonClass, text } from "@/components/app/ui"
import { StoreButtons } from "@/components/landing/store-buttons"
import { displayName, profileHandle, type PageOf, type PhotoView, type UserProfile } from "@/lib/convex"
import { cn } from "@/lib/utils"

/** El mismo texto que comparte la app (mobile/src/lib/profile-link.ts), sin el link (va aparte). */
function shareMessage(profile: UserProfile) {
  const who = displayName(profile)
  const upcoming = profile.events?.upcoming.length ?? 0
  if (!profile.events) return `Mirá las fotos de ${who} en Gridd.`
  return upcoming > 0
    ? `Mirá los encuentros de ${who} en Gridd: tiene ${upcoming === 1 ? "1 próximo" : `${upcoming} próximos`}.`
    : `Seguí a ${who} en Gridd para enterarte de sus próximos encuentros.`
}

/**
 * Perfil público de cualquier usuario (mobile/src/components/public-profile.tsx): foto, @usuario,
 * seguidores, seguidos, seguir, sus eventos si organiza, sus autos y sus fotos. Lo usan `/u/<handle>`
 * y la pestaña Perfil (`asTab`: sin "Volver", con Guardados y la tuerca de Ajustes arriba).
 */
export function PublicProfile({
  profile,
  photos,
  signedIn,
  uploadsEnabled,
  now,
  asTab,
}: {
  profile: UserProfile
  photos: PageOf<PhotoView>
  signedIn: boolean
  uploadsEnabled: boolean
  now: number
  asTab?: boolean
}) {
  const path = `/u/${profileHandle(profile)}`
  const who = displayName(profile)
  const hasUsername = !!profile.username
  const newPostHref = hasUsername ? "/foto/nueva" : `/usuario?next=${encodeURIComponent("/foto/nueva")}`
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
      <header className="sticky top-0 z-30 bg-background/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-xl items-center justify-between gap-3 px-4 pt-2 pb-3">
          {asTab ? <span /> : <BackButton fallback="/" />}
          <div className="flex gap-1">
            <ProfileMore id={profile._id} path={path} name={who} message={shareMessage(profile)} isMe={profile.isMe} signedIn={signedIn} />
            {asTab && (
              <>
                <Link href="/guardados" aria-label="Guardados" className={iconButtonClass()}>
                  <Icon icon={Bookmark02Icon} />
                </Link>
                <Link href="/ajustes" aria-label="Ajustes" className={iconButtonClass()}>
                  <Icon icon={Settings02Icon} />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 pb-[calc(env(safe-area-inset-bottom)+2rem)]">
        <div className="flex flex-col items-center gap-2">
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={profile.image ?? "/app/avatar.jpg"} alt="" className="size-24 rounded-full border-2 border-border object-cover" />
            {/* Como en Instagram: el "+" pegado a tu avatar crea un post. */}
            {profile.isMe && uploadsEnabled && (
              <Link
                href={newPostHref}
                aria-label="Nuevo post"
                className="absolute -right-0.5 -bottom-0.5 flex size-8 items-center justify-center rounded-full border-[3px] border-background bg-white text-black outline-none active:scale-95 focus-visible:ring-[3px] focus-visible:ring-ring/60"
              >
                <Icon icon={Add01Icon} strokeWidth={2.4} className="size-[18px]" />
              </Link>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <h1 className={text.title}>{profile.name ?? who}</h1>
            {profile.isOrganizer && <Icon icon={CheckmarkBadge01Icon} className="size-[18px] text-brand-text" />}
          </div>
          {profile.username ? (
            <p className={cn(text.label, "text-muted-foreground")}>@{profile.username}</p>
          ) : (
            // Cuentas de antes del feed: en su propio perfil se les ofrece elegirlo.
            profile.isMe && (
              <Link href={`/usuario?next=${encodeURIComponent(asTab ? "/perfil" : path)}`} className={buttonClass("secondary", "mt-1")}>
                <Icon icon={Edit02Icon} className="size-[18px]" />
                Elegí tu @usuario
              </Link>
            )
          )}
        </div>

        <dl className="flex">
          {stats.map((s, i) => (
            <div key={s.label} className={cn("flex flex-1 flex-col-reverse items-center gap-0.5", i > 0 && "border-l border-border")}>
              <dt className={cn(text.caption, "text-muted-foreground")}>{s.label}</dt>
              <dd className={text.title}>{s.value}</dd>
            </div>
          ))}
        </dl>

        {!profile.isMe && (
          <FollowButton
            id={profile._id}
            path={path}
            following={profile.isFollowing}
            signedIn={signedIn}
          />
        )}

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
          {photos.items.length > 0 ? (
            <div className="-mx-4">
              <PhotoGrid first={photos} from={{ source: "user", id: profile._id }} />
            </div>
          ) : profile.isMe ? (
            <div className="flex flex-col gap-4">
              <p className={cn(text.body, "text-center text-muted-foreground")}>
                Todavía no subiste fotos. Compartí las de los encuentros a los que fuiste.
              </p>
              {uploadsEnabled && <NewPostButton hasUsername={hasUsername} />}
            </div>
          ) : (
            <p className={cn(text.body, "text-center text-muted-foreground")}>Todavía no subió fotos.</p>
          )}
        </section>

        {!signedIn && (
          <section className="mt-2 flex flex-col items-center gap-3 rounded-[12px] border border-border bg-card p-5 text-center">
            <p className={text.heading}>Seguí a {who} y comentá sus fotos con la app</p>
            <StoreButtons androidOnly />
          </section>
        )}
      </main>
    </div>
  )
}
