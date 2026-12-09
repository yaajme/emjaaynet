#!/usr/bin/env bash
# ==========================================================================
# lab-push.sh: push this machine's status to emjaay.net/api/status
#
# Runs from cron every 5 minutes. Outbound HTTPS only: nothing is exposed.
# Settings (including the secret token) live in /etc/lab-push.env, NOT here,
# because this file is in the website repo and is publicly visible.
#
# /etc/lab-push.env  (chmod 600, owned by the user cron runs as)
#   LAB_URL=https://emjaay.net/api/status
#   LAB_TOKEN=<the same long random string set as LAB_TOKEN in Cloudflare>
#   LAB_MACHINE=saturnv
# ==========================================================================
set -euo pipefail

ENV_FILE="${LAB_ENV_FILE:-/etc/lab-push.env}"
# shellcheck source=/dev/null
. "$ENV_FILE"

: "${LAB_URL:?LAB_URL not set in $ENV_FILE}"
: "${LAB_TOKEN:?LAB_TOKEN not set in $ENV_FILE}"
: "${LAB_MACHINE:?LAB_MACHINE not set in $ENV_FILE}"

fields="\"machine\":\"$LAB_MACHINE\""

# uptime in whole seconds
uptime_s=$(cut -d. -f1 /proc/uptime)
fields="$fields,\"uptime\":$uptime_s"

# token goes in via stdin so it never shows up in the process list
printf 'Authorization: Bearer %s\n' "$LAB_TOKEN" |
    curl -fsS --max-time 15 \
        -H @- \
        -H 'Content-Type: application/json' \
        --data "{$fields}" \
        "$LAB_URL" >/dev/null
