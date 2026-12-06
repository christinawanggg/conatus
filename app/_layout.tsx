import { useEffect } from "react";
import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { initDB } from "../db";
import { startBackgroundResume } from "../services/pipeline";
import { colors } from "../theme";

initDB();

export default function RootLayout() {
  useEffect(() => startBackgroundResume(), []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Stack screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerShadowVisible: false,
      }}>
        <Stack.Screen name="index" options={{ title: "conatus" }} />
        <Stack.Screen name="record" options={{ title: "record", presentation: "modal" }} />
        <Stack.Screen name="entry/[id]" options={{ title: "entry" }} />
        <Stack.Screen name="settings" options={{ title: "settings" }} />
      </Stack>
    </GestureHandlerRootView>
  );
}
