import type { NextConfig } from "next";
const config: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{source:"/:path*",headers:[
      {key:"X-Content-Type-Options",value:"nosniff"},
      {key:"X-Frame-Options",value:"DENY"},
      {key:"Referrer-Policy",value:"no-referrer"},
      // B4-DEF-004: the whole website is one client-routed application. A learner who enters at /signin,
      // /register, /admin or /about and then opens Speak keeps the entry document's policy, so a policy of
      // microphone=() there blocked recording with NotAllowedError even after the learner granted permission.
      // Same-origin microphone is therefore allowed on every page; third-party frames, camera and location stay denied.
      {key:"Permissions-Policy",value:"camera=(), microphone=(self), geolocation=()"},
      {key:"X-Robots-Tag",value:"noindex, nofollow"},
      {key:"Content-Security-Policy",value:"frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'"}
    ]}];
  }
};
export default config;
