import { View, StyleSheet, TouchableOpacity } from "react-native";
import { Text } from "../components/Text";
import { router } from "expo-router";
import { colors } from "../theme";

export default function Feed() {
  return (
    <View style={styles.container}>
      <Text style={styles.empty}>tap + to record your first memory.</Text>
      <TouchableOpacity style={styles.fab} onPress={() => router.push("/record")}>
        <Text style={styles.fabIcon}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  empty: { fontSize: 16, color: colors.textMuted, textAlign: "center", marginTop: "50%" },
  fab: {
    position: "absolute",
    bottom: 40,
    right: 28,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.black,
    alignItems: "center",
    justifyContent: "center",
  },
  fabIcon: { color: colors.background, fontSize: 32, lineHeight: 36 },
});
