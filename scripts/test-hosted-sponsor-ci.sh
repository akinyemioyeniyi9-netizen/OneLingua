#!/usr/bin/env bash
# Disposable GitHub runner infrastructure only. The Neon project is never contacted.
set -euo pipefail
test "${CI:-}" = true
name=ol-sponsor-ci
host=ep-ci-sponsor.invalid.neon.tech
certdir="$(mktemp -d)"
cleanup(){ docker rm -f "$name" >/dev/null 2>&1 || true; sudo rm -rf "$certdir"; }
trap cleanup EXIT
adminpw="$(openssl rand -hex 32)"
rolepw="$(openssl rand -hex 32)"
printf '::add-mask::%s\n::add-mask::%s\n' "$adminpw" "$rolepw"
openssl req -x509 -newkey rsa:2048 -nodes -sha256 -days 1 -subj "/CN=$host" -addext "subjectAltName=DNS:$host" -addext "extendedKeyUsage=serverAuth" -keyout "$certdir/server.key" -out "$certdir/server.crt" >/dev/null 2>&1
uid="$(docker run --rm --entrypoint id postgres:17 -u postgres)"
gid="$(docker run --rm --entrypoint id postgres:17 -g postgres)"
chmod 755 "$certdir"
chmod 644 "$certdir/server.crt"
sudo chown "$uid:$gid" "$certdir/server.key"
sudo chmod 600 "$certdir/server.key"
export POSTGRES_PASSWORD="$adminpw"
docker run -d --name "$name" -e POSTGRES_PASSWORD -e POSTGRES_DB=onelingua -v "$certdir:/cert:ro" postgres:17 -c ssl=on -c ssl_cert_file=/cert/server.crt -c ssl_key_file=/cert/server.key >/dev/null
unset POSTGRES_PASSWORD
for _ in $(seq 1 60); do if docker exec "$name" pg_isready -h 127.0.0.1 -U postgres -d onelingua >/dev/null 2>&1; then break; fi; sleep 1; done
docker exec "$name" pg_isready -h 127.0.0.1 -U postgres -d onelingua
docker exec -i "$name" psql -v ON_ERROR_STOP=1 -U postgres -d onelingua -v rolepw="$rolepw" <<'SQL'
CREATE ROLE onelingua_app LOGIN PASSWORD :'rolepw' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
SQL
docker exec -i "$name" psql -v ON_ERROR_STOP=1 -U postgres -d onelingua < infra/hosted-migrations/001_sponsor_schema.sql
ip="$(docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' "$name")"
test -n "$ip"
printf '%s %s\n' "$ip" "$host" | sudo tee -a /etc/hosts >/dev/null
export NODE_EXTRA_CA_CERTS="$certdir/server.crt"
export ONELINGUA_SPONSOR_DATABASE_URL="postgresql://onelingua_app:$rolepw@$host/onelingua?sslmode=require"
export ONELINGUA_DRAFT_PDF_DIR="$RUNNER_TEMP/ol-draft-pdfs"
node scripts/test-hosted-sponsor.mjs
