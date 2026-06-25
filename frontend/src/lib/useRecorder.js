import { useEffect, useRef, useState, useCallback } from "react";

/**
 * useRecorder — combines MediaRecorder (audio or audio+video)
 * with browser SpeechRecognition (when available, French).
 */
export function useRecorder({ video = false } = {}) {
  const [supported, setSupported] = useState(true);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState(null);
  const [audioLevel, setAudioLevel] = useState(0);
  const [blob, setBlob] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  const recognitionRef = useRef(null);
  const startTimeRef = useRef(null);
  const timerRef = useRef(null);
  const analyserRef = useRef(null);
  const audioCtxRef = useRef(null);
  const rafRef = useRef(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) setSpeechSupported(false);
      if (!navigator.mediaDevices?.getUserMedia) setSupported(false);
    }
    return () => stopAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopAll = useCallback(() => {
    try { mediaRecorderRef.current?.stop(); } catch {}
    try { recognitionRef.current?.stop(); } catch {}
    if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    if (timerRef.current) clearInterval(timerRef.current);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      try { audioCtxRef.current.close(); } catch {}
    }
  }, []);

  const start = useCallback(async () => {
    setError(null); setTranscript(""); setInterimTranscript(""); setDuration(0); setBlob(null); setPreviewUrl(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video });
      streamRef.current = stream;

      // audio level meter
      const AudioContextCls = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioContextCls();
      audioCtxRef.current = audioCtx;
      const src = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      analyserRef.current = analyser;
      const buf = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(buf);
        const avg = buf.reduce((a, b) => a + b, 0) / buf.length;
        setAudioLevel(Math.min(1, avg / 80));
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();

      // MediaRecorder
      const mime = video
        ? (MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus") ? "video/webm;codecs=vp9,opus" : "video/webm")
        : (MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : "audio/webm");
      const mr = new MediaRecorder(stream, { mimeType: mime });
      chunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        const b = new Blob(chunksRef.current, { type: mime });
        setBlob(b);
        setPreviewUrl(URL.createObjectURL(b));
      };
      mediaRecorderRef.current = mr;
      mr.start(250);

      // SpeechRecognition
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SR) {
        const reco = new SR();
        reco.continuous = true;
        reco.interimResults = true;
        reco.lang = "fr-FR";
        reco.onresult = (event) => {
          let interim = "";
          let final = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const txt = event.results[i][0].transcript;
            if (event.results[i].isFinal) final += txt + " ";
            else interim += txt;
          }
          if (final) setTranscript((t) => (t + final).trim());
          setInterimTranscript(interim);
        };
        reco.onerror = (e) => { /* ignore network errors mid-record */ };
        recognitionRef.current = reco;
        try { reco.start(); } catch {}
      }

      startTimeRef.current = Date.now();
      timerRef.current = setInterval(() => {
        setDuration((Date.now() - startTimeRef.current) / 1000);
      }, 200);
      setRecording(true);
    } catch (e) {
      setError(e.message || "Impossible d'accéder au micro / caméra");
    }
  }, [video]);

  const stop = useCallback(() => {
    setRecording(false);
    try { mediaRecorderRef.current?.stop(); } catch {}
    try { recognitionRef.current?.stop(); } catch {}
    if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    if (timerRef.current) clearInterval(timerRef.current);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setAudioLevel(0);
  }, []);

  const reset = useCallback(() => {
    stopAll();
    setRecording(false); setTranscript(""); setInterimTranscript(""); setDuration(0); setBlob(null); setPreviewUrl(null); setError(null); setAudioLevel(0);
  }, [stopAll]);

  return {
    supported, speechSupported, recording, transcript, interimTranscript,
    duration, audioLevel, error, blob, previewUrl,
    start, stop, reset,
  };
}
