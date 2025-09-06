"use client"

import { useEffect, useState } from "react"
import { getCurrentUser } from "@/app/auth/actions"
import LogoutButton from "@/components/auth/logout-button"

export default function UserProfile() {
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchUser() {
      try {
        const userData = await getCurrentUser()
        setUser(userData)
      } catch (error) {
        console.error("Error fetching user:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchUser()
  }, [])

  if (loading) {
    return <div className="animate-pulse h-10 w-32 bg-gray-200 rounded"></div>
  }

  if (!user) {
    return null
  }

  return (
    <div className="flex items-center gap-4">
      <div>
        <p className="font-medium">{user.email || "Пользователь"}</p>
        <p className="text-xs text-gray-500">ID: {user.id.substring(0, 8)}...</p>
      </div>
      <LogoutButton />
    </div>
  )
}
