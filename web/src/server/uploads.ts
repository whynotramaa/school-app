import "server-only";
import sharp from "sharp";
import { db } from "@/db";
import { files } from "@/db/schema";
import type { Ctx } from "@/server/context";
import { UserError } from "@/server/action";
import { ALLOWED_MIME, MAX_UPLOAD_BYTES, newKey, putObject } from "@/server/storage";

export async function saveUpload(ctx: Ctx, file: File, folder: string, maxSide = 1600) {
  if (!ALLOWED_MIME.has(file.type)) throw new UserError("Use a JPG, PNG, WebP or PDF file.");
  if (file.size > MAX_UPLOAD_BYTES) throw new UserError("That file is over 10 MB. Use a smaller one.");

  const isImage = file.type.startsWith("image/");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const body = isImage ? new Uint8Array(await sharp(bytes).rotate().resize(maxSide, maxSide, { fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer()) : bytes;
  const mime = isImage ? "image/webp" : file.type;
  const key = newKey(ctx.schoolId, folder, isImage ? `${file.name}.webp` : file.name);

  await putObject(key, body, mime);
  await db.insert(files).values({ schoolId: ctx.schoolId, key, name: file.name, mime, size: body.byteLength, uploadedBy: ctx.userId });
  return key;
}
