import { useEffect, useRef, useState } from "react";
import { View, StyleSheet, TouchableOpacity, Alert } from "react-native";
import { Text } from "../components/Text";
import { router } from "expo-router";
import { useAudioRecorder, RecordingPresets, AudioModule, setAudioModeAsync } from "expo-audio";
import { File } from "expo-file-system";
import { colors } from "../theme";
import { insertEntry, updateEntry, deleteEntry } from "../db";
import { transcribe } from "../services/whisper";
import { rewriteEntry } from "../services/claude";
import { getLocation } from "../services/location";

const MAX_SECONDS = 10 * 60;

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = (seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

function uuid(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export default function Record() {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingLabel, setProcessingLabel] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const elapsedRef = useRef(0);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  function startTimer() {
    elapsedRef.current = 0;
    intervalRef.current = setInterval(() => {
      elapsedRef.current += 1;
      setElapsed(elapsedRef.current);
      if (elapsedRef.current >= MAX_SECONDS) {
        stopRecording();
      }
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
    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      await recorder.record();
      setIsRecording(true);
      setElapsed(0);
      startTimer();
    } catch (e) {
      console.error("Failed to start recording:", e);
    }
  }

  async function stopRecording() {
    stopTimer();
    try {
      await recorder.stop();
    } catch (e) {
      console.error("Failed to stop recording:", e);
      setIsRecording(false);
      return;
    }

    const audioUri = recorder.uri;
    console.log("[record] audioUri:", audioUri);
    if (!audioUri) {
      console.warn("[record] no audioUri after stop");
      setIsRecording(false);
      return;
    }

    setIsRecording(false);
    setIsProcessing(true);
    setProcessingLabel("transcribing...");

    const entryId = uuid();
    const now = new Date().toISOString();
    const audioDurationMs = elapsedRef.current * 1000;

    insertEntry({ id: entryId, created_at: now, updated_at: now, audio_duration_ms: audioDurationMs });

    try {
      const [transcript, location] = await Promise.all([
        transcribe(audioUri),
        getLocation(),
      ]);

      setProcessingLabel("writing...");
      const { entry: polished_entry, title } = await rewriteEntry(transcript);

      updateEntry(entryId, {
        raw_transcript: transcript,
        polished_entry,
        title,
        updated_at: new Date().toISOString(),
        location: location?.display ?? null,
        lat: location?.lat ?? null,
        lng: location?.lng ?? null,
      });

      new File(audioUri).delete();
      router.replace(`/entry/${entryId}`);
    } catch (e: any) {
      console.error("[record] pipeline failed:", e?.message, e);
      deleteEntry(entryId);
      try { new File(audioUri).delete(); } catch {};
      Alert.alert("transcription failed", e?.message ?? "try again.");
      setIsProcessing(false);
      setProcessingLabel("");
    }
  }

  if (permissionDenied) {
    return (
      <View style={styles.container}>
        <Text style={styles.deniedText}>
          microphone access required — enable in settings.
        </Text>
      </View>
    );
  }

  const label = isProcessing ? (processingLabel || "transcribing...") : isRecording ? "recording..." : "tap to record";

  return (
    <View style={styles.container}>
      <Text style={styles.timer}>{formatTime(elapsed)}</Text>
      <TouchableOpacity
        style={[styles.button, isRecording && styles.buttonRecording]}
        onPress={handlePress}
        activeOpacity={0.8}
        disabled={isProcessing}
      >
        <View style={[styles.buttonInner, isRecording && styles.buttonInnerRecording, isProcessing && styles.buttonInnerProcessing]} />
      </TouchableOpacity>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  timer: { fontSize: 48, fontWeight: "200", letterSpacing: 2, marginBottom: 48, color: colors.text },
  button: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonRecording: { backgroundColor: colors.recordBg },
  buttonInner: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.buttonIdle },
  buttonInnerRecording: { backgroundColor: colors.recordButton },
  buttonInnerProcessing: { backgroundColor: colors.border },
  label: { marginTop: 24, fontSize: 16, color: colors.textMuted },
  deniedText: { fontSize: 16, color: colors.textMuted, textAlign: "center", paddingHorizontal: 32 },
});
