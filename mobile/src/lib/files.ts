import { Linking } from "react-native";
import * as WebBrowser from "expo-web-browser";
import { File, Paths } from "expo-file-system";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import * as Sharing from "expo-sharing";
import { API_URL, authClient } from "./auth";
import type { Upload } from "./rpc";

const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const xlsxFile = (filename: string) => new File(Paths.cache, filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`);
const shareFile = (file: File, title: string) => Sharing.shareAsync(file.uri, { mimeType: XLSX, dialogTitle: title, UTI: "org.openxmlformats.spreadsheetml.sheet" });

export async function openUrl(url: string | null | undefined) {
  if (!url) return;
  const full = url.startsWith("/") ? `${API_URL}${url}` : url;
  try {
    await WebBrowser.openBrowserAsync(full);
  } catch {
    await Linking.openURL(full).catch(() => undefined);
  }
}

export async function shareXlsx(base64: string, filename: string) {
  const file = xlsxFile(filename);
  if (file.exists) file.delete();
  file.create();
  file.writeSync(base64, { encoding: "base64" });
  await shareFile(file, filename);
}

export async function shareDownload(path: string, filename: string) {
  const file = await File.downloadFileAsync(`${API_URL}${path}`, xlsxFile(filename), { headers: { Cookie: await authClient.getCookie() }, idempotent: true });
  await shareFile(file, filename);
}

const MAX_SIDE = 1600;
const LIGHT_BYTES = 500_000;

async function shrink(asset: ImagePicker.ImagePickerAsset, index: number): Promise<Upload> {
  const type = asset.mimeType ?? "image/jpeg";
  const name = asset.fileName ?? `photo-${Date.now()}-${index}.jpg`;
  const original = { uri: asset.uri, name, type };
  const long = Math.max(asset.width, asset.height);
  const portable = type === "image/jpeg" || type === "image/png" || type === "image/webp";
  if (type === "image/gif" || (portable && long <= MAX_SIDE && (asset.fileSize ?? Infinity) <= LIGHT_BYTES)) return original;
  try {
    const { ImageManipulator, SaveFormat } = await import("expo-image-manipulator");
    const png = type === "image/png";
    const work = ImageManipulator.manipulate(asset.uri);
    if (long > MAX_SIDE) work.resize(asset.width >= asset.height ? { width: MAX_SIDE } : { height: MAX_SIDE });
    const image = await work.renderAsync();
    const saved = await image.saveAsync({ compress: 0.8, format: png ? SaveFormat.PNG : SaveFormat.JPEG });
    image.release();
    work.release();
    return { uri: saved.uri, name: name.replace(/\.\w+$/, "") + (png ? ".png" : ".jpg"), type: png ? "image/png" : "image/jpeg" };
  } catch {
    return original;
  }
}

export async function pickImage({ camera = false, multiple = false } = {}): Promise<Upload[]> {
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 1, allowsMultipleSelection: multiple };
  if (camera) {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return [];
  }
  const result = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled) return [];
  const photos: Upload[] = [];
  for (const [i, asset] of result.assets.entries()) photos.push(await shrink(asset, i));
  return photos;
}

export async function pickDocument(types: string[] = ["*/*"]): Promise<Upload | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: types, copyToCacheDirectory: true });
  if (result.canceled) return null;
  const a = result.assets[0];
  return { uri: a.uri, name: a.name, type: a.mimeType ?? "application/octet-stream" };
}
