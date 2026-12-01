import { useEffect, useState } from "react";
import { useColorScheme, View } from "react-native";
import { DarkTheme, DefaultTheme, SplashScreen, Stack, ThemeProvider, type ErrorBoundaryProps } from "expo-router";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { QueryClientProvider } from "@tanstack/react-query";
import { loadOnboarded, useOnboarded } from "~/features/auth/onboarding";
import { authClient } from "~/lib/auth";
import * as SystemUI from "expo-system-ui";
import { initAppearance } from "~/lib/appearance";
import { queryClient, useLoad } from "~/lib/query";
import { RpcError } from "~/lib/rpc";
import { stackOptions } from "~/lib/navigation";
import { Button, Canvas, DialogHost, EASE_OUT, FONTS, Problem, ToastHost, useColors } from "~/ui";

SplashScreen.preventAutoHideAsync();

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <Canvas>
      <View style={{ flex: 1, justifyContent: "center", padding: 20 }}>
        <Problem art="plug" title="Campus hit a snag" body={error.message || "Something broke while opening this screen. Trying again usually fixes it."} actions={<Button label="Try again" icon="refresh" onPress={() => void retry()} />} />
      </View>
    </Canvas>
  );
}

export default function Root() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <KeyboardProvider>
        <QueryClientProvider client={queryClient}>
          <Shell />
        </QueryClientProvider>
        </KeyboardProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function Shell() {
  const c = useColors();
  const dark = useColorScheme() === "dark";
  const [fonts] = useFonts(FONTS);
  const [booted, setBooted] = useState(false);
  const onboarded = useOnboarded();
  const session = authClient.useSession();
  const signedIn = !!session.data;
  const account = useLoad("account.state", undefined, { enabled: signedIn });
  const expired = account.error instanceof RpcError && account.error.status === 401;
  const ready = fonts && booted && !session.isPending && (!signedIn || !account.isPending);
  const inSchool = signedIn && !!account.data?.school;

  useEffect(() => {
    Promise.all([initAppearance(), loadOnboarded()]).finally(() => setBooted(true));
  }, []);

  useEffect(() => {
    if (expired) authClient.signOut().finally(() => queryClient.clear());
  }, [expired]);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(c.bgCanvas);
  }, [c.bgCanvas]);

  useEffect(() => {
    if (fonts && booted) SplashScreen.hideAsync();
  }, [fonts, booted]);

  if (!fonts || !booted) return null;
  const base = dark ? DarkTheme : DefaultTheme;
  return (
    <ThemeProvider value={{ ...base, colors: { ...base.colors, background: c.bgCanvas, card: c.bgCanvas, text: c.textPrimary, border: c.borderSubtle, primary: c.brand } }}>
      <StatusBar style={dark ? "light" : "dark"} />
      {ready && (
        <Stack screenOptions={stackOptions(c)} screenLayout={({ route, children }) => (route.name === "app" ? children : <Canvas>{children}</Canvas>)}>
          <Stack.Protected guard={!signedIn && !onboarded}>
            <Stack.Screen name="onboarding" options={{ headerShown: false, animation: "fade" }} />
          </Stack.Protected>
          <Stack.Protected guard={!signedIn && !!onboarded}>
            <Stack.Screen name="login" options={{ headerShown: false, animation: "fade" }} />
          </Stack.Protected>
          <Stack.Protected guard={signedIn && !inSchool}>
            <Stack.Screen name="welcome" options={{ headerShown: false }} />
          </Stack.Protected>
          <Stack.Protected guard={inSchool}>
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="app" options={{ headerShown: false }} />
          </Stack.Protected>
        </Stack>
      )}
      <DialogHost />
      <ToastHost />
      <SplashOverlay ready={ready} />
    </ThemeProvider>
  );
}

function SplashOverlay({ ready }: { ready: boolean }) {
  const c = useColors();
  const reduced = useReducedMotion();
  const [gone, setGone] = useState(false);
  const opacity = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));

  useEffect(() => {
    if (!ready) return;
    const lead = reduced ? 0 : 240;
    opacity.set(withDelay(lead, withTiming(0, { duration: 400, easing: EASE_OUT })));
    const t = setTimeout(() => setGone(true), lead + 450);
    return () => clearTimeout(t);
  }, [ready, reduced, opacity]);

  if (gone) return null;
  return (
    <Animated.View pointerEvents={ready ? "none" : "auto"} style={[{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: c.bgCanvas }, style]} />
  );
}
