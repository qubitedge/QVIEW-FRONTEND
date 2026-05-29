import { toast } from "sonner";

export interface SttHandle {
  stop: () => void;
  syncText: (text: string) => void;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

// Duration of each audio chunk sent to Whisper (in ms)
const CHUNK_DURATION_MS = 10000; // Increased to 10s to prevent Gemini API rate limits (15 RPM)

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

export const startListening = (onTranscript: (text: string) => void): SttHandle => {
  let shouldListen = true;
  let accumulatedText = "";
  let lastSessionFinal = "";
  
  // Try to use native browser Speech Recognition first (Chrome, Edge, Safari)
  const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  
  if (SpeechRecognition) {
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event: any) => {
      if (!shouldListen) return;
      let currentInterim = "";
      
      // Rebuild the entire transcript from the current session
      let sessionFinal = "";
      for (let i = 0; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          sessionFinal += event.results[i][0].transcript + " ";
        } else {
          currentInterim += event.results[i][0].transcript;
        }
      }
      
      lastSessionFinal = sessionFinal.trim();
      const displayString = (accumulatedText + (accumulatedText && lastSessionFinal ? " " : "") + lastSessionFinal + (currentInterim ? " " + currentInterim : "")).trim();
      onTranscript(displayString);
    };

    recognition.onerror = (event: any) => {
      console.warn("SpeechRecognition error:", event.error);
      if (event.error === 'not-allowed') {
        toast.error("Microphone access denied. Please type your answers manually.");
        shouldListen = false;
      }
    };

    recognition.onend = () => {
      if (shouldListen) {
        // Commit the last session's final text before restarting
        if (lastSessionFinal) {
          accumulatedText += (accumulatedText ? " " : "") + lastSessionFinal;
          lastSessionFinal = "";
        }
        try { recognition.start(); } catch (e) {}
      }
    };

    try {
      recognition.start();
      toast.success("🎙 Voice recognition active — speak your answer", { duration: 3000 });
    } catch (e) {
      console.error("SpeechRecognition start error:", e);
    }

    return {
      stop: () => {
        shouldListen = false;
        try { recognition.stop(); } catch (e) {}
      },
      syncText: (text: string) => {
        accumulatedText = text ? text : "";
        lastSessionFinal = "";
      },
    };
  }

  // FALLBACK: Use MediaRecorder + Backend API if native STT is not supported
  let mediaStream: MediaStream | null = null;
  let currentRecorder: MediaRecorder | null = null;
  let cycleTimeout: ReturnType<typeof setTimeout> | null = null;
  const mimeType = getSupportedMimeType();

  const startCycle = (stream: MediaStream) => {
    if (!shouldListen || !stream.active) return;
    const chunks: Blob[] = [];
    let recorder: MediaRecorder;
    try {
      recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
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
      if (shouldListen && stream.active) startCycle(stream);
    };
    recorder.onerror = (e) => {
      console.error("MediaRecorder error:", e);
      if (shouldListen && stream.active) setTimeout(() => startCycle(stream), 1000);
    };
    try {
      recorder.start();
    } catch (e) { return; }
    cycleTimeout = setTimeout(() => {
      if (recorder.state === "recording") {
        try { recorder.stop(); } catch (e) {}
      }
    }, CHUNK_DURATION_MS);
  };

  navigator.mediaDevices.getUserMedia({ audio: true, video: false })
    .then((stream) => {
      mediaStream = stream;
      if (shouldListen) {
        toast.success("🎙 Voice recognition active — speak your answer", { duration: 3000 });
        startCycle(stream);
      } else {
        stream.getTracks().forEach((t) => t.stop());
      }
    })
    .catch((err) => {
      console.error("Microphone access error:", err);
      toast.warning("Could not access microphone. You can type your answers manually.");
    });

  return {
    stop: () => {
      shouldListen = false;
      if (cycleTimeout) clearTimeout(cycleTimeout);
      if (currentRecorder && currentRecorder.state !== "inactive") {
        try { currentRecorder.stop(); } catch (e) {}
      }
      if (mediaStream) mediaStream.getTracks().forEach((t) => t.stop());
    },
    syncText: (text: string) => {
      accumulatedText = text ? text : "";
    },
  };
};
