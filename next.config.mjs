/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "notes.bodhsetu.in" }],
        destination: "https://bodhsetu.in/notes",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "book.bodhsetu.in" }],
        destination: "https://bodhsetu.in/books",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "pyq.bodhsetu.in" }],
        destination: "https://bodhsetu.in/pyq",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "rgpv-pyq.bodhsetu.in" }],
        destination: "https://bodhsetu.in/pyq",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "topics.bodhsetu.in" }],
        destination: "https://bodhsetu.in/topics",
        permanent: true,
      },
    ];
  },

  async rewrites() {
    return [
      {
        source: "/topics",
        destination: "https://bodhsetu-topics.vercel.app/topics",
      },
      {
        source: "/topics/:path*",
        destination: "https://bodhsetu-topics.vercel.app/topics/:path*",
      },
    ];
  },
};

export default nextConfig;