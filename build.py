#!/usr/bin/env python3
"""把 notes/*.md 编译成 assets/notes.js。

为什么不直接 fetch JSON：纯静态站点要能双击 index.html 在本地打开，
file:// 协议下 fetch 会被浏览器的同源策略拦掉。编译成 JS 赋值语句即可绕开。
改完笔记后运行：python build.py
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / "notes"
OUT = ROOT / "assets" / "notes.js"

FIELD_ORDER = ["id", "title", "subtitle", "date", "tags", "summary", "content"]


def parse(path: pathlib.Path) -> dict:
    text = path.read_text(encoding="utf-8").lstrip("\ufeff")
    meta, body = {}, text
    if text.startswith("---"):
        parts = text.split("---", 2)
        if len(parts) == 3:
            for line in parts[1].strip().splitlines():
                if ":" in line:
                    key, val = line.split(":", 1)
                    meta[key.strip()] = val.strip()
            body = parts[2]

    tags = [t.strip() for t in meta.get("tags", "").split(",") if t.strip()]
    item = {
        "id": path.stem,
        "title": meta.get("title", path.stem),
        "subtitle": meta.get("subtitle", ""),
        "date": meta.get("date", ""),
        "tags": tags,
        "summary": meta.get("summary", ""),
        "content": body.strip() + "\n",
    }
    return {k: item[k] for k in FIELD_ORDER}


def main() -> None:
    items = [parse(p) for p in sorted(SRC.glob("*.md"))]
    items.sort(key=lambda x: x["date"], reverse=True)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    payload = json.dumps(items, ensure_ascii=False, indent=2)
    OUT.write_text("window.NOTES = " + payload + ";\n", encoding="utf-8")
    total = sum(len(re.sub(r"\s", "", i["content"])) for i in items)
    print(f"built {len(items)} notes -> {OUT.relative_to(ROOT)}  ({total} chars)")


if __name__ == "__main__":
    main()
