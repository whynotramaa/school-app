import { useState } from "react";
import { FlatList, Modal, useWindowDimensions, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Image } from "expo-image";
import { photo } from "~/lib/image";
import { SafeAreaView } from "react-native-safe-area-context";
import { formatBs } from "@campus/core/bs";
import { pickImage } from "~/lib/files";
import { usePhotoUpload } from "~/features/notices/photo-upload";
import { useAct, useLoad, usePullRefresh } from "~/lib/query";
import { Button, confirm, DialogHost, Empty, ScreenBar, IconButton, Page, Press, Text, useColors } from "~/ui";

export default function Album() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useLoad("notices.album", { id });
  const c = useColors();
  const { width } = useWindowDimensions();
  const [open, setOpen] = useState<number | null>(null);
  const pull = usePullRefresh(q.refetch);
  const { upload, progress } = usePhotoUpload(id);
  const removePhoto = useAct("notices.removePhoto", { success: "Photo removed" });
  const removeAlbum = useAct("notices.removeAlbum", { success: "Album removed", onSuccess: () => router.back() });
  const tile = (width - 32 - 8) / 3;
  if (!q.data) return <Page q={q} title="Album">{() => null}</Page>;
  const d = q.data;
  const add = async (camera: boolean) => {
    const photos = await pickImage({ camera, multiple: !camera });
    if (photos.length) await upload(photos);
  };
  return (
    <>
      <ScreenBar title={d.album.title} headerRight={d.canManage ? () => <IconButton icon="trash" label="Remove album" onPress={() => confirm("Remove this album?", "All its photos are deleted.", "Remove", () => removeAlbum.run({ id }))} /> : undefined} />
      <FlatList
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, gap: 4, paddingBottom: 48 }}
        columnWrapperStyle={{ gap: 4 }}
        contentInsetAdjustmentBehavior="automatic"
        numColumns={3}
        data={d.photos}
        keyExtractor={(p) => p.key}
        {...pull}
        initialNumToRender={8}
        windowSize={7}
        ListHeaderComponent={
          <View style={{ gap: 16, marginBottom: 12 }}>
            <Text v="body3" color="textSecondary">{formatBs(d.album.heldOn)} · {d.photos.length} photo{d.photos.length === 1 ? "" : "s"}</Text>
            {d.canManage && (
              <View style={{ flexDirection: "row", gap: 12 }}>
                <Button label={progress ? `Added ${progress.done} of ${progress.total}` : "Add photos"} icon="image" disabled={!!progress} onPress={() => add(false)} grow />
                <Button label="Camera" icon="camera" variant="secondary" disabled={!!progress} onPress={() => add(true)} grow />
              </View>
            )}
          </View>
        }
        ListEmptyComponent={<Empty module="notices" icon="image" title="No photos yet" body={d.canManage ? "Add photos from your library or camera." : "Photos appear here once they're added."} />}
        renderItem={({ item, index }) => (
          <Press onPress={() => setOpen(index)} scaleTo={0.96} accessibilityLabel={`Photo ${index + 1} of ${d.photos.length}`}>
            <Image source={photo(item.url)} style={{ width: tile, height: tile, borderRadius: 8, backgroundColor: c.bgSecondary }} contentFit="cover" transition={160} />
          </Press>
        )}
      />
      <Modal visible={open !== null} animationType="fade" onRequestClose={() => setOpen(null)} supportedOrientations={["portrait", "landscape"]}>
        <View style={{ flex: 1, backgroundColor: "#000" }}>
          <FlatList
            data={d.photos}
            horizontal
            pagingEnabled
            initialNumToRender={1}
            maxToRenderPerBatch={2}
            windowSize={3}
            initialScrollIndex={open ?? 0}
            getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
            keyExtractor={(p) => p.key}
            onMomentumScrollEnd={(e) => setOpen(Math.round(e.nativeEvent.contentOffset.x / width))}
            renderItem={({ item }) => <Image source={photo(item.url)} style={{ width, height: "100%" }} contentFit="contain" accessibilityLabel={item.name} />}
          />
          <SafeAreaView style={{ position: "absolute", top: 0, left: 0, right: 0, flexDirection: "row", justifyContent: "space-between", padding: 8 }}>
            <IconButton icon="x" label="Close" tint="#ffffff" onPress={() => setOpen(null)} />
            {d.canManage && open !== null && d.photos[open] && (
              <IconButton icon="trash" label="Remove photo" tint="#ffffff" onPress={() => confirm("Remove this photo?", undefined, "Remove", () => { removePhoto.run({ albumId: id, key: d.photos[open].key }); setOpen(null); })} />
            )}
          </SafeAreaView>
        </View>
        <DialogHost />
      </Modal>
    </>
  );
}
