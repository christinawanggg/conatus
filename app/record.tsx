import { useEffect, useRef, useState } from "react";
import { View, StyleSheet, TouchableOpacity, Alert } from "react-native";
import * as Crypto from "expo-crypto";
import { Text } from "../components/Text";
import { router } from "expo-router";
import { useAudioRecorder, RecordingPresets, AudioModule, setAudioModeAsync } from "expo-audio";
import { colors, fontSize } from "../theme";
import { insertEntry, updateEntry, getEntry } from "../db";
import { getLocation } from "../services/location";
import { onEntriesChanged, processEntry, saveRecording } from "../services/pipeline";

const MAX_SECONDS = 10 * 60;
const BUTTON_SIZE = 120;
const BUTTON_INNER_SIZE = 56;
const TIMER_FONT_SIZE = 48;
const TIMER_MARGIN_BOTTOM = 48;
const LABEL_MARGIN_TOP = 24;
const DENIED_PADDING_H = 32;

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = (seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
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

    const entryId = Crypto.randomUUID();
    const now = new Date().toISOString();
    const audioDurationMs = elapsedRef.current * 1000;

    // Save the recording and the entry first, so nothing is lost if a request
    // fails or the app is closed mid-way. The pipeline finishes it later.
    let audioPath: string;
    try {
      audioPath = saveRecording(audioUri, entryId);
    } catch (e) {
      console.warn("[record] couldn't move recording, using temp file:", e);
      audioPath = audioUri;
    }
    insertEntry({ id: entryId, created_at: now, updated_at: now, audio_duration_ms: audioDurationMs, audio_path: audioPath });

    getLocation().then((location) => {
      if (location) updateEntry(entryId, { location: location.display, lat: location.lat, lng: location.lng });
    });

    const unsubscribe = onEntriesChanged(() => {
      if (getEntry(entryId)?.raw_transcript) setProcessingLabel("writing...");
    });
    try {
      await processEntry(entryId);
      router.replace(`/entry/${entryId}`);
    } catch (e: any) {
      console.error("[record] pipeline failed:", e?.message, e);
      const failed = getEntry(entryId)?.status === "failed";
      Alert.alert(
        failed ? "couldn't process this entry" : "saved for later",
        failed
          ? e?.message ?? "something went wrong."
          : "your recording is saved. it'll finish automatically next time you open the app.",
      );
      router.back();
    } finally {
      unsubscribe();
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

  const label = isProcessing ? processingLabel : isRecording ? "recording..." : "tap to record";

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
  timer: { fontSize: TIMER_FONT_SIZE, fontWeight: "200", letterSpacing: 2, marginBottom: TIMER_MARGIN_BOTTOM, color: colors.text },
  button: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    backgroundColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonRecording: { backgroundColor: colors.recordBg },
  buttonInner: { width: BUTTON_INNER_SIZE, height: BUTTON_INNER_SIZE, borderRadius: BUTTON_INNER_SIZE / 2, backgroundColor: colors.buttonIdle },
  buttonInnerRecording: { backgroundColor: colors.accent },
  buttonInnerProcessing: { backgroundColor: colors.border },
  label: { marginTop: LABEL_MARGIN_TOP, fontSize: fontSize.md, color: colors.textMuted },
  deniedText: { fontSize: fontSize.md, color: colors.textMuted, textAlign: "center", paddingHorizontal: DENIED_PADDING_H },
});
