import { useEffect, useRef } from "react";
import { Linking, Modal, StyleSheet, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, Empty, haptic, IconButton, Text, useColors } from "~/ui";

export function Scanner({ open, title, hint, onScan, onClose }: { open: boolean; title: string; hint: string; onScan: (code: string) => void; onClose: () => void }) {
  const c = useColors();
  const [permission, ask] = useCameraPermissions();
  const live = !!permission?.granted;
  const done = useRef(false);
  useEffect(() => {
    if (open) done.current = false;
  }, [open]);
  const read = (code: string) => {
    if (done.current) return;
    done.current = true;
    haptic.heavy();
    onClose();
    onScan(code.trim());
  };
  return (
    <Modal visible={open} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <View style={s.root}>
        {live ? (
          <CameraView style={StyleSheet.absoluteFill} facing="back" barcodeScannerSettings={{ barcodeTypes: ["qr"] }} onBarcodeScanned={open ? (r) => read(r.data) : undefined} />
        ) : (
          <View style={[s.ask, { backgroundColor: c.bgCanvas }]}>
            <Empty
              icon="camera"
              title="Camera is off"
              body="Campus needs the camera to read the QR code on student ID cards."
              action={<Button label={permission?.canAskAgain === false ? "Open settings" : "Allow camera"} onPress={() => (permission?.canAskAgain === false ? Linking.openSettings() : ask())} />}
            />
          </View>
        )}
        <SafeAreaView style={s.overlay} pointerEvents="box-none">
          <View style={s.top}>
            <Text v="title2" style={live && s.light}>{title}</Text>
            <IconButton icon="x" label="Close scanner" tint={live ? "#fff" : undefined} tone="filled" onPress={onClose} />
          </View>
          {live && <View style={s.frame} pointerEvents="none" />}
          <Text v="body2" style={[live && s.light, s.hint]}>{hint}</Text>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000" },
  ask: { flex: 1, justifyContent: "center", padding: 24 },
  overlay: { ...StyleSheet.absoluteFill, justifyContent: "space-between", padding: 24 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 16 },
  frame: { alignSelf: "center", width: 260, height: 260, borderRadius: 28, borderWidth: 3, borderColor: "#fff" },
  light: { color: "#fff" },
  hint: { textAlign: "center", paddingBottom: 16 },
});
