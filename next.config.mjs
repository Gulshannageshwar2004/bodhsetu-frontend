/** @type {import('next').NextConfig} */
const nextConfig = {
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