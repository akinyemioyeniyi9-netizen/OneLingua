import type { NextConfig } from "next";
const config: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{source:"/:path*",headers:[
      {key:"X-Content-Type-Options",value:"nosniff"},
      {key:"X-Frame-Options",value:"DENY"},
      {key:"Referrer-Policy",value:"no-referrer"},
      {key:"Permissions-Policy",value:"camera=(), microphone=(), geolocation=()"},
      {key:"X-Robots-Tag",value:"noindex, nofollow"},
      {key:"Content-Security-Policy",value:"frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'"}
    ]},{source:"/engineering/draft/pack",headers:[{key:"Permissions-Policy",value:"camera=(), microphone=(self), geolocation=()"}]},{source:"/",headers:[{key:"Permissions-Policy",value:"camera=(), microphone=(self), geolocation=()"}]}];
  }
};
export default config;
