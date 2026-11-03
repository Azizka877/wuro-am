
/** @type {import('next').NextConfig} */
const nextConfig = {
   turbopack: {},
  images: {
    // Autoriser les IPs locales (localhost, 127.0.0.1) en dev
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    
    // Solution 1 : Autoriser les IPs locales (recommandé pour le dev)
    dangerouslyAllowLocalIP: true,
    
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '8000',
        pathname: '/media/**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'fastly.picsum.photos',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'plus.unsplash.com',
        pathname: '/**',
      },
      // Pour l'IP directe aussi
      {
        protocol: 'http',
        hostname: '127.0.0.1',
        port: '8000',
        pathname: '/media/**',
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/dk94wkr42/**",
      },
    ],
  },


  async redirects() {
    return [
      {
        source: "/publier",
        destination: "/agents/publier",
        permanent: false, // 307 : les vieux liens marchent sans casser le SEO
      },
    ];
  },
};

module.exports = nextConfig;