import { FlatList, useWindowDimensions, View } from "react-native";
import { Image } from "expo-image";
import { photo } from "~/lib/image";
import { formatBs, todayIso } from "@campus/core/bs";
import { go } from "~/lib/navigation";
import { useLoad, usePullRefresh } from "~/lib/query";
import { DateField, Empty, FormSheet, ScreenBar, IconButton, Page, Press, Text, TextField, useColors, useForm, useSheet } from "~/ui";

export default function Gallery() {
  const q = useLoad("notices.gallery");
  const pull = usePullRefresh(q.refetch);
  const create = useSheet();
  const c = useColors();
  const { width } = useWindowDimensions();
  const tile = (width - 16 * 2 - 12) / 2;
  if (!q.data) return <Page q={q} title="Gallery">{() => null}</Page>;
  const d = q.data;
  return (
    <>
      <ScreenBar title="Gallery" headerRight={d.canManage ? () => <IconButton icon="plus" label="New album" onPress={() => create.show()} /> : undefined} />
      <FlatList
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 48 }}
        columnWrapperStyle={{ gap: 12 }}
        contentInsetAdjustmentBehavior="automatic"
        numColumns={2}
        data={d.rows}
        keyExtractor={(a) => a.id}
        {...pull}
        ListEmptyComponent={<Empty module="notices" icon="image" title="No albums yet" body={d.canManage ? "Create an album for an event and add photos." : "Photos from school events appear here."} />}
        renderItem={({ item: a }) => (
          <Press onPress={() => go(`/app/notices/gallery/${a.id}`)} style={{ width: tile, gap: 8 }} accessibilityLabel={`${a.title}, ${a.count} photos`}>
            <View style={{ width: tile, height: tile, borderRadius: 16, overflow: "hidden", backgroundColor: c.bgSecondary }}>
              {a.cover && <Image source={photo(a.cover)} style={{ flex: 1 }} contentFit="cover" transition={160} />}
            </View>
            <View style={{ gap: 4 }}>
              <Text v="label1" numberOfLines={1}>{a.title}</Text>
              <Text v="label3" color="textTertiary">{formatBs(a.heldOn, "short")} · {a.count} photo{a.count === 1 ? "" : "s"}</Text>
            </View>
          </Press>
        )}
      />
      {d.canManage && <NewAlbum open={create.open} onClose={create.close} />}
    </>
  );
}

function NewAlbum({ open, onClose }: { open: boolean; onClose: () => void }) {
  const f = useForm({ title: "", heldOn: todayIso() });
  return (
    <FormSheet open={open} onClose={onClose} title="New album" submitLabel="Create" success="Album created" action="notices.createAlbum" input={() => f.values} onDone={(r) => { f.reset(); go(`/app/notices/gallery/${r.id}`); }}>
      {(errors) => (
        <>
          <TextField label="Event" placeholder="Annual sports day" {...f.text("title")} error={errors.title} required />
          <DateField label="Held on" value={f.values.heldOn} onChange={(v) => f.set("heldOn", v)} error={errors.heldOn} required />
        </>
      )}
    </FormSheet>
  );
}
