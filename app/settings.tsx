import { View, Text, StyleSheet } from "react-native";

export default function Settings() {
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Settings</Text>
      <Text style={styles.item}>Whisper API key</Text>
      <Text style={styles.item}>Claude API key</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff", padding: 16 },
  heading: { fontSize: 18, fontWeight: "600", marginBottom: 16 },
  item: { color: "#888", marginBottom: 8 },
});
