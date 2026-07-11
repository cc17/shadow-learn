import { useCallback, useEffect, useRef, useState } from "react";

export function useVoiceRecorder() {
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const discardRef = useRef(false);
  const [audioUrl, setAudioUrl] = useState("");
  const [error, setError] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const isSupported = typeof window !== "undefined" && typeof MediaRecorder !== "undefined";

  const releaseStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const clearAudio = useCallback(() => {
    setAudioUrl("");
  }, []);

  useEffect(() => () => {
    recorderRef.current?.stop();
    releaseStream();
  }, [releaseStream]);

  useEffect(() => () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
  }, [audioUrl]);

  const start = useCallback(async () => {
    if (!isSupported) {
      setError("Audio recording is not supported in this browser.");
      return false;
    }

    try {
      clearAudio();
      setError("");
      discardRef.current = false;
      chunksRef.current = [];
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      streamRef.current = stream;
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (!discardRef.current && blob.size) setAudioUrl(URL.createObjectURL(blob));
        setIsRecording(false);
        releaseStream();
      };
      recorder.start();
      setIsRecording(true);
      return true;
    } catch {
      setError("Microphone access is needed to record your shadow.");
      releaseStream();
      return false;
    }
  }, [clearAudio, isSupported, releaseStream]);

  const stop = useCallback(() => {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  }, []);

  const reset = useCallback(() => {
    discardRef.current = true;
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    releaseStream();
    clearAudio();
    setError("");
    setIsRecording(false);
  }, [clearAudio, releaseStream]);

  return { audioUrl, error, isRecording, isSupported, reset, start, stop };
}
