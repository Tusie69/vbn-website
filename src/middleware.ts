import { NextResponse, type NextRequest } from 'next/server'

const nextAdminFolder = '/admin'

export function middleware(request: NextRequest) {
  const adminRoute = process.env.PAYLOAD_ADMIN_ROUTE ?? '/quan-tri-vbn'
  if (adminRoute !== nextAdminFolder) {
    return NextResponse.rewrite(new URL('/khong-ton-tai', request.url))
  }
  return NextResponse.next()
}

export const config = {
  matcher: ['/admin', '/admin/:path*'],
}
