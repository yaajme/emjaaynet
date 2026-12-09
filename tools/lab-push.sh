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
#   LAB_MACHINE=saturnv                  # saturnv or zimacube
#
#   # optional: Turtle WoW server (leave out on machines that don't run it)
#   WOW_PROCESS=<world server process name, as shown by: pgrep -l ...>
#   BOT_COUNT_CMD=<command that prints just the number of online bots>
#
#   # optional: current gbc2ws build, shown on the panel
#   GBC2WS_BUILD=v6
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

# Turtle WoW: is the world server process running, and how many bots?
if [ -n "${WOW_PROCESS:-}" ]; then
    if pgrep -x "$WOW_PROCESS" >/dev/null; then
        fields="$fields,\"wow_online\":true"
        if [ -n "${BOT_COUNT_CMD:-}" ]; then
            bots=$(timeout 10 bash -c "$BOT_COUNT_CMD" 2>/dev/null | tr -dc '0-9' || true)
            [ -n "$bots" ] && fields="$fields,\"wow_bots\":$((10#$bots))"
        fi
    else
        fields="$fields,\"wow_online\":false"
    fi
fi

# gbc2ws build label (letters, digits, dot, dash, underscore only)
if [ -n "${GBC2WS_BUILD:-}" ]; then
    build=$(printf '%s' "$GBC2WS_BUILD" | tr -dc 'A-Za-z0-9._-' | cut -c1-16)
    [ -n "$build" ] && fields="$fields,\"gbc2ws\":\"$build\""
fi

# token goes in via stdin so it never shows up in the process list
printf 'Authorization: Bearer %s\n' "$LAB_TOKEN" |
    curl -fsS --max-time 15 \
        -H @- \
        -H 'Content-Type: application/json' \
        --data "{$fields}" \
        "$LAB_URL" >/dev/null
