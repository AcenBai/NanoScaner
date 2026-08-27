#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec npm --prefix "${ROOT}/frontend" run dev -- --host 0.0.0.0 --strictPort --port 5173
