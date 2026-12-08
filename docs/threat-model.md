# B1 threat model

Scope: synthetic local fixture only. No real data, public deployment or production identities. Default closed; explicit local fixture flag and random signing secret, loopback bind and origin/host checks, signed expiring HttpOnly SameSite cookie, server scoring, strict input schema, parameterised SQL, non-superuser role and RLS, no public cache for API responses, camera/mic/geolocation denied. Disposable database password is a test-only value and must never be used elsewhere.

Threats and tests: cookie tampering/expiry; forged cross-origin mutation; client ownership/score injection; cross-account row read/write; replay/duplicate/conflicting request ID; missing database; unsupported locale; local storage unavailability; production misconfiguration. Local identity picker is not real authentication: anyone with local access can select a fixture identity. No sensitive data must be entered. Host headers alone do not protect a deployed app. Production fixture mode must remain disabled.

Outstanding: complete CSP, HTTPS-only production session cookies, real authentication/rate limits, CSRF/security review for production, data deletion/backup/restore, dependency audit, independent security review, real-browser device matrix. No production readiness claim.
