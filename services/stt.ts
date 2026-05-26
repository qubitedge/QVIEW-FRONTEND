import { toast } from "sonner";

export interface SttHandle {
  stop: () => void;
  syncText: (text: string) => void;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

// Duration of each audio chunk sent to Whisper (in ms)
const CHUNK_DURATION_MS = 5000;

/**
 * Determines the best supported audio MIME type for recording.
 */
const getSupportedMimeType = (): string => {
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/ogg;codecs=opus",
    "audio/ogg",
    "audio/mp4",
  ];
  for (const type of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return "";
};

/**
 * Returns the file extension for a given MIME type.
 */
const getExtension = (mimeType: string): string => {
  if (mimeType.includes("ogg")) return "ogg";
  if (mimeType.includes("mp4")) return "mp4";
  return "webm";
};

/**
 * Sends an audio blob to the Groq Whisper backend and returns transcribed text.
 */
const transcribeBlob = async (blob: Blob, mimeType: string): Promise<string> => {
  if (blob.size < 500) return "";
  try {
    const ext = getExtension(mimeType);
    const formData = new FormData();
    formData.append("file", blob, `audio.${ext}`);

    const token = typeof window !== "undefined" ? localStorage.getItem("jwt_token") : null;
    const headers: Record<string, string> = {};
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const res = await fetch(`${API_URL}/stt/transcribe`, {
      method: "POST",
      headers,
      body: formData,
    });

    if (!res.ok) {
      console.warn("STT transcription failed:", res.status);
      return "";
    }

    const data = await res.json();
    return typeof data.text === "string" ? data.text.trim() : "";
  } catch (e) {
    console.error("STT transcription error:", e);
    return "";
  }
};

/**
 * Starts audio recording using MediaRecorder + Groq Whisper backend.
 * Records in CHUNK_DURATION_MS chunks, transcribes each, and appends to transcript.
 * No dependency on Chrome's Web Speech API or Google's servers.
 */
export const startListening = (onTranscript: (text: string) => void): SttHandle => {
  let shouldListen = true;
  let accumulatedText = "";
  let mediaStream: MediaStream | null = null;
  let currentRecorder: MediaRecorder | null = null;
  let cycleTimeout: ReturnType<typeof setTimeout> | null = null;
  const mimeType = getSupportedMimeType();

  const startCycle = (stream: MediaStream) => {
    if (!shouldListen || !stream.active) return;

    const chunks: Blob[] = [];
    let recorder: MediaRecorder;

    try {
      recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
    } catch (e) {
      console.error("MediaRecorder init error:", e);
      return;
    }

    currentRecorder = recorder;

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = async () => {
      if (!shouldListen) return;

      if (chunks.length > 0) {
        const blob = new Blob(chunks, { type: mimeType || "audio/webm" });
        let text = await transcribeBlob(blob, mimeType);
        
        if (text && shouldListen) {
          // Filter common Whisper hallucinations (often output when audio is silent)
          const lowerText = text.toLowerCase().trim();
          const hallucinations = [
            "thank you.", "thank you", "thanks for watching.", "thanks for watching",
            "okay.", "okay", "you.", "you", "i'm sorry.", "please subscribe.",
            "subscribe.", "bye.", "bye"
          ];
          
          if (!hallucinations.includes(lowerText)) {
            accumulatedText += (accumulatedText ? " " : "") + text;
            onTranscript(accumulatedText);
          }
        }
      }

      // Start the next cycle automatically
      if (shouldListen && stream.active) {
        startCycle(stream);
      }
    };

    recorder.onerror = (e) => {
      console.error("MediaRecorder error:", e);
      if (shouldListen && stream.active) {
        setTimeout(() => startCycle(stream), 1000);
      }
    };

    try {
      recorder.start();
    } catch (e) {
      console.error("MediaRecorder start error:", e);
      return;
    }

    // Stop after chunk duration to trigger transcription
    cycleTimeout = setTimeout(() => {
      if (recorder.state === "recording") {
        try {
          recorder.stop();
        } catch (e) {
          console.error("MediaRecorder stop error:", e);
        }
      }
    }, CHUNK_DURATION_MS);
  };

  // Request audio-only stream for STT
  navigator.mediaDevices
    .getUserMedia({ audio: true, video: false })
    .then((stream) => {
      mediaStream = stream;
      if (shouldListen) {
        toast.success("🎙 Voice recognition active — speak your answer", {
          duration: 3000,
        });
        startCycle(stream);
      } else {
        // Was stopped before stream was ready
        stream.getTracks().forEach((t) => t.stop());
      }
    })
    .catch((err) => {
      console.error("Microphone access error:", err);
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        toast.error("Microphone access denied. Please type your answers manually.");
      } else {
        toast.warning("Could not access microphone. You can type your answers manually.");
      }
    });

  return {
    stop: () => {
      shouldListen = false;
      if (cycleTimeout) {
        clearTimeout(cycleTimeout);
        cycleTimeout = null;
      }
      if (currentRecorder && currentRecorder.state !== "inactive") {
        try {
          currentRecorder.stop();
        } catch (e) {
          // Ignore errors on stop
        }
      }
      // Stop the audio-only stream tracks
      if (mediaStream) {
        mediaStream.getTracks().forEach((t) => t.stop());
        mediaStream = null;
      }
    },
    syncText: (text: string) => {
      accumulatedText = text ? text : "";
    },
  };
};
