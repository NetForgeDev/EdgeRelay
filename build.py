#!/usr/bin/env python3
"""
EdgeRelay Single-File Builder (stdlib-only, auto-py-to-exe --onefile compatible).
Compiles src/*.js + src/ui/* into worker.js and _worker.zip (containing _worker.js).
"""

import argparse
import re
import sys
import time
import zipfile
from pathlib import Path

JS_MODULES = [
    "src/config.js",
    "src/utils.js",
    "src/crypto.js",
    "src/parsers.js",
    "src/geoip.js",
    "src/generator.js",
    "src/ui/qr.js",
    "src/telegram.js",
    "src/telegram-manage.js",
    "src/telegram-sub-editor.js",
    "src/proxy.js",
    "src/admin-api.js",
    "src/index.js",
]

STYLE_TAG = '<link rel="stylesheet" href="./styles.css">'
QR_SCRIPT_TAG = '<script src="./qr.js"></script>'
APP_SCRIPT_TAG = '<script src="./app.js"></script>'

RUNTIME_TOKENS = (
    ("{{APP_VERSION}}", "${APP_VERSION}"),
    ("__ADMIN_PATH__", "${safeAdminPath}"),
    ("__APP_VERSION__", "${safeVersion}"),
    ("__GITHUB_REPO_URL__", "${safeGithubUrl}"),
    ("__ALL_TLS_PORTS__", "${tlsPortsJson}"),
    ("__ALL_NOTLS_PORTS__", "${noTlsPortsJson}"),
)

ALLOWED_INTERPOLATIONS = {expr for _, expr in RUNTIME_TOKENS}
MODULE_MARKER_RE = re.compile(r"^// @edgerelay-module: (.+)$", re.MULTILINE)
UI_MARKER = "// @edgerelay-ui"


def resolve_project_root(explicit_root=None):
    if explicit_root:
        root = Path(explicit_root).resolve()
        if (root / "src").is_dir():
            return root
        raise FileNotFoundError(f"'src/' directory not found in: {root}")

    candidates = []
    if getattr(sys, "frozen", False):
        candidates.append(Path(sys.executable).resolve().parent)
    else:
        candidates.append(Path(__file__).resolve().parent)
    candidates.append(Path.cwd().resolve())

    for candidate in candidates:
        if (candidate / "src").is_dir():
            return candidate

    searched = ", ".join(str(c) for c in candidates)
    raise FileNotFoundError(f"Could not locate 'src/' directory. Searched: {searched}")


def read_utf8(path):
    if not path.is_file():
        raise FileNotFoundError(f"Missing required source file: {path}")
    return path.read_text(encoding="utf-8").replace("\r\n", "\n").replace("\r", "\n")


def escape_js_template_literal(text):
    return text.replace("\\", "\\\\").replace("`", "\\`").replace("${", "\\${")


def unescape_js_template_literal(text):
    out = []
    i = 0
    n = len(text)
    while i < n:
        if text[i] == "\\" and i + 1 < n:
            nxt = text[i + 1]
            if nxt in ("\\", "`"):
                out.append(nxt)
                i += 2
                continue
            if nxt == "$" and i + 2 < n and text[i + 2] == "{":
                out.append("${")
                i += 3
                continue
        out.append(text[i])
        i += 1
    return "".join(out)


def restore_runtime_tokens(raw_escaped):
    result = raw_escaped
    for token, js_expr in RUNTIME_TOKENS:
        pattern = re.compile(r"((?:^|[^\\])(?:\\\\)*)" + re.escape(js_expr))
        result = pattern.sub(lambda m, tok=token: m.group(1) + tok, result)
    return result


def validate_escaped_template(escaped):
    bad_tick = re.search(r"(?:^|[^\\])(?:\\\\)*`", escaped)
    if bad_tick:
        raise ValueError(f"Unescaped backtick detected near offset {bad_tick.start()}")

    for match in re.finditer(r"(?:^|[^\\])(?:\\\\)*(\$\{[^}]*\})", escaped):
        expr = match.group(1)
        if expr not in ALLOWED_INTERPOLATIONS:
            raise ValueError(f"Unexpected template interpolation leaked into worker.js: {expr}")


def build_ui_function(root):
    ui_dir = root / "src" / "ui"
    html = read_utf8(ui_dir / "panel.html")
    styles_css = read_utf8(ui_dir / "styles.css").strip()
    qr_js = read_utf8(ui_dir / "qr.js").strip()
    app_js = read_utf8(ui_dir / "app.js").strip()

    for tag in (STYLE_TAG, QR_SCRIPT_TAG, APP_SCRIPT_TAG):
        if tag not in html:
            raise ValueError(f"Expected placeholder tag not found in src/ui/panel.html: {tag}")

    marked_style = (
        "<style>/* @edgerelay-start: src/ui/styles.css */\n"
        f"{styles_css}\n"
        "/* @edgerelay-end: src/ui/styles.css */</style>"
    )
    marked_qr = f"/* @edgerelay-start: src/ui/qr.js */\n{qr_js}\n/* @edgerelay-end: src/ui/qr.js */"
    marked_app = f"/* @edgerelay-start: src/ui/app.js */\n{app_js}\n/* @edgerelay-end: src/ui/app.js */"

    html = html.replace(STYLE_TAG, marked_style, 1)

    pair_pattern = re.compile(re.escape(QR_SCRIPT_TAG) + r"\s*" + re.escape(APP_SCRIPT_TAG))
    if pair_pattern.search(html):
        html = pair_pattern.sub(lambda _: f"<script>\n{marked_qr}\n\n{marked_app}\n</script>", html, count=1)
    else:
        html = html.replace(QR_SCRIPT_TAG, f"<script>\n{marked_qr}\n</script>", 1)
        html = html.replace(APP_SCRIPT_TAG, f"<script>\n{marked_app}\n</script>", 1)

    escaped = escape_js_template_literal(html.strip())

    for token, js_expr in RUNTIME_TOKENS:
        if token not in escaped:
            raise ValueError(f"Expected runtime token not found in UI sources: {token}")
        escaped = escaped.replace(token, js_expr)

    validate_escaped_template(escaped)

    return (
        "function getAdminPanelHtml(adminPath) {\n"
        "    const safeAdminPath = JSON.stringify(adminPath);\n"
        "    const safeVersion = JSON.stringify(APP_VERSION);\n"
        "    const safeGithubUrl = JSON.stringify(GITHUB_REPO_URL);\n"
        "    const tlsPortsJson = JSON.stringify(ALL_TLS_PORTS);\n"
        "    const noTlsPortsJson = JSON.stringify(ALL_NOTLS_PORTS);\n"
        "\n"
        f"    return `{escaped}`;\n"
        "}"
    )


def build(root, write_zip=True):
    started = time.perf_counter()
    parts = [f"// @edgerelay-module: {rel}\n{read_utf8(root / rel).strip()}" for rel in JS_MODULES]
    parts.append(f"{UI_MARKER}\n{build_ui_function(root)}")

    worker_text = "\n\n".join(parts) + "\n"
    worker_bytes = worker_text.encode("utf-8")

    worker_out = root / "worker.js"
    worker_out.write_bytes(worker_bytes)

    zip_out = None
    zip_size = 0
    if write_zip:
        zip_out = root / "_worker.zip"
        with zipfile.ZipFile(zip_out, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
            info = zipfile.ZipInfo("_worker.js")
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            zf.writestr(info, worker_bytes)
        zip_size = zip_out.stat().st_size

    ver_match = re.search(r"const\s+APP_VERSION\s*=\s*['\"]([^'\"]+)['\"]", parts[0])
    version = ver_match.group(1) if ver_match else "unknown"
    elapsed_ms = (time.perf_counter() - started) * 1000.0

    return {
        "version": version,
        "worker_path": worker_out,
        "worker_size": len(worker_bytes),
        "zip_path": zip_out,
        "zip_size": zip_size,
        "elapsed_ms": elapsed_ms,
    }


def extract_marked_block(text, rel_path):
    start_tag = f"/* @edgerelay-start: {rel_path} */\n"
    end_tag = f"\n/* @edgerelay-end: {rel_path} */"
    s = text.find(start_tag)
    e = text.find(end_tag, s + len(start_tag)) if s != -1 else -1
    if s == -1 or e == -1:
        raise ValueError(f"UI markers not found for {rel_path}")
    return text[s + len(start_tag):e].strip() + "\n"


def unpack(worker_path, target_root):
    raw = read_utf8(Path(worker_path))
    ui_pos = raw.find(f"\n{UI_MARKER}\n")
    if ui_pos == -1:
        raise ValueError("Missing '@edgerelay-ui' marker. Rebuild worker.js with current build.py first.")

    backend = raw[:ui_pos]
    ui_section = raw[ui_pos + len(f"\n{UI_MARKER}\n"):]

    matches = list(MODULE_MARKER_RE.finditer(backend))
    if not matches:
        raise ValueError("No '@edgerelay-module' markers found in worker.js")

    extracted = {}
    for i, m in enumerate(matches):
        rel = m.group(1).strip()
        start = m.end() + 1
        end = matches[i + 1].start() if i + 1 < len(matches) else len(backend)
        extracted[rel] = backend[start:end].strip() + "\n"

    html_start = ui_section.find("return `<!DOCTYPE html>")
    html_end = ui_section.rfind("</html>`;")
    if html_start == -1 or html_end == -1:
        raise ValueError("Could not locate Admin Panel HTML template literal")

    raw_escaped = ui_section[html_start + len("return `"):html_end + len("</html>")]
    unescaped = unescape_js_template_literal(restore_runtime_tokens(raw_escaped))

    styles_css = extract_marked_block(unescaped, "src/ui/styles.css")
    qr_js = extract_marked_block(unescaped, "src/ui/qr.js")
    app_js = extract_marked_block(unescaped, "src/ui/app.js")

    panel_html = re.sub(
        r"<style>/\* @edgerelay-start: src/ui/styles\.css \*/.*?/\* @edgerelay-end: src/ui/styles\.css \*/</style>",
        lambda _: STYLE_TAG,
        unescaped,
        count=1,
        flags=re.DOTALL,
    )
    panel_html = re.sub(
        r"<script>\s*/\* @edgerelay-start: src/ui/qr\.js \*/.*?/\* @edgerelay-end: src/ui/app\.js \*/\s*</script>",
        lambda _: f"{QR_SCRIPT_TAG}\n{APP_SCRIPT_TAG}",
        panel_html,
        count=1,
        flags=re.DOTALL,
    ).rstrip() + "\n"

    extracted["src/ui/panel.html"] = panel_html
    extracted["src/ui/styles.css"] = styles_css
    extracted["src/ui/qr.js"] = qr_js
    extracted["src/ui/app.js"] = app_js

    target_root = Path(target_root).resolve()
    src_root = (target_root / "src").resolve()
    written = []
    for rel, content in extracted.items():
        out = (target_root / rel).resolve()
        if not out.is_relative_to(src_root):
            raise ValueError(f"Refusing to write outside src/: {rel}")
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(content, encoding="utf-8", newline="\n")
        written.append((rel, len(content.splitlines())))
    return written


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")

    parser = argparse.ArgumentParser(description="Build EdgeRelay single-file worker.js and _worker.zip")
    parser.add_argument("--root", help="Path to EdgeRelay project root (containing src/)")
    parser.add_argument("--no-zip", action="store_true", help="Skip generating _worker.zip")
    parser.add_argument("--unpack", action="store_true", help="Unpack worker.js back into src/ using embedded markers")
    parser.add_argument("--worker", help="Path to worker.js when using --unpack")
    parser.add_argument("--ci", "--no-pause", dest="no_pause", action="store_true", help="Do not pause before exiting")
    args = parser.parse_args()

    should_pause = getattr(sys, "frozen", False) and not args.no_pause
    exit_code = 0

    try:
        if args.unpack:
            base = Path(args.root).resolve() if args.root else (
                Path(sys.executable).resolve().parent if getattr(sys, "frozen", False) else Path(__file__).resolve().parent
            )
            worker_file = Path(args.worker).resolve() if args.worker else (base / "worker.js")
            written = unpack(worker_file, base)
            print(f"Unpacked {len(written)} source file(s) from {worker_file.name}:")
            for rel, lines in written:
                print(f"  {rel} ({lines} lines)")
        else:
            root = resolve_project_root(args.root)
            res = build(root, write_zip=not args.no_zip)
            print(f"EdgeRelay {res['version']} build succeeded in {res['elapsed_ms']:.1f} ms")
            print(f"  Project root : {root}")
            print(f"  worker.js    : {res['worker_size']:,} bytes ({res['worker_size'] / 1024:.1f} KB)")
            if res["zip_path"]:
                print(f"  _worker.zip  : {res['zip_size']:,} bytes ({res['zip_size'] / 1024:.1f} KB)")
    except Exception as exc:
        print(f"[ERROR] {exc}", file=sys.stderr)
        exit_code = 1

    if should_pause:
        try:
            input("\nPress Enter to exit...")
        except EOFError:
            pass

    sys.exit(exit_code)


if __name__ == "__main__":
    main()