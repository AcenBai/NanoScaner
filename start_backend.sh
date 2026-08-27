#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

# Ensure imports work regardless of launch directory.
export PYTHONPATH="${ROOT}${PYTHONPATH:+:${PYTHONPATH}}"

ACE_UVICORN="/data3/baihexiang/.conda/envs/ace/bin/uvicorn"
if [[ -x "${ROOT}/.venv/bin/uvicorn" ]]; then
  exec "${ROOT}/.venv/bin/uvicorn" backend.app.main:app --host 0.0.0.0 --port 8000
fi
if [[ -x "${ACE_UVICORN}" ]]; then
  exec "${ACE_UVICORN}" backend.app.main:app --host 0.0.0.0 --port 8000
fi
exec python3 -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000
