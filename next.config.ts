import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Server build Hostinger memblokir koneksi loopback yang dipakai proses anak Turbopack.
    turbopackPluginRuntimeStrategy: "workerThreads",
    // Server itu melaporkan 64 inti, tetapi akun dibatasi jumlah prosesnya.
    cpus: 2,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
