import { router, Stack } from "expo-router";
import { View } from "react-native";
import { Button, Problem } from "~/ui";

export default function NotFound() {
  return (
    <View style={{ flex: 1, justifyContent: "center", padding: 20 }}>
      <Stack.Screen options={{ headerShown: false }} />
      <Problem
        icon="search"
        code="404"
        title="This page doesn't exist"
        body="The link may be old, or the page has moved."
        actions={
          <>
            <Button label="Go to Home" icon="home" onPress={() => router.replace("/")} />
            {router.canGoBack() ? <Button label="Go back" variant="ghost" onPress={() => router.back()} /> : null}
          </>
        }
      />
    </View>
  );
}
