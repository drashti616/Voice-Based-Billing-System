import { create } from 'zustand';

export const useVoiceStore = create((set) => ({
  isListening: false,
  commandMode: false,       // true = processing commands, false = standby
  transcript: '',
  isFinal: false,
  intent: null,
  result: null,
  isConnected: false,
  setListening: (isListening) => set({ isListening }),
  setCommandMode: (commandMode) => set({ commandMode }),
  setTranscript: (transcript, isFinal) => set({ transcript, isFinal }),
  setIntent: (intent) => set({ intent }),
  setResult: (result) => set({ result }),
  setConnected: (isConnected) => set({ isConnected }),
  reset: () => set({
    transcript: '',
    isFinal: false,
    intent: null,
    result: null
  })
}));
