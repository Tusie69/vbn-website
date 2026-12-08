import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'

const adminRoute = process.env.PAYLOAD_ADMIN_ROUTE ?? '/quan-tri-vbn'

const nextConfig: NextConfig = {
  outputFileTracingRoot: import.meta.dirname,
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
