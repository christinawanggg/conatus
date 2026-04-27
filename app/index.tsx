import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { router } from "expo-router";

export default function Feed() {
  return (
    <View style={styles.container}>
      <Text style={styles.empty}>Tap + to record your first memory.</Text>
      <TouchableOpacity style={styles.fab} onPress={() => router.push("/record")}>
        <Text style={styles.fabIcon}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  empty: { fontSize: 16, color: "#888", textAlign: "center", marginTop: "50%" },
  fab: {
    position: "absolute",
    bottom: 40,
    right: 28,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#000",
    alignItems: "center",
    justifyContent: "center",
  },
  fabIcon: { color: "#fff", fontSize: 32, lineHeight: 36 },
});
