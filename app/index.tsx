import { useCallback, useState } from "react";
import { View, FlatList, StyleSheet, TouchableOpacity } from "react-native";
import { Text } from "../components/Text";
import { router, useFocusEffect } from "expo-router";
import { getAllEntries } from "../db";
import { Entry } from "../db/types";
import { colors, fontSize, spacing } from "../theme";
import { EntryRow } from "../components/EntryRow";
import { onEntriesChanged } from "../services/pipeline";

const FAB_SIZE = 60;
const FAB_BOTTOM = 40;
const FAB_RIGHT = 28;

export default function Feed() {
  const [entries, setEntries] = useState<Entry[]>([]);

  useFocusEffect(useCallback(() => {
    setEntries(getAllEntries());
    // Refresh while entries finish processing in the background.
    return onEntriesChanged(() => setEntries(getAllEntries()));
  }, []));

  const handleDelete = useCallback(() => setEntries(getAllEntries()), []);

  const renderItem = useCallback(
    ({ item }: { item: Entry }) => <EntryRow entry={item} onDelete={handleDelete} />,
    [handleDelete]
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={entries}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListEmptyComponent={<Text style={styles.empty}>tap + to record your first memory.</Text>}
        contentContainerStyle={styles.list}
      />
      <TouchableOpacity style={styles.fab} onPress={() => router.push("/record")}>
        <Text style={styles.fabIcon}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  list: { padding: spacing.screen, paddingBottom: FAB_BOTTOM + FAB_SIZE },
  empty: { fontSize: fontSize.md, color: colors.textMuted, textAlign: "center", marginTop: "50%" },
  fab: {
    position: "absolute",
    bottom: FAB_BOTTOM,
    right: FAB_RIGHT,
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  fabIcon: { color: colors.background, fontSize: 32, lineHeight: 36 },
});
