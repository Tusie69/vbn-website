import { NextResponse, type NextRequest } from 'next/server'
import { getAdminRoute } from './lib/admin-route'

const nextAdminFolder = '/admin'

export function middleware(request: NextRequest) {
  if (getAdminRoute() !== nextAdminFolder) {
    return NextResponse.rewrite(new URL('/khong-ton-tai', request.url))
  }
  return NextResponse.next()
}

export const config = {
  matcher: ['/admin', '/admin/:path*'],
}
