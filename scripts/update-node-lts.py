"""Sync the project's pinned Node.js version with the latest official LTS."""

import json
import re
import sys
from pathlib import Path


def version_number(version):
    if not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", version):
        raise ValueError(f"Invalid Node.js version: {version}")
    return tuple(map(int, version.split(".")))


pin = Path(".node-version")
current = pin.read_text().strip()
releases = json.loads(Path(sys.argv[1]).read_text())
latest = max(
    (release["version"].removeprefix("v") for release in releases if release["lts"]),
    key=version_number,
)
print(f"current={current}")
print(f"latest={latest}")
if version_number(latest) <= version_number(current):
    sys.exit(0)

for filename, template in [
    (".mise.toml", 'node = "{}"'),
    ("docker-compose.yml", "image: node:{}"),
]:
    path = Path(filename)
    text = path.read_text()
    if text.count(template.format(current)) != 1:
        raise ValueError(f"{filename} does not match .node-version ({current})")
    path.write_text(text.replace(template.format(current), template.format(latest)))

pin.write_text(latest + "\n")
