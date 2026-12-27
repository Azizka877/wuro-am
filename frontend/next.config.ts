
/** @type {import('next').NextConfig} */

// V-07/SEC-05 (audit 2026-12) : le front ne renvoyait AUCUN en-tête de sécurité
// (ni CSP, ni X-Frame-Options, ni nosniff) — seule la HSTS de Vercel était
// présente. Bloc headers() ajouté : défense en profondeur contre le
// clickjacking et toute future injection de script.
// La CSP est calée sur les besoins réels de l'application :
//  - images : Cloudinary, picsum/unsplash (placeholders), tuiles OpenStreetMap (Leaflet)
//  - iframes : YouTube, Matterport, Kuula, OSM (visites virtuelles / cartes)
//  - API : valeur de NEXT_PUBLIC_API_URL au build
const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");

// V-07b (correctif CSP) : une source CSP ne doit JAMAIS contenir de chemin.
// `https://host/api` ne matche que ce chemin exact → le navigateur bloque
// tout appel vers /api/biens/, /api/auth/, etc. On ne garde que l'origine.
const API_ORIGIN = API_URL.startsWith("http")
  ? new URL(API_URL).origin
  : "";

const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  // N-B : `blob:` doit rester une source à part entière — ne pas la coller
  // à l'hôte suivant (blob:https://... est invalide et serait ignoré).
  "img-src 'self' data: blob: " +
    [
      "https://res.cloudinary.com",
      "https://picsum.photos",
      "https://fastly.picsum.photos",
      "https://images.unsplash.com",
      "https://plus.unsplash.com",
      "https://*.tile.openstreetmap.org",
      ...(API_ORIGIN ? [API_ORIGIN] : []),
    ].join(" "),
  "font-src 'self' data:",
  "connect-src 'self'" + (API_ORIGIN ? " " + API_ORIGIN : ""),
  "frame-src https://www.youtube.com https://www.youtube-nocookie.com https://my.matterport.com https://kuula.co https://www.openstreetmap.org",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: CSP },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Micro et géolocalisation réservés à l'origine (enregistrement vocal, carte)
  { key: "Permissions-Policy", value: "microphone=(self), geolocation=(self)" },
];

const nextConfig = {
   turbopack: {},
  images: {
    // Autoriser les IPs locaux (localhost, 127.0.0.1) en dev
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

  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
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
