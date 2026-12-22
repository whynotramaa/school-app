import { useEffect, useMemo } from "react";
import { View } from "react-native";
import { DarkTheme, DefaultTheme, SplashScreen, Stack, ThemeProvider, type ErrorBoundaryProps } from "expo-router";
import { setOptions } from "expo-splash-screen";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { QueryClientProvider } from "@tanstack/react-query";
import { useOnboarded } from "~/features/auth/onboarding";
import { authClient } from "~/lib/auth";
import * as SystemUI from "expo-system-ui";
import "~/lib/appearance";
import { queryClient, useAccount } from "~/lib/query";
import { RpcError } from "~/lib/rpc";
import { forgetEverything, restoreSnapshot, startOver } from "~/lib/snapshot";
import { stackOptions } from "~/lib/navigation";
import { Button, Canvas, DialogHost, FONTS, Problem, SchemeProvider, ToastHost, useColors, useScheme } from "~/ui";

SplashScreen.preventAutoHideAsync();
setOptions({ duration: 200, fade: true });
restoreSnapshot();

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const again = () => {
    startOver();
    void retry();
  };
  return (
    <SchemeProvider>
      <Canvas>
        <View style={{ flex: 1, justifyContent: "center", padding: 20 }}>
          <Problem icon="puzzle" title="Campus hit a snag" body={error.message || "Something broke while opening this screen. Trying again usually fixes it."} actions={<Button label="Try again" icon="refresh" onPress={again} />} />
        </View>
      </Canvas>
    </SchemeProvider>
  );
}

export default function Root() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <KeyboardProvider>
          <QueryClientProvider client={queryClient}>
            <SchemeProvider>
              <Shell />
            </SchemeProvider>
          </QueryClientProvider>
        </KeyboardProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function Shell() {
  const c = useColors();
  const dark = useScheme() === "dark";
  const [fonts] = useFonts(FONTS);
  const onboarded = useOnboarded();
  const session = authClient.useSession();
  const signedIn = !!session.data;
  const account = useAccount(signedIn);
  const signedOut = !signedIn && !session.isPending && !session.error;
  const expired = account.error instanceof RpcError && account.error.status === 401;
  const foreign = signedIn && !!account.data && !account.isFetchedAfterMount && account.data.user.id !== session.data?.user.id;
  const ready = fonts && (signedIn ? !account.isPending && !foreign : !session.isPending);
  const inSchool = signedIn && !!account.data?.school;

  useEffect(() => {
    if (expired) authClient.signOut().finally(forgetEverything);
  }, [expired]);

  useEffect(() => {
    if (signedOut) forgetEverything();
  }, [signedOut]);

  useEffect(() => {
    if (foreign) startOver();
  }, [foreign]);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(c.bgCanvas);
  }, [c.bgCanvas]);

  useEffect(() => {
    if (ready) requestAnimationFrame(() => SplashScreen.hide());
  }, [ready]);

  const theme = useMemo(() => {
    const base = dark ? DarkTheme : DefaultTheme;
    return { ...base, colors: { ...base.colors, background: c.bgCanvas, card: c.bgCanvas, text: c.textPrimary, border: c.borderSubtle, primary: c.brand } };
  }, [dark, c]);

  if (!ready) return null;
  return (
    <ThemeProvider value={theme}>
      <StatusBar style={dark ? "light" : "dark"} />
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
      <DialogHost />
      <ToastHost />
    </ThemeProvider>
  );
}
