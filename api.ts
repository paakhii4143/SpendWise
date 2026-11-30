import { Platform } from "react-native";
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";

import { localParse, type Draft } from "@/src/parser";
import { todayISO } from "@/src/format";
import { uploadForm } from "@/src/utils/upload";
import type { Lang } from "@/src/store";

const BASE = process.env.EXPO_PUBLIC_BACKEND_URL;

export type ParseResult = { drafts: Draft[]; reply: string; source: "ai" | "local"; language: string };

async function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);
}

export async function transcribeAudio(uri: string, language: Lang): Promise<string> {
  const name = Platform.OS === "web" ? "recording.webm" : "recording.m4a";
  const mimeType = Platform.OS === "web" ? "audio/webm" : "audio/m4a";
  const res = await withTimeout(
    uploadForm(`${BASE}/api/transcribe`, { files: { audio: { uri, name, mimeType } }, fields: { language } }),
    45000,
  );
  if (!res.ok) throw new Error("transcribe_failed");
  const data = await res.json();
  return (data.text ?? "").trim();
}

export async function parseExpenses(text: string, language: Lang): Promise<ParseResult> {
  try {
    const res = await withTimeout(
      fetch(`${BASE}/api/parse`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, language, today: todayISO() }),
      }),
      25000,
    );
    if (!res.ok) throw new Error("parse_failed");
    const data = await res.json();
    return { drafts: data.expenses ?? [], reply: data.reply ?? "", source: "ai", language: data.language ?? "en" };
  } catch {
    const drafts = localParse(text);
    return {
      drafts,
      reply: drafts.length ? `Found ${drafts.length} expense${drafts.length > 1 ? "s" : ""}. Please review and confirm.` : "",
      source: "local",
      language: "en",
    };
  }
}

// One module-level player so only one voice ever plays at a time.
let player: AudioPlayer | null = null;

export function stopSpeaking() {
  try {
    player?.pause();
  } catch {}
}

export async function speakReply(text: string, language: string): Promise<void> {
  const res = await withTimeout(
    fetch(`${BASE}/api/tts`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, language }) }),
    20000,
  );
  if (!res.ok) throw new Error("tts_failed");
  const { url } = await res.json();
  await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false });
  if (!player) player = createAudioPlayer(null);
  const p = player;
  p.replace({ uri: `${BASE}${url}` });
  p.play();
  await new Promise<void>((resolve) => {
    const timer = setTimeout(done, 30000);
    const sub = p.addListener("playbackStatusUpdate", (s) => {
      if (s.didJustFinish) done();
    });
    function done() {
      clearTimeout(timer);
      sub.remove();
      resolve();
    }
  });
}
