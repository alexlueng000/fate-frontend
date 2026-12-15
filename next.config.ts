// next.config.ts
import type { NextConfig } from 'next';

// Browser requests use /api. Set the internal FastAPI origin without /api at build time.
const API_DESTINATION = process.env.INTERNAL_API_ORIGIN || 'http://localhost:8000';

const localPreview = process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_LOCAL_PREVIEW === '1';

const nextConfig: NextConfig = {
  ...(localPreview ? { env: { NEXT_PUBLIC_API_BASE: '/api' } } : {}),
  output: 'standalone',  // Docker 部署需要
  // 允许通过环境变量切换构建目录（默认 .next）
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  reactStrictMode: true,
  eslint: {
    // 在构建和启动时忽略 ESLint 报错
    ignoreDuringBuilds: true,
  },
  webpack: (config) => {
    // Add path aliases
    if (!config.resolve) {
      config.resolve = {};
    }
    if (!config.resolve.alias) {
      config.resolve.alias = {};
    }

    config.resolve.alias = {
      ...config.resolve.alias,
      '@': __dirname + '/app',
    };
    return config;
  },
  async rewrites() {
    if (localPreview) return {
      beforeFiles: [{ source: '/api/:path*', destination: '/local-preview-api/:path*' }],
      afterFiles: [],
      fallback: [],
    };
    return [
      {
        source: '/api/:path*',
        destination: `${API_DESTINATION}/api/:path*`, // 转发到 FastAPI
      },
    ];
  },
};

export default nextConfig;
