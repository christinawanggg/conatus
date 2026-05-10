import { useCallback, useState } from "react";
import { View, FlatList, StyleSheet, TouchableOpacity } from "react-native";
import { Text } from "../components/Text";
import { router, useFocusEffect } from "expo-router";
import { getAllEntries } from "../db";
import { Entry } from "../db/types";
import { colors, fontSize, spacing } from "../theme";
import { EntryRow } from "../components/EntryRow";

export default function Feed() {
  const [entries, setEntries] = useState<Entry[]>([]);

  useFocusEffect(useCallback(() => {
    setEntries(getAllEntries());
  }, []));

  return (
    <View style={styles.container}>
      <FlatList
        data={entries}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <EntryRow entry={item} onDelete={() => setEntries(getAllEntries())} />}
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
  list: { padding: spacing.screen, paddingBottom: 100 },
  empty: { fontSize: fontSize.md, color: colors.textMuted, textAlign: "center", marginTop: "50%" },
  fab: { position: "absolute", bottom: 40, right: 28, width: 60, height: 60, borderRadius: 30, backgroundColor: colors.black, alignItems: "center", justifyContent: "center" },
  fabIcon: { color: colors.background, fontSize: 32, lineHeight: 36 },
});
