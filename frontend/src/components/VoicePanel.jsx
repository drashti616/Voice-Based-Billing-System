import { useEffect, useRef, useState } from 'react';
import { socket } from '../services/socket';
import voiceService from '../services/voiceService';

const VoicePanel = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [commandMode, setCommandMode] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [status, setStatus] = useState('Disconnected');
  const [isFinal, setIsFinal] = useState(false);
  const [intent, setIntent] = useState(null);
  const [result, setResult] = useState(null);
  const [waveformData, setWaveformData] = useState([]);

  const canvasRef = useRef(null);
  const animationRef = useRef(null);
  const waveIntervalRef = useRef(null);

  // Update status based on logic
  useEffect(() => {
    if (commandMode) {
      if (!transcript) setStatus('Listening for your command...');
      else if (!isFinal) setStatus('Transcribing...');
      else setStatus('Processing intent...');
    } else {
      setStatus(isConnected ? 'Ready (Tap mic to speak)' : 'Click "Start Mic" to connect');
    }
  }, [commandMode, transcript, isFinal, isConnected]);

  // Init voice service
  useEffect(() => {
    socket.on('transcript', ({ text, isFinal }) => {
      setTranscript(text);
      setIsFinal(isFinal);
    });

    socket.on('commandModeChanged', ({ active }) => {
      setCommandMode(active);
      if (active) {
        setTranscript('');
        setIsFinal(false);
      }
    });

    socket.on('voiceResult', ({ intent, result }) => {
      setIntent(intent);
      setResult(result);
      if (result.success) setStatus('Success! Table updated.');
    });

    return () => {
      socket.off('transcript');
      socket.off('commandModeChanged');
      socket.off('voiceResult');
      voiceService.disconnect();
    };
  }, []);

  // Waveform animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { width, height } = canvas;

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      if (waveformData.length > 0) {
        ctx.lineWidth = 2;
        ctx.strokeStyle = commandMode ? '#f97316' : isConnected ? '#10b981' : '#ef4444';
        ctx.beginPath();
        const sliceWidth = width / waveformData.length;
        let x = 0;
        waveformData.forEach((val, i) => {
          const y = (val / 128.0) * height / 2;
          i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
          x += sliceWidth;
        });
        ctx.lineTo(width, height / 2);
        ctx.stroke();
      }
      animationRef.current = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(animationRef.current);
  }, [waveformData, isConnected, commandMode]);

  // Waveform data polling
  useEffect(() => {
    if (!isConnected) return;
    waveIntervalRef.current = setInterval(() => {
      setWaveformData(voiceService.getWaveformData());
    }, 50);
    return () => clearInterval(waveIntervalRef.current);
  }, [isConnected]);

  const commandModeRef = useRef(commandMode);
  useEffect(() => { commandModeRef.current = commandMode; }, [commandMode]);

  const playBeep = (freq, duration) => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + duration);
    } catch (e) { console.error('Audio beep failed', e); }
  };

  const toggleCommandMode = async () => {
    const next = !commandMode;

    if (next) {
      setTranscript('');
      setIsFinal(false);
      setIntent(null);
      setResult(null);
      playBeep(880, 0.1); // High pitch for START

      const ok = await voiceService.initialize();
      if (!ok) {
        alert('Microphone failed to connect. Please allow mic access and try again.');
        return;
      }
      
      voiceService.startRecording((audioBlob) => {
        if (commandModeRef.current && audioBlob.size > 0 && voiceService.websocket && voiceService.websocket.readyState === WebSocket.OPEN) {
          voiceService.websocket.send(audioBlob);
        }
      });
      setIsConnected(true);
    } else {
      playBeep(440, 0.1); // Lower pitch for STOP
      voiceService.stopRecording();
    }
    
    setCommandMode(next);
    socket.emit('setCommandMode', { active: next });
  };

  const getIntentText = () => {
    if (!intent) return '';
    switch (intent.action) {
      case 'start_mic':      return '🎤 Mic activated';
      case 'stop_mic':       return '🔇 Mic deactivated';
      case 'go_to_table':    return `Navigate to table ${intent.tableNumber}`;
      case 'merge_tables':   return `Merge table ${intent.tableNumber} with table ${intent.secondTableNumber}`;
      case 'unmerge_tables': return `Unmerge table ${intent.tableNumber}`;
      case 'add_items':      return `Add ${intent.items?.map(i => `${i.quantity} ${i.name}`).join(', ')} to table ${intent.tableNumber}`;
      case 'remove':         return `Remove from table ${intent.tableNumber}`;
      case 'generate_bill':  return `Generate bill for table ${intent.tableNumber}`;
      case 'print_bill':     return `Print bill for table ${intent.tableNumber}`;
      case 'clear_table':    return `Clear table ${intent.tableNumber}`;
      case 'set_customer':   return `Set customer "${intent.customerName}" for table ${intent.tableNumber}`;
      case 'set_mobile':     return `Set mobile for table ${intent.tableNumber}`;
      default:               return 'Command not recognized';
    }
  };

  const getVolume = () => {
    if (waveformData.length === 0) return 0;
    const peak = Math.max(...waveformData.map(v => Math.abs(v - 128)));
    return Math.round((peak / 128) * 100);
  };

  return (
    <div className={`bg-white rounded-2xl shadow-sm border-2 p-5 transition-all duration-300 ${
      commandMode ? 'border-orange-400 shadow-orange-100' : 'border-gray-100'
    }`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">🎙️ Voice Control</h2>
        <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold ${
          commandMode ? 'bg-orange-100 text-orange-700'
            : isConnected ? 'bg-green-100 text-green-700'
            : 'bg-red-100 text-red-600'
        }`}>
          <div className={`w-2 h-2 rounded-full ${
            commandMode ? 'bg-orange-500 animate-pulse'
              : isConnected ? 'bg-green-500'
              : 'bg-red-500'
          }`}></div>
          {commandMode ? 'Listening' : isConnected ? 'Connected' : 'Disconnected'}
        </div>
      </div>

      {/* Status Bar */}
      <div className={`mb-4 rounded-xl px-4 py-2 border flex items-center gap-3 transition-colors ${
        commandMode ? 'bg-orange-50 border-orange-200' : 'bg-gray-50 border-gray-200'
      }`}>
        <span className="text-lg">{commandMode ? '🎧' : '💤'}</span>
        <div className="flex-1 overflow-hidden">
          <p className="text-[10px] uppercase font-bold text-gray-400 tracking-wider leading-none mb-1">Live Status</p>
          <p className={`text-xs font-bold truncate ${commandMode ? 'text-orange-600' : 'text-gray-600'}`}>
            {status}
          </p>
        </div>
      </div>

      {/* Big toggle button - Now with High Visibility pulsing */}
      <div className="relative group">
        {commandMode && (
          <div className="absolute -inset-1 bg-red-500 rounded-2xl blur opacity-30 animate-pulse group-hover:opacity-50 transition duration-1000"></div>
        )}
        <button
          onClick={toggleCommandMode}
          className={`relative w-full py-4 rounded-xl font-bold text-base transition-all mb-4 flex items-center justify-center gap-3 overflow-hidden ${
            commandMode
              ? 'bg-red-600 text-white shadow-lg scale-[1.02]'
              : 'bg-orange-500 hover:bg-orange-600 text-white shadow-md'
          }`}
        >
          {commandMode ? (
            <>
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-200 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-100"></span>
              </span>
              <span>STOP RECORDING</span>
            </>
          ) : (
            <>
              <span className="text-xl">🎤</span>
              <span>START VOICE CONTROL</span>
            </>
          )}
        </button>
      </div>

      {/* Recording Indicator Banner */}
      {commandMode && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center justify-between animate-pulse">
          <div className="flex items-center gap-3">
            <div className="w-2.5 h-2.5 bg-red-600 rounded-full"></div>
            <span className="text-xs font-black text-red-600 uppercase tracking-widest">Live Mic Active</span>
          </div>
          <span className="text-[10px] font-bold text-red-400">LISTEN MODE</span>
        </div>
      )}

      {/* Waveform */}
      <div className="mb-4 bg-gray-50 rounded-xl p-3 border border-gray-200">
        <canvas ref={canvasRef} width={300} height={60} className="w-full h-16" />
      </div>

      {/* Transcript */}
      <div className="mb-3">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Heard</p>
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 min-h-[44px]">
          <p className={`text-sm ${isFinal ? 'text-orange-600 font-semibold' : 'text-gray-400 italic'}`}>
            {transcript || (commandMode ? 'Listening...' : 'Say "start mic" to begin')}
          </p>
        </div>
      </div>

      {/* Intent */}
      {intent && (
        <div className="mb-3">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Understood</p>
          <div className="bg-orange-50 border border-orange-200 rounded-xl p-3">
            <p className="text-sm text-orange-700 font-medium">{getIntentText()}</p>
          </div>
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="mb-3">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Result</p>
          <div className={`rounded-xl p-3 border ${result.success
            ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
            <p className={`text-sm font-medium ${result.success ? 'text-green-700' : 'text-red-700'}`}>
              {result.message}
            </p>
          </div>
        </div>
      )}

      {/* Debug Logs (Internal) */}
      <div className="mt-4 border-t pt-3">
        <p className="text-[10px] font-bold text-gray-400 uppercase mb-2">Internal Debug Console</p>
        <div className="bg-black/5 rounded-lg p-2 font-mono text-[9px] h-20 overflow-y-auto leading-tight text-gray-400">
          <p>[System] Dashboard v2.0 Ready</p>
          <p>[Mic] {isConnected ? 'Streaming OK' : 'Waiting for connection'}</p>
          <p>[Signal] {getVolume() > 5 ? `Volume: ${getVolume()}%` : 'SILENCE (Mic is dead)'}</p>
          {transcript && <p className="text-orange-500">[Text] "{transcript}"</p>}
          {result && <p className={result.success ? 'text-green-600' : 'text-red-500'}>[Intent] {result.message}</p>}
        </div>
      </div>

      {/* Commands reference */}
      <div className="mt-2 bg-gray-50 rounded-xl p-3 border border-gray-100">
        <p className="text-xs font-semibold text-gray-500 mb-2">Commands (EN / Hindi / Gujarati)</p>
        <div className="space-y-1 text-xs text-gray-500">
          <div className="flex gap-2"><span className="font-mono text-orange-500 w-24 shrink-0">"name is Drashti table 4"</span><span>naam Drashti table 4</span></div>
          <div className="flex gap-2"><span className="font-mono text-orange-500 w-24 shrink-0">"number 9898 table 4"</span><span>mobile number be-das-ek</span></div>
          <div className="flex gap-2"><span className="font-mono text-orange-500 w-24 shrink-0">"go to table 4"</span><span>jao / jaavo table 4</span></div>
          <div className="flex gap-2"><span className="font-mono text-orange-500 w-24 shrink-0">"merge table 4 6"</span><span>jodo / bhega karo</span></div>
          <div className="flex gap-2"><span className="font-mono text-orange-500 w-24 shrink-0">"2 butter chicken table 4"</span><span>do / be butter chicken</span></div>
          <div className="flex gap-2"><span className="font-mono text-orange-500 w-24 shrink-0">"generate bill table 4"</span><span>bill banao / bill kadho</span></div>
          <div className="flex gap-2"><span className="font-mono text-orange-500 w-24 shrink-0">"clear table 4"</span><span>saaf / khali karo</span></div>
        </div>
      </div>
    </div>
  );
};

export default VoicePanel;
