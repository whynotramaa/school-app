import "server-only";
import { signedUrl } from "@/server/storage";

export async function fileUrl(key: string | null | undefined) {
  return key ? signedUrl(key) : null;
}
