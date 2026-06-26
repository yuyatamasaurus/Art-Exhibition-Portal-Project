"use client"

import { useState } from "react"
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
  userId: string | null
  initialVisit: Visit | null
  initialWishlist: Wishlist | null
  initialWishlistCount: number
  reviews: Review[]
  userProfile: UserProfile | null
  children?: React.ReactNode
}

export default function ExhibitionActionsClient({
  exhibitionId,
  userId,
  initialVisit,
  initialWishlist,
  initialWishlistCount,
  reviews: initialReviews,
  userProfile,
  children,
}: Props) {
  const [visit, setVisit] = useState<Visit | null>(initialVisit)
  const [reviews, setReviews] = useState<Review[]>(initialReviews)
  const [visitFormOpen, setVisitFormOpen] = useState(false)

  function handleRegister(newVisit: Visit, newReviews: Review[]) {
    setVisit(newVisit)
    setReviews(newReviews)
    setVisitFormOpen(false)
  }

  return (
    <>
      <div className="flex gap-3 mb-3">
        <VisitButton
          exhibitionId={exhibitionId}
          userId={userId}
          visit={visit}
          formOpen={visitFormOpen}
          onFormOpenChange={setVisitFormOpen}
          onVisitChange={setVisit}
          onReviewsChange={setReviews}
        />
        <WishlistButton
          exhibitionId={exhibitionId}
          initialWishlist={initialWishlist}
          initialWishlistCount={initialWishlistCount}
          userId={userId}
        />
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
        userProfile={userProfile}
        onReviewsChange={setReviews}
      />
    </>
  )
}
