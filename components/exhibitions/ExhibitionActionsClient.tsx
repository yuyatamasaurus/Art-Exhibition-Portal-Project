"use client"

import { useState, useRef } from "react"
import type { Visit, Wishlist, Review } from "@/types/database"
import VisitButton from "@/components/exhibitions/VisitButton"
import VisitRegistrationForm from "@/components/exhibitions/VisitRegistrationForm"
import WishlistButton from "@/components/exhibitions/WishlistButton"
import ReviewSection from "@/components/reviews/ReviewSection"

interface UserProfile {
  id: string
  username: string
  display_name: string | null
}

interface Props {
  exhibitionId: string
  startDate: string
  userId: string | null
  initialVisit: Visit | null
  initialWishlist: Wishlist | null
  initialWishlistCount: number
  initialVisitCount: number
  reviews: Review[]
  userProfile: UserProfile | null
  titleSlot?: React.ReactNode
  children?: React.ReactNode
}

export default function ExhibitionActionsClient({
  exhibitionId,
  startDate,
  userId,
  initialVisit,
  initialWishlist,
  initialWishlistCount,
  initialVisitCount,
  reviews: initialReviews,
  titleSlot,
  children,
}: Props) {
  const isUpcoming = new Date().toISOString().split("T")[0] < startDate
  const [visit, setVisit] = useState<Visit | null>(initialVisit)
  const [visitCount, setVisitCount] = useState(initialVisitCount)
  const [reviews, setReviews] = useState<Review[]>(initialReviews)
  const [visitFormOpen, setVisitFormOpen] = useState(false)
  const visitButtonRef = useRef<HTMLDivElement>(null)

  function handleRegister(newVisit: Visit, newReviews: Review[]) {
    const wasVisit = !!visit
    setVisit(newVisit)
    setReviews(newReviews)
    setVisitFormOpen(false)
    if (!wasVisit) setVisitCount((c) => c + 1)
  }

  function scrollToVisitButton() {
    visitButtonRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
    if (!visitFormOpen) setVisitFormOpen(true)
  }

  return (
    <>
      <div ref={visitButtonRef} className="border-2 border-gold rounded-xl p-4 mb-6 bg-[#FBFBF0]">
        <div className={titleSlot
          ? "flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4"
          : "flex gap-3"
        }>
        {titleSlot && (
          <div className="flex-1 min-w-0">{titleSlot}</div>
        )}
        <div className="flex gap-3 shrink-0">
          <VisitButton
            exhibitionId={exhibitionId}
            userId={userId}
            visit={visit}
            visitCount={visitCount}
            formOpen={visitFormOpen}
            isUpcoming={isUpcoming}
            onFormOpenChange={setVisitFormOpen}
            onVisitChange={(v) => { setVisit(v); if (!v) setVisitCount((c) => Math.max(0, c - 1)) }}
            onReviewsChange={setReviews}
          />
          <WishlistButton
            exhibitionId={exhibitionId}
            initialWishlist={initialWishlist}
            initialWishlistCount={initialWishlistCount}
            userId={userId}
          />
        </div>
        </div>
      </div>

      {!visit && visitFormOpen && userId && (
        <VisitRegistrationForm
          exhibitionId={exhibitionId}
          userId={userId}
          onRegister={handleRegister}
        />
      )}

      {children}

      <ReviewSection
        exhibitionId={exhibitionId}
        reviews={reviews}
        userId={userId}
        existingVisit={visit}
        onScrollToVisitButton={scrollToVisitButton}
      />
    </>
  )
}
