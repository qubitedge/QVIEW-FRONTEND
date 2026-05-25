import { api } from './api';

export const speakText = async (text: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    try {
      // Primary: Try to use backend TTS if available
      // In a real implementation, you'd call an endpoint like api.post('/tts/speak', { text })
      // For this implementation, we'll use Web Speech API as primary since it's built-in
      
      if (!('speechSynthesis' in window)) {
        console.warn('SpeechSynthesis is not supported in this browser');
        return resolve();
      }

      const utterance = new SpeechSynthesisUtterance(text);
      
      // Optional: Select a specific voice
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        // Try to find a good English voice
        const voice = voices.find(v => v.lang.startsWith('en') && v.name.includes('Google')) || voices[0];
        utterance.voice = voice;
      }
      
      utterance.onend = () => resolve();
      utterance.onerror = (e) => reject(e);
      
      window.speechSynthesis.speak(utterance);
      
    } catch (error) {
      console.error('Error during TTS:', error);
      resolve(); // Resolve anyway so interview flow continues
    }
  });
};
