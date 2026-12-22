import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { uuidv7 } from "uuidv7";

const bucket = process.env.S3_BUCKET ?? "uploads";
const s3 = process.env.AWS_ENDPOINT_URL_S3 && process.env.AWS_ACCESS_KEY_ID ? new S3Client({ forcePathStyle: true }) : null;
const localRoot = path.join(process.cwd(), ".data", "uploads");

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);

export function newKey(schoolId: string, folder: string, fileName: string) {
  const ext = path.extname(fileName).toLowerCase().replace(/[^.a-z0-9]/g, "").slice(0, 8);
  return `${schoolId}/${folder}/${uuidv7()}${ext}`;
}

export async function putObject(key: string, body: Uint8Array, contentType: string) {
  if (s3) {
    await s3.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType }));
    return;
  }
  const file = path.join(localRoot, key);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, body);
}

export async function readObject(key: string) {
  if (s3) {
    const res = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    return res.Body!.transformToByteArray();
  }
  return readFile(safeLocalPath(key));
}

const URL_WINDOW = 600;
let signed = { window: 0, urls: new Map<string, Promise<string>>() };

export async function signedUrl(key: string) {
  if (!s3) return `/api/files/${key}`;
  const window = Math.floor(Date.now() / 1000 / URL_WINDOW);
  if (signed.window !== window) signed = { window, urls: new Map() };
  const known = signed.urls.get(key);
  if (known) return known;
  const url = getSignedUrl(s3, new GetObjectCommand({ Bucket: bucket, Key: key }), { signingDate: new Date(window * URL_WINDOW * 1000), expiresIn: URL_WINDOW + 300 });
  signed.urls.set(key, url);
  return url;
}

function safeLocalPath(key: string) {
  const file = path.resolve(localRoot, key);
  if (!file.startsWith(localRoot + path.sep)) throw new Error("Invalid key");
  return file;
}
