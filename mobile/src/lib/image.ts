export const imageKey = (url: string | null | undefined) => url?.split("?")[0];

export const photo = (url: string | null | undefined) => (url ? { uri: url, cacheKey: url.includes("X-Amz-") ? imageKey(url) : undefined } : undefined);
