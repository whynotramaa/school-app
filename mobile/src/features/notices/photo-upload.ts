import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { asFile, rpc, type Upload } from "~/lib/rpc";
import { haptic, toast } from "~/ui";

const PARALLEL = 3;

export function usePhotoUpload(albumId: string) {
  const client = useQueryClient();
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);

  async function upload(photos: Upload[]) {
    const queue = [...photos];
    let done = 0;
    let problem = "";
    setProgress({ done, total: photos.length });
    const worker = async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        try {
          await rpc("notices.uploadPhotos", { albumId, photos: [asFile(next)] });
          done += 1;
          setProgress({ done, total: photos.length });
        } catch (e) {
          problem = e instanceof Error ? e.message : "Try again.";
        }
      }
    };
    await Promise.all(Array.from({ length: PARALLEL }, worker));
    await client.invalidateQueries();
    setProgress(null);
    const failed = photos.length - done;
    if (failed) {
      haptic.error();
      toast.error(`${failed} of ${photos.length} photos didn't upload. ${problem}`);
    } else {
      haptic.success();
      toast.success(`${done} photo${done === 1 ? "" : "s"} added`);
    }
  }

  return { upload, progress };
}
