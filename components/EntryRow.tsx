import { TouchableOpacity, StyleSheet } from "react-native";
import Swipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import { Text } from "./Text";
import { router } from "expo-router";
import { Entry } from "../db/types";
import { deleteEntry } from "../db";
import { colors, fontSize } from "../theme";

export function EntryRow({ entry, onDelete }: { entry: Entry; onDelete: () => void }) {
  const snippet = (entry.polished_entry ?? entry.raw_transcript ?? "").slice(0, 100);
  const date = new Date(entry.created_at).toLocaleDateString("en-US", {
    month: "long", day: "numeric", year: "numeric",
  });

  function renderRightActions() {
    return (
      <TouchableOpacity style={styles.deleteAction} onPress={() => {
        deleteEntry(entry.id);
        onDelete();
      }}>
        <Text style={styles.deleteText}>delete</Text>
      </TouchableOpacity>
    );
  }

  return (
    <Swipeable renderRightActions={renderRightActions}>
      <TouchableOpacity style={styles.row} onPress={() => router.push(`/entry/${entry.id}`)} activeOpacity={0.7}>
        <Text style={styles.title}>
          {entry.title ?? (entry.status === "processing" ? "processing..." : entry.status === "failed" ? "couldn't process" : "untitled")}
        </Text>
        <Text style={styles.meta}>
          {date}{entry.location ? ` · ${entry.location}` : ""}{entry.tag ? ` · ${entry.tag}` : ""}
        </Text>
        {snippet ? <Text style={styles.snippet} numberOfLines={1}>{snippet}</Text> : null}
      </TouchableOpacity>
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.background },
  title: { fontSize: fontSize.lg, color: colors.text, marginBottom: 2 },
  meta: { fontSize: fontSize.xs, color: colors.textMuted, marginBottom: 4 },
  snippet: { fontSize: fontSize.sm, color: colors.textMuted },
  deleteAction: { backgroundColor: colors.danger, justifyContent: "center", alignItems: "center", width: 80 },
  deleteText: { color: colors.background, fontSize: fontSize.sm },
});
