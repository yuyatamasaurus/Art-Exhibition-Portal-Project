import type { Profile } from "@/types/database"

interface Props {
  profile: Profile
  lastYearVisits: number
}

export default function UserProfileSection({ profile, lastYearVisits }: Props) {
  const displayName = profile.display_name ?? profile.username
  const initials = displayName[0]!.toUpperCase()

  return (
    <div className="mb-8">
      <div className="flex items-start gap-4">
        <div className="w-14 h-14 rounded-full shrink-0 overflow-hidden">
          {profile.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt={displayName}
              className="w-14 h-14 rounded-full object-cover"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-canvas flex items-center justify-center text-2xl font-bold text-warm-gray">
              {initials}
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="font-bold text-xl text-foreground">{displayName}</h1>
          <p className="text-sm text-warm-muted">@{profile.username}</p>
          {profile.bio && (
            <p className="text-sm text-warm-gray mt-1 whitespace-pre-wrap">{profile.bio}</p>
          )}
          <p className="text-xs text-muted mt-1.5">
            直近1年間の訪問 {lastYearVisits}回
          </p>
        </div>
      </div>
    </div>
  )
}
