/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
}

export default nextConfig

console.log("✅ SUPABASE URL:", process.env.NEXT_PUBLIC_SUPABASE_URL)
import 'dotenv/config'