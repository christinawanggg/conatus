import { useEffect, useState } from "react";
import { View, ScrollView, StyleSheet } from "react-native";
import { Text } from "../../components/Text";
import { useLocalSearchParams } from "expo-router";
import { getEntry } from "../../db";
import { Entry } from "../../db/types";
import { colors, spacing } from "../../theme";

export default function EntryDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [entry, setEntry] = useState<Entry | null>(null);

  useEffect(() => {
    if (id) setEntry(getEntry(id));
  }, [id]);

  if (!entry) {
    return (
      <View style={styles.container}>
        <Text style={styles.muted}>loading...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <Text style={styles.date}>
        {new Date(entry.created_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
      </Text>
      {entry.location && <Text style={styles.location}>{entry.location}</Text>}
      {entry.title && <Text style={styles.title}>{entry.title}</Text>}
      <Text style={styles.body}>{entry.polished_entry ?? entry.raw_transcript ?? "no entry yet."}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.screen },
  container: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  date: { fontSize: 13, color: colors.textMuted, marginBottom: 4 },
  location: { fontSize: 13, color: colors.textMuted, marginBottom: 16 },
  title: { fontSize: 22, fontWeight: "600", color: colors.text, marginBottom: 16 },
  body: { fontSize: 16, color: colors.text, lineHeight: 26 },
  muted: { color: colors.textMuted },
});
