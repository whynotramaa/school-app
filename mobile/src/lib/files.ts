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

export const imageKey = (url: string | null | undefined) => url?.split("?")[0];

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

export async function pickImage({ camera = false, multiple = false } = {}): Promise<Upload[]> {
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 0.8, allowsMultipleSelection: multiple };
  if (camera) {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return [];
  }
  const result = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled) return [];
  return result.assets.map((a, i) => ({ uri: a.uri, name: a.fileName ?? `photo-${Date.now()}-${i}.jpg`, type: a.mimeType ?? "image/jpeg" }));
}

export async function pickDocument(types: string[] = ["*/*"]): Promise<Upload | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: types, copyToCacheDirectory: true });
  if (result.canceled) return null;
  const a = result.assets[0];
  return { uri: a.uri, name: a.name, type: a.mimeType ?? "application/octet-stream" };
}
