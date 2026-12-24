/** @type {import('next').NextConfig} */
const nextConfig = {
  // Links from before title pages existed.
  async redirects() {
    return [{
      source: '/mv',
      has: [{ type: 'query', key: 't', value: '(?<id>tt\\d+)' }],
      destination: '/mv/:id',
      permanent: true,
    }]
  },
  images: {
    unoptimized: true,
  },
}

module.exports = nextConfig
