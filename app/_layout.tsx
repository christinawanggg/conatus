import { useEffect } from "react";
import { Stack } from "expo-router";
import { initDB } from "../db";

export default function RootLayout() {
  useEffect(() => {
    initDB();
  }, []);

  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: "conatus" }} />
      <Stack.Screen name="record" options={{ title: "record", presentation: "modal" }} />
      <Stack.Screen name="entry/[id]" options={{ title: "entry" }} />
      <Stack.Screen name="settings" options={{ title: "settings" }} />
    </Stack>
  );
}
