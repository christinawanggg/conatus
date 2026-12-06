import { useEffect, useRef, useState } from "react";
import { View, ScrollView, StyleSheet, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform } from "react-native";
import { useHeaderHeight } from "expo-router/react-navigation";
import { Text } from "../../components/Text";
import { useLocalSearchParams, Stack } from "expo-router";
import { getEntry, updateEntry } from "../../db";
import { Entry } from "../../db/types";
import { colors, fontSize, spacing } from "../../theme";

const TAGS: ("life" | "trip")[] =["life", "trip"];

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
  const headerHeight = useHeaderHeight();
  const [entry, setEntry] = useState<Entry | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editBody, setEditBody] = useState("");

  const pendingEdits = useRef({ isEditing: false, title: "", body: "", entryId: "" });

  useEffect(() => {
    pendingEdits.current = { isEditing, title: editTitle, body: editBody, entryId: entry?.id ?? "" };
  }, [isEditing, editTitle, editBody, entry?.id]);

  useEffect(() => {
    return () => {
      const { isEditing, title, body, entryId } = pendingEdits.current;
      if (isEditing && entryId) {
        updateEntry(entryId, { title, polished_entry: body });
      }
    };
  }, []);

  useEffect(() => {
    // Synchronous SQLite read on id change; intentional, keeps pre-upgrade behavior.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (id) setEntry(getEntry(id));
  }, [id]);

  function handleTagSelect(t: "life" | "trip") {
    if (!entry) return;
    updateEntry(entry.id, { tag: t });
    setEntry({ ...entry, tag: t });
  }

  function handleEdit() {
    if (!entry) return;
    setEditTitle(entry.title ?? "");
    setEditBody(entry.polished_entry ?? "");
    setIsEditing(true);
  }

  function handleDone() {
    if (!entry) return;
    updateEntry(entry.id, { title: editTitle, polished_entry: editBody });
    setEntry({ ...entry, title: editTitle, polished_entry: editBody });
    setIsEditing(false);
  }

  if (!entry) {
    return (
      <View style={styles.container}>
        <Text style={styles.muted}>loading...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.scroll}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={headerHeight}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
      <Stack.Screen
        options={{
          title: "",
          headerBackButtonDisplayMode: "minimal",
          headerRight: () => (
            <TouchableOpacity onPress={isEditing ? handleDone : handleEdit} style={styles.headerBtn}>
              <Text style={styles.headerBtnText}>{isEditing ? "done" : "edit"}</Text>
            </TouchableOpacity>
          ),
        }}
      />
      <Text style={styles.date}>
        {new Date(entry.created_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
      </Text>
      {entry.location && <Text style={styles.location}>{entry.location}</Text>}
      <TagPills tag={entry.tag} onSelect={handleTagSelect} />
      {isEditing ? (
        <>
          <TextInput
            style={styles.titleInput}
            value={editTitle}
            onChangeText={setEditTitle}
            placeholder="title"
            placeholderTextColor={colors.textMuted}
            returnKeyType="next"
          />
          <TextInput
            style={styles.bodyInput}
            value={editBody}
            onChangeText={setEditBody}
            placeholder="entry"
            placeholderTextColor={colors.textMuted}
            multiline
            textAlignVertical="top"
          />
        </>
      ) : (
        <>
          {entry.title && <Text style={styles.title}>{entry.title}</Text>}
          <Text style={styles.body}>{entry.polished_entry ?? entry.raw_transcript ?? "no entry yet."}</Text>
        </>
      )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.screen, paddingBottom: spacing.screen + 120 },
  container: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  date: { fontSize: fontSize.sm, color: colors.textMuted, marginBottom: 4 },
  location: { fontSize: fontSize.sm, color: colors.textMuted, marginBottom: 12 },
  tagRow: { flexDirection: "row", gap: 8, marginBottom: 16 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: colors.border },
  pillActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  pillText: { fontSize: fontSize.xs, color: colors.textMuted },
  pillTextActive: { color: colors.background },
  title: { fontSize: fontSize.xl, fontWeight: "600", color: colors.textMuted, marginBottom: 16 },
  body: { fontSize: fontSize.md, color: colors.text, lineHeight: 26 },
  muted: { color: colors.textMuted },
  headerBtn: { paddingHorizontal: 4 },
  headerBtnText: { fontSize: fontSize.md, color: colors.text },
  titleInput: {
    fontSize: fontSize.xl,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 16,
    padding: 0,
    textTransform: "lowercase",
  },
  bodyInput: {
    fontSize: fontSize.md,
    color: colors.text,
    lineHeight: 26,
    padding: 0,
    minHeight: 200,
    textTransform: "lowercase",
  },
});
