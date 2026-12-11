#!/usr/bin/env python3
"""Packages the complete Superhero City 3D HD game into a single offline-playable HTML file (< 8 MiB)."""

import base64
import glob
import gzip
import io
import json
import os
import re
import struct
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_HTML = "/home/antigravity/لعبة-مدينة-الأبطال-3D-HD.html"


def read_glb(path: str):
    data = open(path, "rb").read()
    magic, version, _ = struct.unpack_from("<III", data, 0)
    assert magic == 0x46546C67 and version == 2, f"Invalid GLB: {path}"
    jlen, jtype = struct.unpack_from("<II", data, 12)
    assert jtype == 0x4E4F534A
    header = json.loads(data[20 : 20 + jlen].decode("utf-8"))
    bin_off = 20 + jlen
    blen, btype = struct.unpack_from("<II", data, bin_off)
    assert btype == 0x004E4942
    buf = bytearray(data[bin_off + 8 : bin_off + 8 + blen])
    return header, buf


def write_glb(header: dict, buf: bytes) -> bytes:
    pad_bin = (4 - (len(buf) % 4)) % 4
    bin_bytes = bytes(buf) + b"\x00" * pad_bin
    if header.get("buffers"):
        header["buffers"][0]["byteLength"] = len(bin_bytes)
    jbytes = json.dumps(header, separators=(",", ":")).encode("utf-8")
    pad_json = (4 - (len(jbytes) % 4)) % 4
    jbytes += b" " * pad_json
    total = 12 + 8 + len(jbytes) + 8 + len(bin_bytes)
    return (
        struct.pack("<III", 0x46546C67, 2, total)
        + struct.pack("<II", len(jbytes), 0x4E4F534A)
        + jbytes
        + struct.pack("<II", len(bin_bytes), 0x004E4942)
        + bin_bytes
    )


def collect_float_vertex_bvs(header: dict) -> set[int]:
    bvs: set[int] = set()
    for mesh in header.get("meshes", []):
        for prim in mesh.get("primitives", []):
            for attr, acc_idx in prim.get("attributes", {}).items():
                if attr in ("POSITION", "NORMAL", "TANGENT", "TEXCOORD_0", "TEXCOORD_1"):
                    acc = header["accessors"][acc_idx]
                    if acc.get("componentType") == 5126 and "bufferView" in acc:
                        bvs.add(acc["bufferView"])
    return bvs


def quantize_glb(path: str, keep_bits: int = 14) -> bytes:
    header, buf = read_glb(path)
    if "KHR_draco_mesh_compression" in header.get("extensionsUsed", []):
        return open(path, "rb").read()
    mask = (0xFFFFFFFF << keep_bits) & 0xFFFFFFFF
    for bv_idx in collect_float_vertex_bvs(header):
        bv = header["bufferViews"][bv_idx]
        start = bv.get("byteOffset", 0)
        end = start + bv["byteLength"]
        for off in range(start, end - 3, 4):
            val = struct.unpack_from("<I", buf, off)[0]
            struct.pack_into("<I", buf, off, val & mask)
    return write_glb(header, bytes(buf))


def rotate_y_180_glb(path: str, keep_bits: int = 14) -> bytes:
    """Create a 180-degree Y-rotated GLB by negating X & Z on POSITION/NORMAL so facingFixY=Math.PI faces +Z."""
    header, buf = read_glb(path)
    visited_acc: set[int] = set()
    for mesh in header.get("meshes", []):
        for prim in mesh.get("primitives", []):
            for attr, acc_idx in prim.get("attributes", {}).items():
                if attr not in ("POSITION", "NORMAL") or acc_idx in visited_acc:
                    continue
                visited_acc.add(acc_idx)
                acc = header["accessors"][acc_idx]
                if acc.get("componentType") != 5126 or acc.get("type") != "VEC3":
                    continue
                bv = header["bufferViews"][acc["bufferView"]]
                stride = bv.get("byteStride") or 12
                base = bv.get("byteOffset", 0) + acc.get("byteOffset", 0)
                for i in range(acc["count"]):
                    off = base + i * stride
                    x, y, z = struct.unpack_from("<fff", buf, off)
                    struct.pack_into("<fff", buf, off, -x, y, -z)
                if "min" in acc and "max" in acc and len(acc["min"]) == 3 and len(acc["max"]) == 3:
                    xmin, xmax = acc["min"][0], acc["max"][0]
                    zmin, zmax = acc["min"][2], acc["max"][2]
                    acc["min"][0], acc["max"][0] = -xmax, -xmin
                    acc["min"][2], acc["max"][2] = -zmax, -zmin

    mask = (0xFFFFFFFF << keep_bits) & 0xFFFFFFFF
    for bv_idx in collect_float_vertex_bvs(header):
        bv = header["bufferViews"][bv_idx]
        start = bv.get("byteOffset", 0)
        end = start + bv["byteLength"]
        for off in range(start, end - 3, 4):
            val = struct.unpack_from("<I", buf, off)[0]
            struct.pack_into("<I", buf, off, val & mask)
    return write_glb(header, bytes(buf))


def shrink_textured_glb(path: str, tex_max: int = 192, jpeg_q: int = 68, keep_bits: int = 14) -> bytes:
    header, orig_buf = read_glb(path)
    img_bvs: dict[int, int] = {}
    for idx, im in enumerate(header.get("images", [])):
        if "bufferView" in im:
            img_bvs[im["bufferView"]] = idx
    quant_bvs = collect_float_vertex_bvs(header)
    mask = (0xFFFFFFFF << keep_bits) & 0xFFFFFFFF

    new_chunks: list[bytes] = []
    cur_off = 0
    for bv_idx, bv in enumerate(header.get("bufferViews", [])):
        s = bv.get("byteOffset", 0)
        l = bv["byteLength"]
        chunk = orig_buf[s : s + l]
        if bv_idx in img_bvs:
            im = Image.open(io.BytesIO(chunk)).convert("RGB")
            im.thumbnail((tex_max, tex_max), Image.Resampling.LANCZOS)
            out = io.BytesIO()
            im.save(out, "JPEG", quality=jpeg_q, optimize=True)
            chunk = out.getvalue()
            header["images"][img_bvs[bv_idx]]["mimeType"] = "image/jpeg"
        elif bv_idx in quant_bvs:
            ba = bytearray(chunk)
            for off in range(0, len(ba) - 3, 4):
                val = struct.unpack_from("<I", ba, off)[0]
                struct.pack_into("<I", ba, off, val & mask)
            chunk = bytes(ba)
        pad = (4 - (len(chunk) % 4)) % 4
        bv["byteOffset"] = cur_off
        bv["byteLength"] = len(chunk)
        new_chunks.append(bytes(chunk) + b"\x00" * pad)
        cur_off += len(chunk) + pad

    return write_glb(header, b"".join(new_chunks))


def build_compact_sky_hdr(w: int = 128, h: int = 64) -> bytes:
    """Create a valid uncompressed Radiance .hdr sky environment map matching HDRLoader."""
    header = f"#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y {h} +X {w}\n".encode("ascii")
    pixels = bytearray(w * h * 4)
    idx = 0
    for y in range(h):
        # y=0 is zenith (+Y), y=h-1 is nadir (-Y)
        t = y / max(1, h - 1)
        if t < 0.5:
            # Sky dome: azure zenith to bright horizon haze
            k = t / 0.5
            r = int(115 + 115 * k)
            g = int(175 + 65 * k)
            b = int(245 + 10 * (1 - k))
            exp = 129
        else:
            # Ground bounce: warm neutral slate-sand
            k = (t - 0.5) / 0.5
            r = int(150 - 55 * k)
            g = int(148 - 52 * k)
            b = int(142 - 48 * k)
            exp = 127
        # Ensure first pixel byte is never 2 to avoid RLE header heuristic
        if r == 2:
            r = 3
        row = bytes((r, g, b, exp)) * w
        pixels[idx : idx + w * 4] = row
        idx += w * 4
    return header + bytes(pixels)


def reencode_js_assets(js_text: str, webp_max: int = 384, webp_q: int = 68, strip_large_ogg: bool = False) -> str:
    # Replace import.meta.url so the bundle executes as a classic <script> even on file://
    js_text = js_text.replace('""+import.meta.url', "location.href")
    js_text = js_text.replace("''+import.meta.url", "location.href")
    js_text = js_text.replace("import.meta.url", "location.href")

    def shrink_webp(m: re.Match) -> str:
        raw_b64 = m.group(1)
        try:
            raw = base64.b64decode(raw_b64)
            im = Image.open(io.BytesIO(raw))
            if max(im.size) > webp_max or len(raw) > 25_000:
                im.thumbnail((webp_max, webp_max), Image.Resampling.LANCZOS)
                out = io.BytesIO()
                im.save(out, "WEBP", quality=webp_q, method=6)
                new_raw = out.getvalue()
                if len(new_raw) < len(raw):
                    return "data:image/webp;base64," + base64.b64encode(new_raw).decode("ascii")
        except Exception:
            pass
        return m.group(0)

    js_text = re.sub(r"data:image/webp;base64,([A-Za-z0-9+/=]+)", shrink_webp, js_text)

    if strip_large_ogg:
        def shrink_ogg(m: re.Match) -> str:
            b64 = m.group(1)
            if len(b64) > 40_000:
                return "data:audio/ogg;base64,"
            return m.group(0)

        js_text = re.sub(r"data:audio/ogg;base64,([A-Za-z0-9+/=]+)", shrink_ogg, js_text)

    return js_text


def build_vfs_entries(strip_large_ogg: bool) -> dict[str, bytes]:
    vfs: dict[str, bytes] = {}

    css_path = sorted(glob.glob(os.path.join(ROOT, "dist/assets/index-*.css")))[0]
    js_path = sorted(glob.glob(os.path.join(ROOT, "dist/assets/index-*.js")))[0]

    vfs["/__app__.css"] = open(css_path, "rb").read()
    raw_js = open(js_path, "r", encoding="utf-8").read()
    vfs["/__app__.js"] = reencode_js_assets(raw_js, webp_max=384, webp_q=68, strip_large_ogg=strip_large_ogg).encode("utf-8")
    vfs["/hdri/sky_1k.hdr"] = build_compact_sky_hdr(128, 64)

    # 13 munim vehicles + rotated convertible for ferrari.glb (avoids Draco worker on file://)
    for p in sorted(glob.glob(os.path.join(ROOT, "public/models/vehicles/*.glb"))):
        name = os.path.basename(p)
        if name == "ferrari.glb":
            continue
        vfs[f"/models/vehicles/{name}"] = quantize_glb(p, keep_bits=14)
    vfs["/models/vehicles/ferrari.glb"] = rotate_y_180_glb(
        os.path.join(ROOT, "public/models/vehicles/car-convertible.glb"), keep_bits=14
    )

    # 11 creatures
    for p in sorted(glob.glob(os.path.join(ROOT, "public/models/creatures/*.glb"))):
        name = os.path.basename(p)
        if name in ("lion.glb", "strong_bear.glb"):
            vfs[f"/models/creatures/{name}"] = shrink_textured_glb(p, tex_max=192, jpeg_q=66, keep_bits=14)
        else:
            vfs[f"/models/creatures/{name}"] = quantize_glb(p, keep_bits=14)

    # 3 street props
    for p in sorted(glob.glob(os.path.join(ROOT, "public/models/props/*.glb"))):
        name = os.path.basename(p)
        vfs[f"/models/props/{name}"] = quantize_glb(p, keep_bits=14)

    return vfs


def pack_vfs(vfs: dict[str, bytes]) -> bytes:
    parts: list[bytes] = []
    for path, data in sorted(vfs.items()):
        p_bytes = path.encode("utf-8")
        parts.append(struct.pack("<I", len(p_bytes)))
        parts.append(p_bytes)
        parts.append(struct.pack("<I", len(data)))
        parts.append(data)
    raw = b"".join(parts)
    return gzip.compress(raw, compresslevel=9)


def render_html(gz_vfs: bytes) -> str:
    b64 = base64.b64encode(gz_vfs).decode("ascii")
    # Wrap cleanly so editors/browsers don't struggle with one 6MB line
    wrapped = "\n".join(b64[i : i + 120] for i in range(0, len(b64), 120))
    return f"""<!doctype html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="UTF-8" />
    <meta
      name="viewport"
      content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover"
    />
    <title>مدينة الأبطال الخارقين 3D HD — تشغيل فوري</title>
    <style id="offline-base-style">
      html, body, #root {{
        margin: 0;
        padding: 0;
        width: 100%;
        height: 100%;
        overflow: hidden;
        background: #020617;
        color: #f8fafc;
        font-family: 'Cairo', 'Tajawal', 'Noto Sans Arabic', 'Segoe UI', system-ui, -apple-system, sans-serif;
      }}
      .font-display {{
        font-family: 'Cairo', 'Noto Sans Arabic', 'Segoe UI', system-ui, sans-serif;
      }}
      .font-mono-num {{
        font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
        font-variant-numeric: tabular-nums;
      }}
      #boot-splash {{
        position: fixed;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 14px;
        background: #020617;
        color: #f8fafc;
        text-align: center;
        padding: 24px;
        z-index: 9999;
      }}
      .boot-spinner {{
        width: 44px;
        height: 44px;
        border-radius: 9999px;
        border: 4px solid rgba(250, 204, 21, 0.25);
        border-top-color: #facc15;
        animation: boot-spin 0.8s linear infinite;
      }}
      @keyframes boot-spin {{
        to {{ transform: rotate(360deg); }}
      }}
    </style>
  </head>
  <body class="bg-slate-950 text-slate-50 overflow-hidden select-none">
    <div id="root">
      <div id="boot-splash">
        <div class="boot-spinner"></div>
        <div style="font-size:20px;font-weight:900;">مدينة الأبطال الخارقين 3D HD</div>
        <div id="boot-status" style="font-size:13px;color:#94a3b8;">جاري تجهيز المدينة والمجسمات الثلاثية الأبعاد...</div>
      </div>
    </div>

    <script id="vfs-gz-b64" type="text/plain">
{wrapped}
    </script>

    <script>
      (async function () {{
        const statusEl = document.getElementById('boot-status');
        try {{
          const b64Text = document.getElementById('vfs-gz-b64').textContent.replace(/\\s+/g, '');
          const binStr = atob(b64Text);
          const gzBytes = new Uint8Array(binStr.length);
          for (let i = 0; i < binStr.length; i++) {{
            gzBytes[i] = binStr.charCodeAt(i);
          }}

          const decompStream = new Response(gzBytes).body.pipeThrough(new DecompressionStream('gzip'));
          const rawBuf = await new Response(decompStream).arrayBuffer();
          const view = new DataView(rawBuf);
          const u8 = new Uint8Array(rawBuf);
          const dec = new TextDecoder();

          const vfs = new Map();
          let off = 0;
          while (off < u8.length) {{
            const pathLen = view.getUint32(off, true);
            off += 4;
            const path = dec.decode(u8.subarray(off, off + pathLen));
            off += pathLen;
            const dataLen = view.getUint32(off, true);
            off += 4;
            vfs.set(path, u8.slice(off, off + dataLen));
            off += dataLen;
          }}

          const mimeFor = (p) => {{
            if (p.endsWith('.glb')) return 'model/gltf-binary';
            if (p.endsWith('.css')) return 'text/css; charset=utf-8';
            if (p.endsWith('.js')) return 'application/javascript; charset=utf-8';
            return 'application/octet-stream';
          }};

          const findVfsEntry = (urlInput) => {{
            const raw = typeof urlInput === 'string' ? urlInput : (urlInput && urlInput.url) || '';
            if (!raw || raw.startsWith('data:') || raw.startsWith('blob:')) return null;
            let pathname = raw;
            try {{
              pathname = new URL(raw, location.href).pathname;
            }} catch {{}}
            if (vfs.has(pathname)) return {{ path: pathname, bytes: vfs.get(pathname) }};
            for (const [k, v] of vfs.entries()) {{
              if (pathname.endsWith(k) || raw.endsWith(k)) return {{ path: k, bytes: v }};
            }}
            return null;
          }};

          const origFetch = window.fetch.bind(window);
          window.fetch = function (input, init) {{
            const entry = findVfsEntry(input);
            if (entry) {{
              return Promise.resolve(
                new Response(entry.bytes, {{
                  status: 200,
                  statusText: 'OK',
                  headers: {{
                    'Content-Type': mimeFor(entry.path),
                    'Content-Length': String(entry.bytes.byteLength),
                  }},
                }})
              );
            }}
            return origFetch(input, init);
          }};

          const OrigXHR = window.XMLHttpRequest;
          if (OrigXHR) {{
            const origOpen = OrigXHR.prototype.open;
            const origSend = OrigXHR.prototype.send;
            OrigXHR.prototype.open = function (method, url) {{
              this.__vfsEntry = findVfsEntry(url);
              if (this.__vfsEntry) {{
                this.__vfsUrl = url;
                return;
              }}
              return origOpen.apply(this, arguments);
            }};
            OrigXHR.prototype.send = function () {{
              const entry = this.__vfsEntry;
              if (entry) {{
                const self = this;
                queueMicrotask(() => {{
                  const buf = entry.bytes.buffer.slice(entry.bytes.byteOffset, entry.bytes.byteOffset + entry.bytes.byteLength);
                  Object.defineProperty(self, 'readyState', {{ value: 4, configurable: true }});
                  Object.defineProperty(self, 'status', {{ value: 200, configurable: true }});
                  Object.defineProperty(self, 'statusText', {{ value: 'OK', configurable: true }});
                  Object.defineProperty(self, 'responseURL', {{ value: self.__vfsUrl || entry.path, configurable: true }});
                  Object.defineProperty(self, 'response', {{
                    value: self.responseType === 'text' || !self.responseType ? dec.decode(entry.bytes) : buf,
                    configurable: true,
                  }});
                  if (self.responseType === '' || self.responseType === 'text') {{
                    Object.defineProperty(self, 'responseText', {{ value: dec.decode(entry.bytes), configurable: true }});
                  }}
                  self.dispatchEvent(new ProgressEvent('loadstart'));
                  if (self.onreadystatechange) self.onreadystatechange();
                  const pe = new ProgressEvent('load', {{ loaded: entry.bytes.byteLength, total: entry.bytes.byteLength, lengthComputable: true }});
                  if (self.onload) self.onload(pe);
                  self.dispatchEvent(pe);
                  const le = new ProgressEvent('loadend');
                  if (self.onloadend) self.onloadend(le);
                  self.dispatchEvent(le);
                }});
                return;
              }}
              return origSend.apply(this, arguments);
            }};
          }}

          // Inject bundled CSS
          const cssBytes = vfs.get('/__app__.css');
          if (cssBytes) {{
            const styleEl = document.createElement('style');
            styleEl.textContent = dec.decode(cssBytes);
            document.head.appendChild(styleEl);
          }}

          // Free huge base64 tag text from DOM before mounting app
          document.getElementById('vfs-gz-b64').textContent = '';

          // Inject bundled classic JS app
          const jsBytes = vfs.get('/__app__.js');
          if (!jsBytes) throw new Error('App bundle missing in offline archive');
          const scriptEl = document.createElement('script');
          scriptEl.textContent = dec.decode(jsBytes);
          document.body.appendChild(scriptEl);
        }} catch (err) {{
          if (statusEl) {{
            statusEl.style.color = '#f87171';
            statusEl.textContent = 'تعذر تشغيل اللعبة: ' + (err && err.message ? err.message : String(err));
          }}
          console.error(err);
        }}
      }})();
    </script>
  </body>
</html>
"""


def main():
    vfs = build_vfs_entries(strip_large_ogg=False)
    gz = pack_vfs(vfs)
    html = render_html(gz)
    if len(html.encode("utf-8")) > 8_050_000:
        print(f"Initial size {len(html)} bytes > 8.05MB; stripping large OGG samples while keeping studio synth...")
        vfs = build_vfs_entries(strip_large_ogg=True)
        gz = pack_vfs(vfs)
        html = render_html(gz)

    with open(OUT_HTML, "w", encoding="utf-8") as f:
        f.write(html)

    sz = os.path.getsize(OUT_HTML)
    print(f"Wrote {OUT_HTML}")
    print(f"VFS entries: {len(vfs)}, GZ size: {len(gz):,} bytes, Final HTML size: {sz:,} bytes ({sz / (1024*1024):.2f} MiB)")
    assert sz < 8_200_000, f"Output HTML exceeded 8.2MB target: {sz}"


if __name__ == "__main__":
    main()
