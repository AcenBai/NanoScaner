from __future__ import annotations

import re
from pathlib import Path

_SAFE_TOKEN = re.compile(r"^[A-Za-z0-9._-]+$")


def validate_token(value: str | None, *, field: str) -> str:
    if value is None:
        raise ValueError(f"{field} is required.")
    token = value.strip()
    if not token or not _SAFE_TOKEN.fullmatch(token) or set(token) <= {"."}:
        raise ValueError(f"invalid {field}.")
    return token


def resolve_child_dir(base: Path, name: str, *, field: str) -> Path:
    token = validate_token(name, field=field)
    base_resolved = base.resolve()
    child = (base_resolved / token).resolve()
    if child.parent != base_resolved:
        raise ValueError(f"invalid {field}.")
    if not child.exists() or not child.is_dir():
        raise ValueError(f"{field} directory not found.")
    return child


def resolve_child_file(base: Path, name: str, *, field: str) -> Path:
    token = validate_token(name, field=field)
    base_resolved = base.resolve()
    child = (base_resolved / token).resolve()
    if child.parent != base_resolved:
        raise ValueError(f"invalid {field}.")
    return child


def resolve_under(base: Path, *parts: str) -> Path:
    base_resolved = base.resolve()
    child = base_resolved.joinpath(*parts).resolve()
    if child != base_resolved and base_resolved not in child.parents:
        raise ValueError("path is outside the allowed directory.")
    return child
