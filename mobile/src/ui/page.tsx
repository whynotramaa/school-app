import { createContext, memo, useContext, useDeferredValue, useState, type ReactElement, type ReactNode } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { router, Stack } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { UseQueryResult } from "@tanstack/react-query";
import { usePullRefresh } from "~/lib/query";
import { RpcError } from "~/lib/rpc";
import { Button } from "./button";
import { CircleButton, PageTitle, TopBar, useTabBarSpace } from "./chrome";
import { Empty } from "./empty";
import { Problem } from "./problem";
import { TextField } from "./fields";
import { SkeletonList } from "./skeleton";
import { LAYOUT } from "@campus/core/tokens";
import { surface, themed, useColors } from "./theme";

type Head = { title?: string; headerRight?: () => ReactNode; large?: boolean; tab?: boolean; top?: ReactNode; bare?: boolean };

export const TabScene = createContext(false);

function useScene(head: Head) {
  const inTab = useContext(TabScene);
  if (head.tab) return head;
  if (!inTab) {
    if (!head.title) return head;
    return { ...head, tab: true, bare: true, top: head.top ?? <BackBar title={head.title} right={head.headerRight?.()} /> };
  }
  return { ...head, tab: true, top: head.top ?? (head.title ? <PageTitle title={head.title} right={head.headerRight?.()} /> : undefined) };
}

function useTabPad(tab?: boolean, bare?: boolean) {
  const top = useSafeAreaInsets().top;
  const bottom = useTabBarSpace();
  if (bare) return { paddingTop: top + LAYOUT.top + 8 };
  return tab ? { paddingTop: top + LAYOUT.top + 8, paddingBottom: bottom } : undefined;
}

function BackBar({ title, right }: { title: ReactNode; right?: ReactNode }) {
  return <TopBar leading={<CircleButton icon="arrow-left" label="Back" onPress={() => router.back()} />} title={title} right={right} />;
}

export function ScreenBar({ title, headerRight }: { title: string; headerRight?: () => ReactNode }) {
  const top = useSafeAreaInsets().top;
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ paddingTop: top + LAYOUT.top + 8, paddingHorizontal: LAYOUT.gutter, paddingBottom: 8 }}>
        <BackBar title={title} right={headerRight?.()} />
      </View>
    </>
  );
}

export function Header({ title, headerRight, tab }: Head) {
  return <Stack.Screen options={{ ...(!tab && { headerShown: true }), ...(title !== undefined && { title }), ...(headerRight && { headerRight }), }} />;
}

function Failure({ error, retry }: { error: unknown; retry: () => void }) {
  const status = error instanceof RpcError ? error.status : 0;
  const message = error instanceof Error ? error.message : "";
  const offline = !status && /network|fetch|timed? ?out|abort/i.test(message);
  const back = router.canGoBack() ? <Button label="Go back" variant="ghost" onPress={() => router.back()} /> : null;
  const again = <Button label="Try again" icon="refresh" onPress={retry} />;
  if (offline) return <Problem icon="offline" title="You're offline" body="Check your Wi-Fi or mobile data. Campus loads again as soon as you're connected." actions={again} />;
  if (status === 403) return <Problem icon="lock" code="403" title="You don't have access" body="This part of Campus isn't part of your role. Ask the principal if you need it." actions={back} />;
  if (status === 404) return <Problem icon="search" code="404" title="We couldn't find that" body="It may have been removed or moved. Go back and try again." actions={back} />;
  return <Problem icon="puzzle" code={status ? String(status) : undefined} title="Something went wrong" body={message || "Campus couldn't load this page. It's on our side, and trying again usually fixes it."} actions={<>{again}{back}</>} />;
}

export function Page<T = unknown>({ q, children, gap = LAYOUT.section, ...props }: Head & { q?: UseQueryResult<T>; gap?: number; children: ReactNode | ((data: T) => ReactNode) }) {
  const { tab, top, bare, ...head } = useScene(props);
  const s = useStyles();
  const c = useColors();
  const pad = useTabPad(tab, bare);
  const pull = usePullRefresh(() => q?.refetch() ?? Promise.resolve());
  const body = !q ? (children as ReactNode) : q.isPending ? <SkeletonList /> : q.isError ? <Failure error={q.error} retry={() => q.refetch()} /> : typeof children === "function" ? (children as (d: T) => ReactNode)(q.data) : children;
  return (
    <>
      <Header {...head} tab={tab} />
      <KeyboardAwareScrollView
        bottomOffset={LAYOUT.field}
        style={s.page}
        contentContainerStyle={[s.content, { gap: LAYOUT.barGap }, pad]}
        contentInsetAdjustmentBehavior={tab ? "never" : "automatic"}
        keyboardShouldPersistTaps="handled"
        refreshControl={q ? <RefreshControl {...pull} tintColor={c.textTertiary} /> : undefined}
      >
        {top}
        <View style={{ gap }}>{body}</View>
      </KeyboardAwareScrollView>
    </>
  );
}

type ListProps<T, R> = Head & {
  q: UseQueryResult<T>;
  rows: (data: T) => R[];
  keyOf: (row: R) => string;
  render: (row: R, last: boolean) => ReactElement;
  header?: (data: T) => ReactNode;
  empty: ReactNode;
  search?: (row: R) => string;
  searchPlaceholder?: string;
  cards?: boolean;
};

function CellView<R>({ item, first, last, cards, render }: { item: R; first: boolean; last: boolean; cards?: boolean; render: (row: R, last: boolean) => ReactElement }) {
  const s = useStyles();
  if (cards) return <View style={s.card}>{render(item, last)}</View>;
  return (
    <View style={[s.item, first && s.first, last && s.last]}>
      <View style={[s.clip, first && s.clipFirst, last && s.clipLast]}>{render(item, last)}</View>
    </View>
  );
}

const Cell = memo(CellView) as typeof CellView;

export function ListPage<T, R>({ q, rows, keyOf, render, header, empty, search, searchPlaceholder = "Search", cards, ...props }: ListProps<T, R>) {
  const { tab, top, bare, ...head } = useScene(props);
  const s = useStyles();
  const c = useColors();
  const pad = useTabPad(tab, bare);
  const pull = usePullRefresh(q.refetch);
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const all = q.data !== undefined ? rows(q.data) : [];
  const needle = deferred.trim().toLowerCase();
  const shown = needle && search ? all.filter((r) => search(r).toLowerCase().includes(needle)) : all;
  if (q.data === undefined) return <Page q={q} tab={tab} top={top} bare={bare} {...head}>{() => null}</Page>;
  return (
    <>
      <Header {...head} tab={tab} />
      <FlatList
        style={s.page}
        contentContainerStyle={[s.list, pad]}
        contentInsetAdjustmentBehavior={tab ? "never" : "automatic"}
        keyboardShouldPersistTaps="handled"
        data={shown}
        keyExtractor={keyOf}
        initialNumToRender={10}
        maxToRenderPerBatch={8}
        windowSize={7}
        refreshControl={<RefreshControl {...pull} tintColor={c.textTertiary} />}
        ListHeaderComponent={
          <View style={s.head}>
            {top}
            {header?.(q.data)}
            {search && all.length > 6 && <TextField value={query} onChangeText={setQuery} placeholder={searchPlaceholder} icon="search" autoCorrect={false} autoCapitalize="none" returnKeyType="search" accessibilityLabel={searchPlaceholder} />}
          </View>
        }
        ListEmptyComponent={<View style={s.emptyCard}>{query ? <Empty title="No matches" body={`Nothing matches “${query}”.`} icon="search" /> : empty}</View>}
        renderItem={({ item, index }) => <Cell item={item} first={index === 0} last={index === shown.length - 1} cards={cards} render={render} />}
      />
    </>
  );
}

export function Group({ children }: { children: ReactNode }) {
  const s = useStyles();
  return (
    <View style={s.group}>
      <View style={s.clip24}>{children}</View>
    </View>
  );
}

const useStyles = themed((c) => {
  return {
  page: { flex: 1 },
  content: { paddingHorizontal: LAYOUT.gutter, paddingTop: 0, paddingBottom: LAYOUT.section + LAYOUT.field },
  list: { paddingHorizontal: LAYOUT.gutter, paddingTop: 0, paddingBottom: LAYOUT.section + LAYOUT.field },
  head: { gap: LAYOUT.gutter, marginBottom: LAYOUT.stack },
  item: { backgroundColor: c.borderSubtle, paddingHorizontal: 1 },
  clip: { overflow: "hidden", backgroundColor: c.bg },
  clipFirst: { borderTopLeftRadius: 23, borderTopRightRadius: 23 },
  clipLast: { borderBottomLeftRadius: 23, borderBottomRightRadius: 23 },
  card: { marginBottom: 12 },
  first: { borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 1 },
  last: { borderBottomLeftRadius: 24, borderBottomRightRadius: 24, paddingBottom: 1 },
  emptyCard: surface(c),
  group: surface(c),
  clip24: { borderRadius: 23, overflow: "hidden" },
  };
});
