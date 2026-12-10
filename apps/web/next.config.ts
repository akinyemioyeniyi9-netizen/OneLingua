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
    ]},{source:"/engineering/draft/pack",headers:[{key:"Permissions-Policy",value:"camera=(), microphone=(self), geolocation=()"}]},{source:"/",headers:[{key:"Permissions-Policy",value:"camera=(), microphone=(self), geolocation=()"}]},
    // B4: the learner shell is client-routed, so any learner entry route must permit same-origin microphone
    // use for the consent-gated Speak tools. Third-party frames remain blocked.
    ...["/engineering/b4-speech","/workspace","/learn","/study","/speak","/assess","/resources","/journey","/settings","/onboarding","/discover"].map(source=>({source,headers:[{key:"Permissions-Policy",value:"camera=(), microphone=(self), geolocation=()"}]}))];
  }
};
export default config;
