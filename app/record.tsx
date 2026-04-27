import { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useAudioRecorder, RecordingPresets, AudioModule } from "expo-audio";

const MAX_SECONDS = 10 * 60;

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = (seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

export default function Record() {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [isRecording, setIsRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  function startTimer() {
    intervalRef.current = setInterval(() => {
      setElapsed((prev) => {
        if (prev + 1 >= MAX_SECONDS) {
          stopRecording();
          return MAX_SECONDS;
        }
        return prev + 1;
      });
    }, 1000);
  }

  function stopTimer() {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }

  async function handlePress() {
    if (isRecording) {
      stopRecording();
    } else {
      await startRecording();
    }
  }

  async function startRecording() {
    const { granted } = await AudioModule.requestRecordingPermissionsAsync();
    if (!granted) {
      setPermissionDenied(true);
      return;
    }
    await recorder.record();
    setIsRecording(true);
    setElapsed(0);
    startTimer();
  }

  async function stopRecording() {
    stopTimer();
    await recorder.stop();
    setIsRecording(false);
    console.log("Recording saved to:", recorder.uri);
  }

  if (permissionDenied) {
    return (
      <View style={styles.container}>
        <Text style={styles.deniedText}>
          Microphone access required — enable in Settings.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.timer}>{formatTime(elapsed)}</Text>
      <TouchableOpacity
        style={[styles.button, isRecording && styles.buttonRecording]}
        onPress={handlePress}
        activeOpacity={0.8}
      >
        <View style={[styles.buttonInner, isRecording && styles.buttonInnerRecording]} />
      </TouchableOpacity>
      <Text style={styles.label}>{isRecording ? "Recording..." : "Tap to record"}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#fff" },
  timer: { fontSize: 48, fontWeight: "200", letterSpacing: 2, marginBottom: 48, color: "#111" },
  button: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#eee",
    alignItems: "center",
    justifyContent: "center",
  },
  buttonRecording: { backgroundColor: "#fee2e2" },
  buttonInner: { width: 56, height: 56, borderRadius: 28, backgroundColor: "#aaa" },
  buttonInnerRecording: { backgroundColor: "#ef4444" },
  label: { marginTop: 24, fontSize: 16, color: "#888" },
  deniedText: { fontSize: 16, color: "#888", textAlign: "center", paddingHorizontal: 32 },
});
