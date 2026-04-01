class VoiceService {
  constructor() {
    this.mediaRecorder = null;
    this.audioContext = null;
    this.analyser = null;
    this.stream = null;
    this.microphone = null;
    this.websocket = null;
    this.isRecording = false;
    this.initialized = false;
    this.initialized = false;
  }

  async initialize() {
    if (this.initialized && this.websocket?.readyState === WebSocket.OPEN) return true;
    try {
      if (!this.stream) {
        this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        this.audioContext = new AudioContext();
        this.analyser = this.audioContext.createAnalyser();
        this.analyser.fftSize = 256;
        this.microphone = this.audioContext.createMediaStreamSource(this.stream);
        this.microphone.connect(this.analyser);
      }

      // WebSocket to backend voice stream
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const waiterId = localStorage.getItem('waiterId');
    const wsUrl = `${protocol}//${window.location.host}/voice-stream?waiterId=${waiterId}`;
      this.websocket = new WebSocket(wsUrl);

      this.websocket.onclose = () => {
        this.initialized = false;
        console.log('Voice WebSocket disconnected');
      };

      await new Promise((resolve, reject) => {
        this.websocket.onopen = resolve;
        this.websocket.onerror = reject;
      });

      this.initialized = true;
      return true;
    } catch (error) {
      console.error('Mic permission denied or error:', error);
      return false;
    }
  }

  startRecording(onData) {
    if (this.isRecording) this.stopRecording();
    if (!this.stream) return;
    
    // Pick first supported MIME type for cross-platform (iOS vs Android)
    const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') 
      ? 'audio/webm;codecs=opus' 
      : 'audio/mp4';
      
    console.log('[Voice] Using MIME type:', mimeType);
    this.isRecording = true;

    this.mediaRecorder = new MediaRecorder(this.stream, { mimeType });
    this.mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0 && onData) onData(e.data);
    };
    this.mediaRecorder.start(250); // Send larger chunks every 250ms for stability
  }

  stopRecording() {
    if (!this.isRecording) return;
    this.isRecording = false;
    this.mediaRecorder?.stop();
  }

  getWaveformData() {
    if (!this.analyser) return [];
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteTimeDomainData(data);
    return Array.from(data);
  }

  disconnect() {
    this.stopRecording();
    this.websocket?.close();
    this.microphone?.disconnect();
    this.audioContext?.close();
    this.stream?.getTracks().forEach(t => t.stop());
    this.initialized = false;
  }
}

export default new VoiceService();
