#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Avoid ENOSPC when the machine has no free inotify watchers left.
export CHOKIDAR_USEPOLLING="${CHOKIDAR_USEPOLLING:-1}"
export CHOKIDAR_INTERVAL="${CHOKIDAR_INTERVAL:-1000}"

exec npm --prefix "${ROOT}/frontend" run dev -- --host 0.0.0.0 --strictPort --port 5173
