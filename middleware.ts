import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

// This middleware will only add debug headers but won't redirect
export async function middleware(request: NextRequest) {
  // Create a new response that just passes through
  const response = NextResponse.next()

  // Add debug headers
  response.headers.set("x-middleware-cache", "no-cache")

  // Return the response without any redirects
  return response
}

// Update the matcher configuration to exclude the result page from middleware checks
export const config = {
  matcher: [
    // Apply middleware to all routes except:
    "/((?!_next/static|_next/image|favicon.ico|api/|test/|result/).*)",
  ],
}
