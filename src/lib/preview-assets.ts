// Author: @mabae / ahura
import { createHash } from "node:crypto";

type PreviewAssetRecord = {
  contentType: string;
  bytes: Uint8Array;
};

const assetStore = new Map<string, PreviewAssetRecord>();

const DATA_IMAGE_RE = /data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=]{1200,})/g;

function extForMime(mime: string): string {
  if (mime === "image/jpeg" || mime === "image/jpg") return "jpg";
  if (mime === "image/webp") return "webp";
  if (mime === "image/gif") return "gif";
  return "png";
}

export function externalizePreviewBase64Assets(html: string): string {
  return html.replace(DATA_IMAGE_RE, (_full, mime: string, b64: string) => {
    const hash = createHash("sha256").update(b64).digest("hex").slice(0, 20);
    const filename = `${hash}.${extForMime(mime)}`;
    if (!assetStore.has(filename)) {
      const buf = Buffer.from(b64, "base64");
      assetStore.set(filename, {
        contentType: mime === "image/jpg" ? "image/jpeg" : mime,
        bytes: new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength),
      });
    }
    return `/api/preview-asset/${filename}`;
  });
}

export function getPreviewAsset(filename: string): PreviewAssetRecord | undefined {
  return assetStore.get(filename);
}
