import { Text as RNText, TextProps, StyleSheet } from "react-native";

export function Text({ style, ...props }: TextProps) {
  return <RNText style={[styles.base, style as any]} {...props} />;
}

const styles = StyleSheet.create({
  // intentional: all visible text is lowercased per design
  base: { textTransform: "lowercase" },
});
