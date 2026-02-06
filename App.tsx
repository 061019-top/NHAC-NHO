import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Bell, 
  Plus, 
  Trash2, 
  Mic, 
  Square, 
  Play, 
  Pause, 
  Clock, 
  Moon, 
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Sun,
  CloudSun,
  MessageSquare,
  X
} from 'lucide-react';

// --- Types ---

interface Reminder {
  id: string;
  hour: number;
  minute: number;
  text: string;
  audioBase64: string | null;
  isActive: boolean;
}

// --- Constants ---

const STORAGE_KEY = 'nhacnho22h_data';
const DEFAULT_REMINDER_TIME = { hour: 22, minute: 0 };
const DEFAULT_MSG = "Tới giờ đi ngủ rồi bạn eee";

// --- Helper Functions ---

const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

const formatTime = (h: number, m: number) => {
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
};

// --- Components ---

// 1. Audio Visualizer Component
const AudioVisualizer: React.FC<{ stream: MediaStream | null; isRecording: boolean }> = ({ stream, isRecording }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();
  const analyserRef = useRef<AnalyserNode>();
  const contextRef = useRef<AudioContext>();

  useEffect(() => {
    if (!stream || !isRecording || !canvasRef.current) return;

    if (!contextRef.current) {
      contextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    
    const audioContext = contextRef.current;
    const source = audioContext.createMediaStreamSource(stream);
    const analyser = audioContext.createAnalyser();
    
    analyser.fftSize = 256;
    source.connect(analyser);
    analyserRef.current = analyser;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    const canvas = canvasRef.current;
    const canvasCtx = canvas.getContext('2d');

    const draw = () => {
      if (!canvasCtx) return;
      animationRef.current = requestAnimationFrame(draw);

      analyser.getByteFrequencyData(dataArray);

      // Clear with transparent bg since parent handles color
      canvasCtx.clearRect(0, 0, canvas.width, canvas.height);

      const barWidth = (canvas.width / bufferLength) * 2.5;
      let barHeight;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        barHeight = dataArray[i] / 2;
        
        // Modern gradient visualizer
        const r = 139 + (barHeight * 2); // Violet base
        const g = 92;
        const b = 246;

        canvasCtx.fillStyle = `rgb(${r},${g},${b})`;
        canvasCtx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);

        x += barWidth + 1;
      }
    };

    draw();

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      if (contextRef.current && contextRef.current.state !== 'closed') {
        // Don't close context here to allow reuse, strictly managed by parent usually, 
        // but for this simple visualizer we just stop drawing.
      }
    };
  }, [stream, isRecording]);

  return (
    <canvas 
      ref={canvasRef} 
      width={300} 
      height={60} 
      className="w-full h-full rounded-lg"
    />
  );
};

// 2. Custom Time Picker Component
interface TimePickerProps {
  hour: number;
  setHour: (h: number) => void;
  minute: number;
  setMinute: (m: number) => void;
}

const CustomTimePicker: React.FC<TimePickerProps> = ({ hour, setHour, minute, setMinute }) => {
  const quickSelect = (h: number, m: number) => {
    setHour(h);
    setMinute(m);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-center items-end gap-3 p-4 bg-slate-900/50 rounded-2xl border border-slate-700/50 relative overflow-hidden shadow-inner">
        {/* Decorative background glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-32 bg-primary/10 blur-3xl rounded-full pointer-events-none"></div>

        {/* Hour */}
        <div className="flex flex-col items-center relative z-10">
          <input 
            type="number" 
            min={0} 
            max={23} 
            value={hour.toString().padStart(2, '0')}
            onChange={(e) => {
              const val = parseInt(e.target.value);
              if (!isNaN(val)) setHour(Math.min(23, Math.max(0, val)));
            }}
            className="w-24 h-24 text-6xl text-center bg-transparent focus:bg-white/5 rounded-2xl border-none outline-none text-white font-black tracking-tighter"
          />
          <span className="text-xs font-bold text-slate-500 mt-1 uppercase tracking-wider">Giờ</span>
        </div>
        
        <span className="text-6xl font-thin text-slate-600 mb-8 relative z-10 animate-pulse">:</span>
        
        {/* Minute */}
        <div className="flex flex-col items-center relative z-10">
          <input 
            type="number" 
            min={0} 
            max={59} 
            value={minute.toString().padStart(2, '0')}
            onChange={(e) => {
              const val = parseInt(e.target.value);
              if (!isNaN(val)) setMinute(Math.min(59, Math.max(0, val)));
            }}
            className="w-24 h-24 text-6xl text-center bg-transparent focus:bg-white/5 rounded-2xl border-none outline-none text-white font-black tracking-tighter"
          />
           <span className="text-xs font-bold text-slate-500 mt-1 uppercase tracking-wider">Phút</span>
        </div>
      </div>
      
      {/* Quick Select Chips */}
      <div className="grid grid-cols-3 gap-3">
        <button onClick={() => quickSelect(7, 0)} className="flex flex-col items-center justify-center py-3 px-2 rounded-xl bg-slate-800/50 hover:bg-slate-800 border border-slate-700/50 transition active:scale-95 group">
           <Sun size={20} className="text-orange-400 mb-1 group-hover:scale-110 transition-transform" />
           <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wide">Sáng 7:00</span>
        </button>
        <button onClick={() => quickSelect(12, 0)} className="flex flex-col items-center justify-center py-3 px-2 rounded-xl bg-slate-800/50 hover:bg-slate-800 border border-slate-700/50 transition active:scale-95 group">
           <CloudSun size={20} className="text-yellow-400 mb-1 group-hover:scale-110 transition-transform" />
           <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wide">Trưa 12:00</span>
        </button>
        <button onClick={() => quickSelect(22, 0)} className="flex flex-col items-center justify-center py-3 px-2 rounded-xl bg-gradient-to-br from-indigo-900/50 to-slate-900/50 hover:from-indigo-900 hover:to-slate-900 border border-indigo-500/30 transition active:scale-95 group">
           <Moon size={20} className="text-indigo-400 mb-1 group-hover:scale-110 transition-transform" />
           <span className="text-[10px] font-bold text-indigo-200 uppercase tracking-wide">Tối 22:00</span>
        </button>
      </div>
    </div>
  );
};

// --- Main App Component ---

const App: React.FC = () => {
  // State
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeAlert, setActiveAlert] = useState<Reminder | null>(null); // To show "Ringing" modal

  // Form State
  const [formHour, setFormHour] = useState(22);
  const [formMinute, setFormMinute] = useState(0);
  const [formText, setFormText] = useState('');
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  
  // Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [recordingStream, setRecordingStream] = useState<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  // --- Initialization ---

  useEffect(() => {
    // Load data
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setReminders(JSON.parse(saved));
      }
    } catch (e) {
      console.error("Failed to load data", e);
    }

    // Check Notification status
    if ('Notification' in window) {
      setPermission(Notification.permission);
    }

    // Cleanup audio on unmount
    return () => {
      if (recordingStream) {
        recordingStream.getTracks().forEach(track => track.stop());
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- Timer Logic (The Heart of the App) ---
  
  useEffect(() => {
    const checkTime = () => {
      const now = new Date();
      // GMT+7 adjustment isn't strictly necessary if the user's phone is set to Vietnam time, 
      // but to be safe and strictly follow "local time logic" of the device:
      const currentH = now.getHours();
      const currentM = now.getMinutes();
      const currentS = now.getSeconds();

      // Only trigger at the start of the minute (00-05 seconds) to avoid multiple triggers
      if (currentS > 5) return;

      // 1. Default Logic
      if (reminders.length === 0) {
        if (currentH === DEFAULT_REMINDER_TIME.hour && currentM === DEFAULT_REMINDER_TIME.minute) {
          triggerAlarm({
            id: 'default',
            hour: 22,
            minute: 0,
            text: DEFAULT_MSG,
            audioBase64: null,
            isActive: true
          });
        }
        return;
      }

      // 2. Custom Logic
      reminders.forEach(r => {
        if (r.isActive && r.hour === currentH && r.minute === currentM) {
          triggerAlarm(r);
        }
      });
    };

    const interval = setInterval(checkTime, 10000); // Check every 10 seconds
    return () => clearInterval(interval);
  }, [reminders]);

  // --- Handlers ---

  const requestNotificationPermission = async () => {
    if (!('Notification' in window)) return;
    const p = await Notification.requestPermission();
    setPermission(p);
  };

  const triggerAlarm = (reminder: Reminder) => {
    // If already ringing for this reminder in the last minute, skip (debounce)
    if (activeAlert) return;

    // Send Notification
    if (permission === 'granted') {
      const notif = new Notification("Nhắc nhở", {
        body: reminder.text,
        icon: 'https://picsum.photos/192/192', // Replace with real icon path
        tag: 'reminder-tag' // Prevent stacking
      });

      notif.onclick = () => {
        window.focus();
        notif.close();
        // The click will bring app to focus, which we handle below
      };
    }

    // Set Active Alert (Displays the Ringing Screen)
    setActiveAlert(reminder);
    playAudio(reminder.audioBase64);
  };

  const playAudio = (base64: string | null) => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
    }

    if (base64) {
      const audio = new Audio(base64);
      audioPlayerRef.current = audio;
      audio.play().catch(e => console.log("Autoplay prevented:", e));
    } else {
      // Default TTS logic if no audio
      const utterance = new SpeechSynthesisUtterance("Tới giờ đi ngủ rồi bạn ơi");
      utterance.lang = 'vi-VN';
      window.speechSynthesis.speak(utterance);
    }
  };

  const stopAlarm = () => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current = null;
    }
    window.speechSynthesis.cancel();
    setActiveAlert(null);
  };

  // --- Recording Logic ---

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setRecordingStream(stream);
      
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setAudioBlob(audioBlob);
        
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
        setRecordingStream(null);
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      alert("Không thể truy cập Microphone. Vui lòng kiểm tra quyền.");
      console.error(err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  // --- Data Management ---

  const saveReminder = async () => {
    if (!formText.trim()) {
      alert("Hãy nhập nội dung nhắc nhở!");
      return;
    }

    let audioStr: string | null = null;
    if (audioBlob) {
      audioStr = await blobToBase64(audioBlob);
    }

    const newReminder: Reminder = {
      id: Date.now().toString(),
      hour: formHour,
      minute: formMinute,
      text: formText,
      audioBase64: audioStr,
      isActive: true
    };

    const updatedList = [...reminders, newReminder];

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
      setReminders(updatedList);
      closeModal();
    } catch (e: any) {
      if (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED') {
        alert("Bộ nhớ đầy! Không thể lưu file ghi âm dài. Hãy thử ghi âm ngắn hơn hoặc xóa bớt nhắc nhở cũ.");
      } else {
        alert("Lỗi khi lưu dữ liệu.");
      }
    }
  };

  const deleteReminder = (id: string) => {
    const updated = reminders.filter(r => r.id !== id);
    setReminders(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  const resetApp = () => {
    if (confirm("Bạn có chắc muốn xóa toàn bộ dữ liệu?")) {
      localStorage.removeItem(STORAGE_KEY);
      setReminders([]);
      window.location.reload();
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setAudioBlob(null);
    setFormText('');
    setFormHour(22);
    setFormMinute(0);
    if (recordingStream) {
      recordingStream.getTracks().forEach(t => t.stop());
      setRecordingStream(null);
    }
  };

  // --- Render ---

  return (
    <div className="min-h-screen pb-20 bg-background text-white selection:bg-primary selection:text-white">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-md border-b border-slate-800 p-4">
        <div className="max-w-md mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Moon className="w-6 h-6 text-primary" fill="currentColor" />
            <h1 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
              Nhắc nhở
            </h1>
          </div>
          <button onClick={resetApp} className="text-slate-500 hover:text-red-400 transition">
            <RotateCcw size={20} />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-md mx-auto p-4 space-y-6">
        
        {/* Permission Alert */}
        {permission !== 'granted' && (
          <div 
            onClick={requestNotificationPermission}
            className="cursor-pointer bg-gradient-to-r from-yellow-900/40 to-yellow-800/40 border border-yellow-700/50 p-4 rounded-xl flex items-center gap-3 active:scale-95 transition-transform"
          >
            <div className="p-2 bg-yellow-600/20 rounded-full text-yellow-500">
              <Bell size={24} />
            </div>
            <div>
              <h3 className="font-bold text-yellow-400">Bật Thông Báo</h3>
              <p className="text-sm text-yellow-200/70">Nhấn để cấp quyền nhận nhắc nhở</p>
            </div>
          </div>
        )}

        {/* Empty State */}
        {reminders.length === 0 && (
          <div className="text-center py-10 opacity-50">
            <div className="w-20 h-20 bg-surface rounded-full flex items-center justify-center mx-auto mb-4">
              <Clock size={40} className="text-slate-400" />
            </div>
            <p>Chưa có nhắc nhở nào.</p>
            <p className="text-sm mt-1">Hệ thống sẽ mặc định nhắc lúc 22:00.</p>
          </div>
        )}

        {/* List */}
        <div className="space-y-4">
          {reminders.map((item) => (
            <div key={item.id} className="bg-surface p-4 rounded-2xl flex items-center justify-between border border-slate-700/50 shadow-lg group hover:border-slate-600 transition-colors">
              <div className="flex items-center gap-4 overflow-hidden">
                <div className="flex flex-col items-center justify-center bg-background w-14 h-14 rounded-xl border border-slate-700 group-hover:border-slate-500 transition-colors">
                  <span className="text-xl font-bold text-primary">{item.hour.toString().padStart(2, '0')}</span>
                  <span className="text-xs text-slate-400">{item.minute.toString().padStart(2, '0')}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate text-lg">{item.text}</p>
                  {item.audioBase64 && (
                    <div className="flex items-center gap-1 text-xs text-secondary mt-1">
                      <Mic size={10} /> <span>Có ghi âm</span>
                    </div>
                  )}
                </div>
              </div>
              <button 
                onClick={() => deleteReminder(item.id)}
                className="p-3 text-slate-500 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition"
              >
                <Trash2 size={20} />
              </button>
            </div>
          ))}
        </div>
      </main>

      {/* FAB Add Button */}
      <button 
        onClick={() => setIsModalOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-r from-secondary to-primary rounded-full shadow-lg shadow-purple-500/30 flex items-center justify-center hover:scale-110 transition-transform active:scale-90 z-20 group"
      >
        <Plus size={32} color="white" className="group-hover:rotate-90 transition-transform duration-300" />
      </button>

      {/* --- ADD MODAL --- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-md p-0 sm:p-4 animate-fade-in transition-all">
          <div className="bg-[#161f32] w-full max-w-md sm:rounded-3xl rounded-t-3xl p-6 sm:p-8 border-t sm:border border-white/10 shadow-2xl animate-slide-up sm:animate-zoom-in overflow-y-auto max-h-[95vh] relative">
            {/* Handle bar for mobile feel */}
            <div className="w-12 h-1.5 bg-slate-700 rounded-full mx-auto mb-6 sm:hidden"></div>

            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">Tạo Nhắc Nhở</h2>
              <button onClick={closeModal} className="p-2 bg-slate-800 rounded-full text-slate-400 hover:text-white transition">
                <X size={20} />
              </button>
            </div>
            
            {/* Time Picker Section */}
            <div className="mb-8">
              <CustomTimePicker 
                hour={formHour} 
                setHour={setFormHour} 
                minute={formMinute} 
                setMinute={setFormMinute} 
              />
            </div>

            {/* Inputs Container */}
            <div className="space-y-5">
              
              {/* Text Input */}
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <MessageSquare size={18} className="text-slate-500 group-focus-within:text-primary transition-colors" />
                </div>
                <input 
                  type="text" 
                  value={formText}
                  onChange={(e) => setFormText(e.target.value)}
                  placeholder="Nhập nội dung nhắc nhở..."
                  className="w-full bg-slate-900/50 border border-slate-700 rounded-2xl pl-12 pr-4 py-4 text-white placeholder-slate-500 focus:border-primary focus:ring-1 focus:ring-primary/50 outline-none transition-all"
                />
              </div>

              {/* Recording Section */}
              <div className={`p-1 rounded-2xl transition-all duration-300 ${isRecording ? 'bg-red-500/20' : 'bg-slate-800/50'}`}>
                <div className="bg-slate-900/80 rounded-xl p-4 border border-slate-700/50">
                  <div className="flex justify-between items-center mb-3">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                      <Mic size={14} /> Ghi âm giọng nói
                    </label>
                    {audioBlob && (
                      <button onClick={() => setAudioBlob(null)} className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1">
                        <Trash2 size={12} /> Xóa
                      </button>
                    )}
                  </div>
                  
                  <div className="h-16 flex items-center justify-center mb-4 bg-black/20 rounded-lg overflow-hidden relative">
                    {/* Visualizer Logic */}
                    {isRecording ? (
                        <AudioVisualizer stream={recordingStream} isRecording={isRecording} />
                    ) : audioBlob ? (
                        <div className="flex items-center gap-3 text-emerald-400">
                          <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
                            <CheckCircle2 size={16} fill="currentColor" className="text-emerald-500" />
                          </div>
                          <div className="flex flex-col">
                            <span className="text-sm font-bold">Đã lưu ghi âm</span>
                            <span className="text-[10px] opacity-70">Sẵn sàng phát</span>
                          </div>
                        </div>
                    ) : (
                        <span className="text-slate-600 text-sm font-medium">Nhấn nút bên dưới để bắt đầu</span>
                    )}
                  </div>

                  <div className="flex gap-3">
                    {!isRecording ? (
                      <button 
                        onClick={startRecording}
                        disabled={!!audioBlob}
                        className={`flex-1 py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2
                          ${audioBlob 
                            ? 'bg-slate-800 text-slate-500 cursor-not-allowed' 
                            : 'bg-slate-700 hover:bg-slate-600 text-white'
                          }`}
                      >
                        <Mic size={18} /> {audioBlob ? 'Đã có file' : 'Bắt đầu ghi'}
                      </button>
                    ) : (
                      <button 
                        onClick={stopRecording}
                        className="flex-1 py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 animate-pulse"
                      >
                        <Square size={18} fill="currentColor" /> Dừng lại
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex gap-3 mt-8">
              <button 
                onClick={closeModal}
                className="flex-1 py-4 rounded-xl font-bold text-slate-400 hover:text-white hover:bg-white/5 transition border border-transparent hover:border-white/10"
              >
                Để sau
              </button>
              <button 
                onClick={saveReminder}
                className="flex-[2] py-4 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 rounded-xl font-bold text-white shadow-lg shadow-purple-900/30 hover:shadow-purple-700/50 transition-all transform hover:-translate-y-0.5 active:scale-95"
              >
                Lưu Nhắc Nhở
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- ALARM RINGING OVERLAY --- */}
      {activeAlert && (
        <div className="fixed inset-0 z-[100] bg-[#0f172a] flex flex-col items-center justify-center p-6 animate-fade-in">
          <div className="animate-pulse-slow relative">
            <div className="absolute inset-0 bg-primary blur-3xl opacity-20 rounded-full"></div>
            <Clock size={120} className="text-white relative z-10 mb-8" />
          </div>
          
          <h1 className="text-4xl font-bold mb-2 text-center">{formatTime(activeAlert.hour, activeAlert.minute)}</h1>
          <p className="text-2xl text-slate-300 mb-12 text-center px-4">{activeAlert.text}</p>
          
          <div className="w-full max-w-xs space-y-4">
            <button 
              onClick={stopAlarm}
              className="w-full py-4 bg-gradient-to-r from-secondary to-primary rounded-2xl font-bold text-xl shadow-xl shadow-primary/30 active:scale-95 transition-transform"
            >
              Đã hiểu, tắt đi!
            </button>
            
            <p className="text-center text-slate-500 text-sm mt-4">
              Nhấn để dừng âm thanh
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;