/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: true,
    async rewrites() {
        // organization.js (reused unmodified from the vanilla demo) references
        // the logo as "assets/images/favicon.png" — a relative path that
        // resolved next to ektazept-erp.html. Under /admin/* it would 404,
        // so map it to the public asset instead of editing the module.
        return [
            {
                source: '/admin/assets/images/:path*',
                destination: '/images/:path*',
            },
        ];
    },
};

export default nextConfig;
