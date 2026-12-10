import React, { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { Camera, CameraOff } from 'lucide-react';

interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
}

interface BarcodeDetectorConstructor {
  new (options?: { formats?: string[] }): BarcodeDetectorLike;
}

interface BarcodeCameraProps {
  active: boolean;
  onDetected: (barcode: string) => void;
}

export const BarcodeCamera: React.FC<BarcodeCameraProps> = ({ active, onDetected }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const lastScanRef = useRef<{ code: string; time: number }>({ code: '', time: 0 });
  const onDetectedRef = useRef(onDetected);
  onDetectedRef.current = onDetected;

  const [status, setStatus] = useState<'idle' | 'starting' | 'running' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [engineLabel, setEngineLabel] = useState<string>('');

  useEffect(() => {
    if (!active) {
      setStatus('idle');
      return;
    }

    let cancelled = false;
    let stream: MediaStream | null = null;
    let timerId: number | null = null;
    let zxingControls: { stop: () => void } | null = null;

    const emitCode = (raw: string) => {
      const code = raw.trim();
      if (!code || /^https?:\/\//i.test(code)) return;
      const now = Date.now();
      if (lastScanRef.current.code === code && now - lastScanRef.current.time < 1800) {
        return;
      }
      lastScanRef.current = { code, time: now };
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(50);
      }
      onDetectedRef.current(code);
    };

    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus('error');
        setErrorMessage(
          'Fotocamera non disponibile su questo browser o indirizzo non sicuro (su telefono serve HTTPS).'
        );
        return;
      }

      setStatus('starting');
      setErrorMessage('');

      const NativeDetector = (
        window as unknown as { BarcodeDetector?: BarcodeDetectorConstructor }
      ).BarcodeDetector;

      if (NativeDetector) {
        try {
          const detector = new NativeDetector({
            formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128']
          });
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: 'environment' },
              width: { ideal: 1280 },
              height: { ideal: 720 }
            },
            audio: false
          });

          if (cancelled || !videoRef.current) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }

          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setEngineLabel('Motore nativo');
          setStatus('running');

          const scanLoop = async () => {
            if (cancelled || !videoRef.current) return;
            try {
              if (videoRef.current.readyState >= 2) {
                const hits = await detector.detect(videoRef.current);
                const numericHit = hits.find((h) =>
                  Boolean(h.rawValue && /^\d{8,14}$/.test(h.rawValue.trim()))
                );
                const first = numericHit ?? hits.find((h) => Boolean(h.rawValue));
                if (first?.rawValue) {
                  emitCode(first.rawValue);
                }
              }
            } catch {
              // Ignore single-frame detection errors
            }
            if (!cancelled) {
              timerId = window.setTimeout(scanLoop, 180);
            }
          };

          timerId = window.setTimeout(scanLoop, 220);
          return;
        } catch {
          // Fall back to ZXing if native detector or stream init fails
          if (stream) {
            stream.getTracks().forEach((t) => t.stop());
            stream = null;
          }
        }
      }

      try {
        if (!videoRef.current) return;
        const reader = new BrowserMultiFormatReader();
        setEngineLabel('Scanner ZXing');
        zxingControls = await reader.decodeFromConstraints(
          {
            video: {
              facingMode: { ideal: 'environment' }
            }
          },
          videoRef.current,
          (result) => {
            if (cancelled || !result) return;
            emitCode(result.getText());
          }
        );
        if (!cancelled) {
          setStatus('running');
        } else {
          zxingControls.stop();
        }
      } catch (err) {
        if (cancelled) return;
        setStatus('error');
        const msg = err instanceof Error ? err.message : '';
        if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('denied')) {
          setErrorMessage(
            'Permesso fotocamera negato. Abilitalo nelle impostazioni del browser oppure digita il codice a mano qui sotto.'
          );
        } else {
          setErrorMessage(
            'Nessuna fotocamera rilevata su questo dispositivo. Puoi comunque scrivere o testare un codice a barre qui sotto.'
          );
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
      if (zxingControls) zxingControls.stop();
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [active]);

  return (
    <div className="camera-card">
      <div className="camera-viewport">
        <video
          ref={videoRef}
          className="camera-video"
          playsInline
          muted
          autoPlay
        />

        {status === 'running' && (
          <>
            <div className="camera-reticle" aria-hidden="true">
              <div className="camera-laser" />
            </div>
            <span className="camera-engine-badge">{engineLabel}</span>
          </>
        )}

        {status === 'starting' && (
          <div className="camera-overlay">
            <Camera size={28} />
            <span>Avvio fotocamera...</span>
          </div>
        )}

        {status === 'error' && (
          <div className="camera-overlay camera-overlay--error">
            <CameraOff size={28} />
            <p>{errorMessage}</p>
          </div>
        )}
      </div>
    </div>
  );
};
