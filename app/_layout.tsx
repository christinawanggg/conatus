import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: "Memoir" }} />
      <Stack.Screen name="record" options={{ title: "Record", presentation: "modal" }} />
      <Stack.Screen name="entry/[id]" options={{ title: "Entry" }} />
      <Stack.Screen name="settings" options={{ title: "Settings" }} />
    </Stack>
  );
}
