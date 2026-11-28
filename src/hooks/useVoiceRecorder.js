// src/hooks/useVoiceRecorder.js
import { useState, useRef } from 'react';

export function useVoiceRecorder(idioma = 'pt-PT') {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [erroGravacao, setErroGravacao] = useState(null);

  const isRecordingRef = useRef(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recognitionRef = useRef(null);
  const finalTranscriptRef = useRef('');
  const latestTranscriptRef = useRef('');

  const atualizarGravacao = (valor) => {
    isRecordingRef.current = valor;
    setIsRecording(valor);
  };

  const startRecording = async () => {
    if (isRecordingRef.current) return;

    setTranscript('');
    finalTranscriptRef.current = '';
    latestTranscriptRef.current = '';
    setErroGravacao(null);
    audioChunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : '';

      const mediaRecorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.start(250);

      const SpeechRecognition =
        window.SpeechRecognition || window.webkitSpeechRecognition;

      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = idioma;

        recognition.onresult = (event) => {
          let interimText = '';

          for (let i = event.resultIndex; i < event.results.length; ++i) {
            const item = event.results[i];
            if (item.isFinal) {
              finalTranscriptRef.current += ' ' + item[0].transcript.trim();
            } else {
              interimText += item[0].transcript;
            }
          }

          const textoCompleto = (finalTranscriptRef.current + ' ' + interimText).trim();
          latestTranscriptRef.current = textoCompleto;
          setTranscript(textoCompleto);
        };

        recognition.onerror = (event) => {
          console.warn('Aviso no reconhecimento de voz:', event.error);
        };

        recognition.onend = () => {
          if (isRecordingRef.current && recognitionRef.current) {
            try {
              recognitionRef.current.start();
            } catch {
              // Ignora se já estiver ativo
            }
          }
        };

        recognition.start();
        recognitionRef.current = recognition;
      } else {
        console.warn('SpeechRecognition não suportado neste navegador.');
      }

      atualizarGravacao(true);
    } catch (error) {
      console.error('Erro ao aceder ao microfone:', error);
      setErroGravacao('Não foi possível aceder ao microfone. Verifique as permissões.');
      atualizarGravacao(false);
    }
  };

  const stopRecording = () => {
    atualizarGravacao(false);

    return new Promise((resolve) => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onend = null;
          recognitionRef.current.stop();
        } catch {
          // Ignora se já estiver parado
        }
      }

      const textoFinal = (latestTranscriptRef.current || finalTranscriptRef.current || transcript).trim();

      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        const recorder = mediaRecorderRef.current;

        recorder.onstop = () => {
          const mimeType = recorder.mimeType || 'audio/webm';
          const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });

          if (recorder.stream) {
            recorder.stream.getTracks().forEach((track) => track.stop());
          }

          resolve({
            audioBlob,
            transcription: textoFinal
          });
        };

        recorder.stop();
      } else {
        resolve({
          audioBlob: new Blob([], { type: 'audio/webm' }),
          transcription: textoFinal
        });
      }
    });
  };

  return {
    isRecording,
    transcript,
    erroGravacao,
    startRecording,
    stopRecording
  };
}
