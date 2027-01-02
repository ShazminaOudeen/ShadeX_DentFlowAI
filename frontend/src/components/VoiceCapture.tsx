"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Loader2, Mic, Play, Square } from "lucide-react";
import type { SampleVoiceClip } from "@/lib/api";
import type { LanguageCode } from "@/lib/types";

export type VoiceState = "ready" | "listening" | "parsing" | "mapped";

const FALLBACK_SAMPLE_AUDIO: Record<string, Record<LanguageCode, string>> = {
  sample_rct_crown: {
    en: "/samples/rct_en.ogg",
    si: "/samples/rct_si.ogg",
    ta: "/samples/rct_ta.ogg",
  },
  sample_scaling_filling: {
    en: "/samples/scl_en.ogg",
    si: "/samples/scl_si.ogg",
    ta: "/samples/scl_ta.ogg",
  },
  sample_low_confidence: {
    en: "/samples/low_en.ogg",
    si: "/samples/low_si.ogg",
    ta: "/samples/low_ta.ogg",
  },
};

function toLangCode(micLang: "en-US" | "si-LK" | "ta-IN"): LanguageCode {
  if (micLang === "si-LK") return "si";
  if (micLang === "ta-IN") return "ta";
  return "en";
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface WindowWithSpeech extends Window {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
}

interface VoiceCaptureProps {
  voiceState: VoiceState;
  engineLabel?: string | null;
  findingsCount: number;
  lowConfidence: boolean;
  samples: SampleVoiceClip[];
  selectedSampleId: string;
  liveTranscript: string;
  onSelectSampleId: (id: string) => void;
  onStartVoice: () => void;
  onLiveTranscript: (text: string) => void;
  onSubmitTranscript: (text: string) => void;
  onPlaySample: (
    clip: SampleVoiceClip,
    selectedTranscript?: string,
    waitForAudio?: Promise<void>
  ) => void;
  onProceedQuote: () => void;
  /** Increment to trigger mic re-listen from Recovery Banner */
  respeakTrigger?: number;
  /** Lock voice & sample controls when viewed in Receptionist read-only mode */
  readOnly?: boolean;
}

export function VoiceCapture({
  voiceState,
  engineLabel,
  findingsCount,
  lowConfidence,
  samples,
  selectedSampleId,
  liveTranscript,
  onSelectSampleId,
  onStartVoice,
  onLiveTranscript,
  onSubmitTranscript,
  onPlaySample,
  onProceedQuote,
  respeakTrigger = 0,
  readOnly = false,
}: VoiceCaptureProps) {
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const sampleAudioRef = useRef<HTMLAudioElement | null>(null);
  const resolveSampleAudioRef = useRef<(() => void) | null>(null);
  const finalTranscriptRef = useRef("");
  const [speechSupported, setSpeechSupported] = useState(true);
  const [micNote, setMicNote] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isPlayingSample, setIsPlayingSample] = useState(false);
  const [micLang, setMicLang] = useState<"en-US" | "si-LK" | "ta-IN">("en-US");

  const stopSampleAudio = () => {
    if (sampleAudioRef.current) {
      sampleAudioRef.current.pause();
      sampleAudioRef.current.currentTime = 0;
      sampleAudioRef.current = null;
    }
    if (resolveSampleAudioRef.current) {
      const done = resolveSampleAudioRef.current;
      resolveSampleAudioRef.current = null;
      done();
    }
    setIsPlayingSample(false);
  };

  useEffect(() => {
    const win = window as WindowWithSpeech;
    setSpeechSupported(
      Boolean(win.SpeechRecognition || win.webkitSpeechRecognition)
    );
    return () => {
      recognitionRef.current?.stop();
      if (sampleAudioRef.current) {
        sampleAudioRef.current.pause();
        sampleAudioRef.current = null;
      }
      if (resolveSampleAudioRef.current) {
        resolveSampleAudioRef.current();
        resolveSampleAudioRef.current = null;
      }
    };
  }, []);

  const handlePlaySampleClick = (clip: SampleVoiceClip) => {
    if (isPlayingSample) {
      stopSampleAudio();
      return;
    }

    stopSampleAudio();
    const langCode = toLangCode(micLang);
    const audioUrl =
      clip.audio_urls?.[langCode] ?? FALLBACK_SAMPLE_AUDIO[clip.id]?.[langCode];
    const selectedTranscript = clip.transcripts?.[langCode] ?? clip.transcript;

    // Parse in parallel while audio plays, reveal words in sync with audio progress,
    // and resolve this gate when playback ends (or on Stop / error / safety timeout).
    const words = selectedTranscript.trim().split(/\s+/).filter(Boolean);
    let waitForAudio: Promise<void> | undefined;
    if (audioUrl && typeof Audio !== "undefined") {
      onLiveTranscript("");
      waitForAudio = new Promise<void>((resolve) => {
        let settled = false;
        let safetyTimer: number | null = null;
        const scheduleSafety = (ms: number) => {
          if (safetyTimer !== null) window.clearTimeout(safetyTimer);
          safetyTimer = window.setTimeout(finish, ms);
        };
        const finish = () => {
          if (settled) return;
          settled = true;
          if (safetyTimer !== null) {
            window.clearTimeout(safetyTimer);
            safetyTimer = null;
          }
          if (resolveSampleAudioRef.current === finish) {
            resolveSampleAudioRef.current = null;
          }
          sampleAudioRef.current = null;
          setIsPlayingSample(false);
          onLiveTranscript(selectedTranscript);
          resolve();
        };
        resolveSampleAudioRef.current = finish;
        scheduleSafety(15000);

        try {
          const audio = new Audio();
          audio.preload = "auto";
          audio.src = audioUrl;
          audio.onloadedmetadata = () => {
            if (Number.isFinite(audio.duration) && audio.duration > 0) {
              scheduleSafety(Math.ceil(audio.duration * 1000) + 1200);
            }
          };
          audio.ontimeupdate = () => {
            if (settled || words.length === 0) return;
            const duration =
              Number.isFinite(audio.duration) && audio.duration > 0
                ? audio.duration
                : 0;
            if (!duration) return;
            const ratio = Math.min(1, Math.max(0, audio.currentTime / duration));
            const visibleCount = Math.max(1, Math.ceil(words.length * ratio));
            onLiveTranscript(words.slice(0, visibleCount).join(" "));
          };
          audio.onended = finish;
          audio.onerror = finish;
          sampleAudioRef.current = audio;
          setIsPlayingSample(true);
          audio.load();
          void audio.play().catch(finish);
        } catch {
          finish();
        }
      });
    }

    onPlaySample(clip, selectedTranscript, waitForAudio);
  };

  const stopRecording = () => {
    recognitionRef.current?.stop();
    setIsRecording(false);
  };

  const startRecording = () => {
    stopSampleAudio();
    const win = window as WindowWithSpeech;
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      setMicNote(
        "Browser mic dictation works in Chrome/Edge. Use 'Play Sample Voice Note' for instant demo."
      );
      return;
    }

    setMicNote(null);
    finalTranscriptRef.current = "";
    onStartVoice();
    onLiveTranscript("");

    try {
      const rec = new Ctor();
      rec.lang = micLang;
      rec.continuous = true;
      rec.interimResults = true;

      rec.onresult = (event) => {
        let combined = "";
        for (let i = 0; i < event.results.length; i += 1) {
          combined += `${event.results[i][0].transcript} `;
        }
        const trimmed = combined.trim();
        finalTranscriptRef.current = trimmed;
        onLiveTranscript(trimmed);
      };

      rec.onerror = (event) => {
        setIsRecording(false);
        setMicNote(
          event.error === "not-allowed"
            ? "Microphone permission denied. Use 'Play Sample Voice Note' instead."
            : "Mic paused. Try again or click 'Play Sample Voice Note'."
        );
      };

      rec.onend = () => {
        setIsRecording(false);
        if (finalTranscriptRef.current.trim()) {
          onSubmitTranscript(finalTranscriptRef.current.trim());
        }
      };

      recognitionRef.current = rec;
      setIsRecording(true);
      rec.start();
    } catch {
      setIsRecording(false);
      setMicNote("Could not access microphone. Try 'Play Sample Voice Note'.");
    }
  };

  const lastTriggerRef = useRef(0);
  useEffect(() => {
    if (respeakTrigger > 0 && respeakTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = respeakTrigger;
      startRecording();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [respeakTrigger]);

  const activeSample =
    samples.find((s) => s.id === selectedSampleId) ?? samples[0];

  const micButtonClass = isRecording
    ? "bg-clinical-car-text hover:bg-red-800 animate-pulse"
    : voiceState === "mapped" && !lowConfidence
      ? "bg-clinical-scl-text hover:bg-teal-800"
      : "bg-brand hover:bg-brand-hover";

  const statusText = isRecording
    ? "Listening · Speak findings clearly"
    : isPlayingSample
      ? "Playing sample voice note..."
      : voiceState === "parsing"
        ? "Mapping to FDI chart..."
        : voiceState === "mapped"
        ? lowConfidence
          ? "Low confidence · Review findings"
          : `Mapped ${findingsCount} finding${findingsCount === 1 ? "" : "s"}${
              engineLabel ? ` · ${engineLabel}` : ""
            }`
        : "Voice ready · Hands-free";

  return (
    <div className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-[#0F172A] text-white">
      <div className="mx-auto max-w-[1280px] px-4 py-3">
        {/* Live transcript or mic warning bar */}
        {isRecording || micNote ? (
          <div className="mb-2.5 flex items-center justify-between gap-3 rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-xs">
            <span className="text-slate-200">
              {micNote ??
                (liveTranscript || "Listening for phrases like 'Upper right 6 deep distal caries, advise RCT'...")}
            </span>
            {isRecording ? (
              <button
                type="button"
                onClick={stopRecording}
                className="shrink-0 rounded bg-clinical-car-text px-2.5 py-1 font-medium text-white hover:bg-red-800"
              >
                Stop &amp; Map
              </button>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Left: 3-state mic + sample clip selector */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={isRecording ? stopRecording : startRecording}
              disabled={readOnly || voiceState === "parsing"}
              aria-label={
                readOnly
                  ? "Voice charting restricted to Dentist"
                  : isRecording
                    ? "Stop listening and map findings"
                    : "Start voice charting"
              }
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-white/15 text-white transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 disabled:cursor-not-allowed disabled:opacity-50 ${micButtonClass}`}
            >
              {voiceState === "parsing" ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : isRecording ? (
                <Square className="h-4 w-4 fill-current" aria-hidden="true" />
              ) : voiceState === "mapped" && !lowConfidence ? (
                <Check className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Mic className="h-5 w-5" aria-hidden="true" />
              )}
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                {isRecording || isPlayingSample ? (
                  <span
                    aria-hidden="true"
                    className="inline-flex h-4 items-end gap-[2px]"
                  >
                    {[0, 0.14, 0.28, 0.18, 0.08].map((delay, idx) => (
                      <span
                        key={idx}
                        style={{ animationDelay: `${delay}s` }}
                        className={`voice-wave-bar h-full w-[3px] rounded-full ${
                          isRecording ? "bg-red-400" : "bg-teal-400"
                        }`}
                      />
                    ))}
                  </span>
                ) : null}
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                  {statusText}
                </p>
              </div>
              {!speechSupported ? (
                <p className="text-[11px] text-amber-300">
                  Use Chrome/Edge for mic or click Sample below
                </p>
              ) : null}
            </div>

            {/* Compact EN / Sinhala / Tamil dictation language toggle */}
            <div
              role="radiogroup"
              aria-label="Microphone dictation language"
              className="inline-flex h-10 items-center rounded-md border border-slate-700 bg-slate-900 p-0.5 text-[11px] font-medium"
            >
              {(
                [
                  { code: "en-US", label: "EN", title: "English dictation" },
                  { code: "si-LK", label: "සිං", title: "Sinhala dictation (si-LK)" },
                  { code: "ta-IN", label: "த", title: "Tamil dictation (ta-IN)" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  role="radio"
                  aria-checked={micLang === opt.code}
                  title={opt.title}
                  onClick={() => {
                    stopSampleAudio();
                    setMicLang(opt.code);
                  }}
                  className={`h-full rounded px-2 transition-colors ${
                    micLang === opt.code
                      ? "bg-brand text-white"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {activeSample ? (
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="sample-clip-select" className="sr-only">
                  Choose sample voice note
                </label>
                <select
                  id="sample-clip-select"
                  value={activeSample.id}
                  disabled={readOnly}
                  onChange={(e) => {
                    stopSampleAudio();
                    onSelectSampleId(e.target.value);
                  }}
                  className="h-10 max-w-[230px] rounded-md border border-slate-700 bg-slate-900 px-2.5 text-xs text-slate-100 focus:border-teal-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {samples.map((clip) => (
                    <option key={clip.id} value={clip.id}>
                      {clip.title}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  disabled={readOnly || (voiceState === "parsing" && !isPlayingSample)}
                  onClick={() => handlePlaySampleClick(activeSample)}
                  className={`inline-flex h-10 min-h-touch items-center gap-1.5 rounded-md border px-3 text-xs font-medium text-white transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${
                    isPlayingSample
                      ? "border-teal-400 bg-teal-700 hover:bg-teal-800"
                      : "border-slate-600 bg-slate-800 hover:bg-slate-700"
                  }`}
                >
                  {isPlayingSample ? (
                    <>
                      <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      <span>Stop Sample Audio</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      <span>Play Sample Voice Note</span>
                    </>
                  )}
                </button>
              </div>
            ) : null}
          </div>

          {/* Right: Proceed to Quote */}
          <button
            type="button"
            disabled={readOnly}
            onClick={onProceedQuote}
            className="btn-primary shrink-0 border border-teal-400/20 transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span>Review Treatment Quote</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
