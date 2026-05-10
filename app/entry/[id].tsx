import { useEffect, useState } from "react";
import { View, ScrollView, StyleSheet, TouchableOpacity } from "react-native";
import { Text } from "../../components/Text";
import { useLocalSearchParams, Stack } from "expo-router";
import { getEntry, updateEntry } from "../../db";
import { Entry } from "../../db/types";
import { colors, fontSize, spacing } from "../../theme";

const TAGS: Array<"life" | "trip"> = ["life", "trip"];

function TagPills({ tag, onSelect }: { tag: string | null; onSelect: (t: "life" | "trip") => void }) {
  return (
    <View style={styles.tagRow}>
      {TAGS.map((t) => (
        <TouchableOpacity
          key={t}
          style={[styles.pill, tag === t && styles.pillActive]}
          onPress={() => onSelect(t)}
        >
          <Text style={[styles.pillText, tag === t && styles.pillTextActive]}>{t}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

export default function EntryDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [entry, setEntry] = useState<Entry | null>(null);

  useEffect(() => {
    if (id) setEntry(getEntry(id));
  }, [id]);

  function handleTagSelect(t: "life" | "trip") {
    if (!entry) return;
    updateEntry(entry.id, { tag: t });
    setEntry({ ...entry, tag: t });
  }

  if (!entry) {
    return (
      <View style={styles.container}>
        <Text style={styles.muted}>loading...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: entry.title ?? "entry" }} />
      <Text style={styles.date}>
        {new Date(entry.created_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
      </Text>
      {entry.location && <Text style={styles.location}>{entry.location}</Text>}
      <TagPills tag={entry.tag} onSelect={handleTagSelect} />
      {entry.title && <Text style={styles.title}>{entry.title}</Text>}
      <Text style={styles.body}>{entry.polished_entry ?? entry.raw_transcript ?? "no entry yet."}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.screen },
  container: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  date: { fontSize: fontSize.sm, color: colors.textMuted, marginBottom: 4 },
  location: { fontSize: fontSize.sm, color: colors.textMuted, marginBottom: 12 },
  tagRow: { flexDirection: "row", gap: 8, marginBottom: 16 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: colors.border },
  pillActive: { backgroundColor: colors.black, borderColor: colors.black },
  pillText: { fontSize: fontSize.xs, color: colors.textMuted },
  pillTextActive: { color: colors.background },
  title: { fontSize: fontSize.xl, fontWeight: "600", color: colors.text, marginBottom: 16 },
  body: { fontSize: fontSize.md, color: colors.text, lineHeight: 26 },
  muted: { color: colors.textMuted },
});
