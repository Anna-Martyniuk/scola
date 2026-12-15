import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    // Pages prefetched with <Link prefetch={true}> are reused for at most 30 s (Next 15 default: 5 min).
    // "dynamic: 0" keeps ordinary navigations always fresh. Server actions that call revalidatePath() clear this cache.
    staleTimes: { dynamic: 0, static: 30 },
  },
};

export default nextConfig;
