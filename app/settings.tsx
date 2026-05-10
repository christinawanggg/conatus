import { View, StyleSheet } from "react-native";
import { Text } from "../components/Text";
import { colors, fontSize, spacing } from "../theme";
import { getOpenAIKey, getAnthropicKey } from "../services/apiKeys";

export default function Settings() {
  const openAIKey = getOpenAIKey();
  const anthropicKey = getAnthropicKey();

  return (
    <View style={styles.container}>
      <Text style={styles.label}>openai api key</Text>
      <Text style={[styles.status, openAIKey && styles.statusConfigured]}>{openAIKey ? "✓ configured" : "not set"}</Text>

      <Text style={styles.label}>anthropic api key</Text>
      <Text style={[styles.status, anthropicKey && styles.statusConfigured]}>{anthropicKey ? "✓ configured" : "not set"}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.screen },
  label: { fontSize: fontSize.sm, color: colors.textMuted, marginTop: 20, marginBottom: 4 },
  status: { fontSize: fontSize.sm, color: colors.textDim },
  statusConfigured: { color: colors.accent },
});
