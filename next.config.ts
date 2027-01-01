// next.config.ts
import type { NextConfig } from 'next';

// API 目标地址：
// - 同源转发可设置服务端 FATE_API_ORIGIN，浏览器直连使用 NEXT_PUBLIC_API_BASE
// - 开发环境（前后端同机）: http://localhost:8000
// - 开发环境（前后端分离）: http://<后端服务器IP>:8000
// - 生产环境: https://api.fateinsight.site
// 注意：localhost 指的是运行前端的服务器，不是用户的浏览器
const API_DESTINATION = process.env.FATE_API_ORIGIN || process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:8000';

const localPreview = process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_LOCAL_PREVIEW === '1';

const nextConfig: NextConfig = {
  ...(localPreview ? { env: { NEXT_PUBLIC_API_BASE: '/api' } } : {}),
  output: 'standalone',  // Docker 部署需要
  // 允许通过环境变量切换构建目录（默认 .next）
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  // 本地联调时避免开发工具按钮遮住移动端首页入口。
  ...(process.env.FATE_API_ORIGIN ? { devIndicators: false as const } : {}),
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
