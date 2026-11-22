import { useEffect, useRef, useState } from "react";

interface Props {
  onDetected: (code: string) => void;
  onClose: () => void;
}

export default function Scanner({ onDetected, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false;

    (async () => {
      try {
        // caricato solo quando serve
        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        const reader = new BrowserMultiFormatReader();
        const controls = await reader.decodeFromVideoDevice(
          undefined,
          videoRef.current!,
          (result) => {
            if (result && !cancelled) {
              cancelled = true;
              controls.stop();
              onDetected(result.getText());
            }
          },
        );
        stop = () => controls.stop();
        if (cancelled) controls.stop();
      } catch (e) {
        setError(
          e instanceof Error && e.name === "NotAllowedError"
            ? "Accesso alla fotocamera negato."
            : "Impossibile avviare la fotocamera.",
        );
      }
    })();

    return () => {
      cancelled = true;
      stop?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="scanner">
      <video ref={videoRef} muted playsInline />
      <p>{error ?? "Inquadra il codice a barre"}</p>
      <button type="button" className="secondary" onClick={onClose}>
        Annulla
      </button>
    </div>
  );
}
