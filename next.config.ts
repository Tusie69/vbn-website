import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import { getAdminRoute } from './src/lib/admin-route'

const adminRoute = getAdminRoute()

const nextConfig: NextConfig = {
  outputFileTracingRoot: import.meta.dirname,
  env: { PAYLOAD_ADMIN_ROUTE: adminRoute },
  async rewrites() {
    return {
      beforeFiles: [
        { source: `${adminRoute}`, destination: '/admin' },
        { source: `${adminRoute}/:path*`, destination: '/admin/:path*' },
      ],
      afterFiles: [],
      fallback: [],
    }
  },
}

export default withPayload(nextConfig)
