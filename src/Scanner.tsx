import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";

interface Props {
  onDetected: (code: string) => void;
  onClose: () => void;
}

type Caps = { torch?: boolean; zoom?: { min: number; max: number; step: number } };

const FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "itf"];

export default function Scanner({ onDetected, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [caps, setCaps] = useState<Caps>({});
  const [torch, setTorch] = useState(false);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    let done = false;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopZxing: (() => void) | undefined;

    const found = (code: string) => {
      if (done) return;
      done = true;
      onDetected(code);
    };

    (async () => {
      try {
        // risoluzione alta e fotocamera posteriore: i codici piccoli o curvi ne hanno bisogno
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
        });
        if (done) return;
        const track = stream.getVideoTracks()[0];
        trackRef.current = track;
        try {
          await track.applyConstraints({ advanced: [{ focusMode: "continuous" } as never] });
        } catch {
          /* non supportato */
        }
        const c = (track.getCapabilities?.() ?? {}) as Record<string, unknown>;
        const z = c.zoom as { min: number; max: number; step: number } | undefined;
        setCaps({ torch: !!c.torch, zoom: z && z.max > z.min ? z : undefined });
        if (z) setZoom(z.min);

        const video = videoRef.current!;

        // 1) lettore nativo del browser (Android/Chrome): molto più robusto di ZXing
        const BD = (window as unknown as { BarcodeDetector?: any }).BarcodeDetector;
        if (BD) {
          try {
            const supported: string[] = (await BD.getSupportedFormats?.()) ?? FORMATS;
            const detector = new BD({ formats: FORMATS.filter((f) => supported.includes(f)) });
            video.srcObject = stream;
            await video.play();
            const tick = async () => {
              if (done) return;
              try {
                const res = await detector.detect(video);
                if (res.length) return found(res[0].rawValue);
              } catch {
                /* frame non pronto */
              }
              timer = setTimeout(tick, 80);
            };
            tick();
            return;
          } catch {
            /* ripiega su ZXing */
          }
        }

        // 2) ZXing (iPhone/Safari): formati limitati + modalità "TRY_HARDER"
        const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([
          import("@zxing/browser"),
          import("@zxing/library"),
        ]);
        const hints = new Map<number, unknown>([
          [DecodeHintType.TRY_HARDER, true],
          [
            DecodeHintType.POSSIBLE_FORMATS,
            [
              BarcodeFormat.EAN_13,
              BarcodeFormat.EAN_8,
              BarcodeFormat.UPC_A,
              BarcodeFormat.UPC_E,
              BarcodeFormat.CODE_128,
              BarcodeFormat.CODE_39,
              BarcodeFormat.ITF,
            ],
          ],
        ]);
        const reader = new BrowserMultiFormatReader(hints as Map<never, never>, {
          delayBetweenScanAttempts: 60,
        });
        const controls = await reader.decodeFromStream(stream, video, (result) => {
          if (result) found(result.getText());
        });
        stopZxing = () => controls.stop();
        if (done) controls.stop();
      } catch (e) {
        setError(
          e instanceof Error && e.name === "NotAllowedError"
            ? "Accesso alla fotocamera negato."
            : "Impossibile avviare la fotocamera.",
        );
      }
    })();

    return () => {
      done = true;
      if (timer) clearTimeout(timer);
      stopZxing?.();
      stream?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function toggleTorch() {
    const next = !torch;
    try {
      await trackRef.current?.applyConstraints({ advanced: [{ torch: next } as never] });
      setTorch(next);
    } catch {
      /* ignora */
    }
  }

  async function changeZoom(v: number) {
    setZoom(v);
    try {
      await trackRef.current?.applyConstraints({ advanced: [{ zoom: v } as never] });
    } catch {
      /* ignora */
    }
  }

  return (
    <div className="scanner">
      <video ref={videoRef} muted playsInline autoPlay />
      <p>{error ?? "Inquadra il codice a barre, tenendolo a 15–25 cm e ben illuminato"}</p>
      {(caps.torch || caps.zoom) && (
        <div className="row scanner-tools">
          {caps.torch && (
            <button type="button" className="secondary" onClick={toggleTorch}>
              <Icon name="torch" size={18} /> {torch ? "Spegni luce" : "Accendi luce"}
            </button>
          )}
          {caps.zoom && (
            <input
              type="range"
              aria-label="Zoom"
              min={caps.zoom.min}
              max={caps.zoom.max}
              step={caps.zoom.step}
              value={zoom}
              onChange={(e) => changeZoom(Number(e.target.value))}
            />
          )}
        </div>
      )}
      <button type="button" className="secondary" onClick={onClose}>
        Annulla / inserisci il codice a mano
      </button>
    </div>
  );
}
