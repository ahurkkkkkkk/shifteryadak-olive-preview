#!/usr/bin/env python3
# Author: @mabae / ahura
"""Sanitize the exported public WordPress article set for static Next.js rendering."""

from __future__ import annotations

import html
import json
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "src" / "lib" / "wp-posts.json"
OUTPUT = ROOT / "src" / "lib" / "wp-posts.sanitized.json"
SLUGS_OUTPUT = ROOT / "src" / "lib" / "wp-post-slugs.json"
SITE_HOSTS = {"shifteryadak.ir", "www.shifteryadak.ir"}
UPLOAD_PREFIX = "/wp-content/uploads/"

ALLOWED_TAGS = {
    "a", "b", "blockquote", "br", "caption", "code", "del", "div", "em",
    "figcaption", "figure", "h2", "h3", "h4", "h5", "hr", "i", "img",
    "li", "ol", "p", "s", "strong", "sub", "sup", "table", "tbody", "td",
    "th", "thead", "tr", "u", "ul",
}
DROP_CONTENT_TAGS = {"embed", "form", "iframe", "math", "object", "script", "style", "svg"}
VOID_TAGS = {"br", "hr", "img"}


def safe_internal_or_external_link(value: str) -> str | None:
    value = html.unescape(value).strip()
    if not value or value.startswith("//"):
        return None
    if value.startswith("#"):
        return value

    parsed = urlsplit(value)
    if not parsed.scheme and not parsed.netloc:
        return value if value.startswith("/") else f"/{value}"
    if parsed.scheme.lower() in {"mailto", "tel"}:
        return value
    if parsed.scheme.lower() not in {"http", "https"}:
        return None
    if (parsed.hostname or "").lower() in SITE_HOSTS:
        return urlunsplit(("", "", parsed.path or "/", parsed.query, parsed.fragment))
    return value


def safe_upload_image(value: str) -> str | None:
    value = html.unescape(value).strip()
    if not value or value.startswith("//"):
        return None
    parsed = urlsplit(value)
    if parsed.scheme:
        if parsed.scheme.lower() not in {"http", "https"}:
            return None
        if (parsed.hostname or "").lower() not in SITE_HOSTS:
            return None
        path = parsed.path
    else:
        path = parsed.path
    if not path.startswith(UPLOAD_PREFIX) or "\\" in path:
        return None
    return urlunsplit(("", "", path, parsed.query, parsed.fragment))


def bounded_integer(value: str | None, maximum: int = 10000) -> str | None:
    if value is None or not value.isdigit():
        return None
    parsed = int(value)
    if parsed < 1 or parsed > maximum:
        return None
    return str(parsed)


class SafePostHtml(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.output: list[str] = []
        self.text: list[str] = []
        self.stack: list[str] = []
        self.drop_stack: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        tag = tag.lower()
        if self.drop_stack:
            if tag in DROP_CONTENT_TAGS and tag not in VOID_TAGS:
                self.drop_stack.append(tag)
            return
        if tag in DROP_CONTENT_TAGS:
            if tag not in VOID_TAGS:
                self.drop_stack.append(tag)
            return
        if tag not in ALLOWED_TAGS:
            return

        attr_map = {key.lower(): value for key, value in attrs if value is not None}
        safe_attrs: list[tuple[str, str]] = []
        if tag == "a":
            href = safe_internal_or_external_link(attr_map.get("href", ""))
            if href:
                safe_attrs.append(("href", href))
            title = attr_map.get("title", "").strip()
            if title:
                safe_attrs.append(("title", title[:240]))
            if attr_map.get("target") == "_blank":
                safe_attrs.append(("target", "_blank"))
                safe_attrs.append(("rel", "noopener noreferrer"))
        elif tag == "img":
            src = safe_upload_image(attr_map.get("src", ""))
            if not src:
                return
            safe_attrs.extend(
                [
                    ("src", src),
                    ("alt", attr_map.get("alt", "").strip()[:300]),
                    ("loading", "lazy"),
                    ("decoding", "async"),
                ]
            )
            for key in ("width", "height"):
                number = bounded_integer(attr_map.get(key))
                if number:
                    safe_attrs.append((key, number))
        elif tag in {"td", "th"}:
            for key in ("colspan", "rowspan"):
                number = bounded_integer(attr_map.get(key), maximum=40)
                if number:
                    safe_attrs.append((key, number))
            if tag == "th" and attr_map.get("scope") in {"row", "col", "rowgroup", "colgroup"}:
                safe_attrs.append(("scope", attr_map["scope"]))

        encoded = "".join(
            f' {key}="{html.escape(value, quote=True)}"' for key, value in safe_attrs
        )
        self.output.append(f"<{tag}{encoded}>")
        if tag not in VOID_TAGS:
            self.stack.append(tag)

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        before = len(self.stack)
        self.handle_starttag(tag, attrs)
        if len(self.stack) > before:
            self.handle_endtag(tag)

    def handle_endtag(self, tag: str) -> None:
        tag = tag.lower()
        if self.drop_stack:
            if tag == self.drop_stack[-1]:
                self.drop_stack.pop()
            return
        if tag not in self.stack:
            return
        while self.stack:
            open_tag = self.stack.pop()
            self.output.append(f"</{open_tag}>")
            if open_tag == tag:
                break

    def handle_data(self, data: str) -> None:
        if self.drop_stack:
            return
        self.output.append(html.escape(data, quote=False))
        self.text.append(data)

    def close_safely(self) -> tuple[str, str]:
        super().close()
        while self.stack:
            self.output.append(f"</{self.stack.pop()}>")
        return "".join(self.output), " ".join(" ".join(self.text).split())


def main() -> None:
    source = json.loads(SOURCE.read_text(encoding="utf-8"))
    posts = source.get("posts")
    if not isinstance(posts, list) or not posts:
        raise SystemExit("The WordPress article export has no posts array")

    seen: set[str] = set()
    sanitized_posts: list[dict] = []
    for raw_post in posts:
        post = dict(raw_post)
        slug = str(post.get("slug", "")).strip()
        if not slug or "/" in slug or "\\" in slug or slug in {".", ".."}:
            raise SystemExit(f"Unsafe or empty article slug: {slug!r}")
        folded_slug = slug.casefold()
        if folded_slug in seen:
            raise SystemExit(f"Duplicate article slug: {slug}")
        seen.add(folded_slug)

        parser = SafePostHtml()
        parser.feed(str(post.get("content", "")))
        safe_content, safe_text = parser.close_safely()
        if not safe_text:
            raise SystemExit(f"Article has no readable text: {slug}")
        post["content"] = safe_content
        excerpt_parser = SafePostHtml()
        excerpt_parser.feed(str(post.get("excerpt", "")))
        _, excerpt_text = excerpt_parser.close_safely()
        post["excerpt"] = excerpt_text[:240].rstrip() or safe_text[:240].rstrip()

        image = safe_upload_image(str(post.get("image", "")))
        if image:
            post["image"] = image
        else:
            post["image"] = ""
        post["categories"] = [
            str(category).strip()[:120]
            for category in post.get("categories", [])
            if str(category).strip()
        ]
        sanitized_posts.append(post)

    OUTPUT.write_text(
        json.dumps(
            {"siteIcon": source.get("siteIcon", ""), "posts": sanitized_posts},
            ensure_ascii=False,
            separators=(",", ":"),
        )
        + "\n",
        encoding="utf-8",
    )
    SLUGS_OUTPUT.write_text(
        json.dumps([post["slug"] for post in sanitized_posts], ensure_ascii=False)
        + "\n",
        encoding="utf-8",
    )
    print(f"posts={len(sanitized_posts)}")
    print(f"sanitized_bytes={OUTPUT.stat().st_size}")
    print(f"unique_slugs={len(seen)}")


if __name__ == "__main__":
    main()
