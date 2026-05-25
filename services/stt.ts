import { toast } from "sonner";

export interface SttHandle {
  stop: () => void;
  syncText: (text: string) => void;
}

export const startListening = (onTranscript: (text: string) => void): SttHandle => {
  const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

  if (!SpeechRecognition) {
    console.error('Speech recognition not supported in this browser');
    toast.error("Speech recognition is not supported in this browser. Please use Google Chrome or Edge, or type your answers manually.");
    return {
      stop: () => {},
      syncText: () => {}
    };
  }

  const recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = 'en-US';

  // This is the accumulated final transcript – shared via closure
  let finalTranscript = '';
  let shouldListen = true;

  recognition.onresult = (event: any) => {
    let interimTranscript = '';

    for (let i = event.resultIndex; i < event.results.length; ++i) {
      if (event.results[i].isFinal) {
        finalTranscript += event.results[i][0].transcript + ' ';
      } else {
        interimTranscript += event.results[i][0].transcript;
      }
    }

    // Always emit accumulated final + current interim combined
    const combined = (finalTranscript + interimTranscript).trim();
    onTranscript(combined);
  };

  const safeStart = () => {
    if (!shouldListen) return;
    try {
      recognition.start();
    } catch (e: any) {
      if (e.name === 'InvalidStateError' || (e.message && e.message.includes('already started'))) {
        // Already running, no action needed
      } else {
        console.error('Failed to start speech recognition, retrying in 500ms:', e);
        setTimeout(safeStart, 500);
      }
    }
  };

  recognition.onerror = (event: any) => {
    console.error('Speech recognition error:', event.error);
    if (event.error === 'not-allowed') {
      toast.error("Microphone access blocked for Speech Recognition. Please grant site permissions.");
    } else if (event.error === 'network') {
      // toast.error("Speech recognition connection lost. Please type your answers manually.");
      shouldListen = false;
    }
  };

  recognition.onend = () => {
    if (shouldListen) {
      setTimeout(safeStart, 100);
    }
  };

  const startTimeout = setTimeout(() => {
    safeStart();
  }, 250);

  return {
    stop: () => {
      shouldListen = false;
      clearTimeout(startTimeout);
      try {
        recognition.stop();
      } catch (e) {
        console.error('Error stopping recognition:', e);
      }
    },
    // Allows the page to update the internal final transcript when the user edits the text box manually
    syncText: (text: string) => {
      finalTranscript = text ? text + ' ' : '';
    }
  };
};
