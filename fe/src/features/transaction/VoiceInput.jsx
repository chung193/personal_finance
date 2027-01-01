import { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { normalizeVoiceEntry } from "./voiceEntry";
export default function VoiceInput({ onQuickChange, setQuickError }) {
  const [listening, setListening] = useState(false);
  const voiceRef = useRef(null);
  useEffect(() => () => voiceRef.current?.stop(), []);

  function startVoiceInput() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setQuickError("Trình duyệt chưa hỗ trợ nhập giọng nói. Anh có thể dùng Chrome hoặc Edge bản mới.");
      return;
    }
    setQuickError("");
    const recognition = new SpeechRecognition();
    recognition.lang = "vi-VN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) onQuickChange(normalizeVoiceEntry(transcript));
    };
    recognition.onerror = () => setQuickError("Không nhận được giọng nói. Kiểm tra quyền micro rồi thử lại.");
    recognition.onend = () => setListening(false);
    voiceRef.current = recognition;
    setListening(true);
    recognition.start();
  }
  return (
    <Button
      type="button"
      variant={listening ? "destructive" : "outline"}
      size="icon"
      aria-label={listening ? "Dừng nhập giọng nói" : "Nhập bằng giọng nói"}
      title={listening ? "Dừng ghi âm" : "Nhập bằng giọng nói"}
      onClick={() => (listening ? voiceRef.current?.stop() : startVoiceInput())}
    >
      {listening ? <MicOff /> : <Mic />}
    </Button>
  );
}
