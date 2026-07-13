import { useEffect, useRef, useState } from "react";

function getFriendlyCameraError(error) {
  if (!window.isSecureContext && !["localhost", "127.0.0.1"].includes(window.location.hostname)) {
    return "Camera access needs a secure connection. Please open this app over HTTPS or localhost and allow camera permission.";
  }
  if (error?.name === "NotAllowedError") {
    return "Camera permission was blocked. Please allow camera access in your browser and try again.";
  }
  if (error?.name === "NotFoundError") {
    return "No camera was found on this device.";
  }
  if (error?.message) {
    return error.message;
  }
  return "Could not access the camera.";
}

/**
 * Thin wrapper around html5-qrcode. Extracts the token from a scanned URL
 * of the form https://domain.com/c/<token> (or accepts a bare token string
 * for resilience) and reports it once via onDetected, then pauses to avoid
 * firing repeatedly for the same physical QR sitting in front of the camera.
 */
export default function QRScanner({ onDetected, active }) {
  const containerRef = useRef(null);
  const scannerRef = useRef(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!active) return undefined;
    let cancelled = false;
    let scannerInstance = null;

    const startScanner = async () => {
      setError(null);

      if (!navigator.mediaDevices?.getUserMedia) {
        setError("This browser does not support camera access.");
        return;
      }

      const { Html5Qrcode } = await import("html5-qrcode");
      if (cancelled || !containerRef.current) return;

      const scanner = new Html5Qrcode(containerRef.current.id);
      scannerInstance = scanner;
      scannerRef.current = scanner;

      try {
        const cameras = await Html5Qrcode.getCameras();
        const preferredCamera = cameras.find((camera) => /back|rear|environment/i.test(camera.label)) || cameras[0];
        const cameraConfig = preferredCamera?.id ? { deviceId: { exact: preferredCamera.id } } : { facingMode: "environment" };

        await scanner.start(
          cameraConfig,
          { fps: 10, qrbox: { width: 250, height: 250 } },
          (decodedText) => {
            const match = decodedText.match(/\/c\/([A-Za-z0-9_-]+)\s*$/);
            const token = match ? match[1] : decodedText.trim();
            onDetected(token);
          },
          () => {
            /* ignore per-frame decode misses, expected while aiming camera */
          },
        );
      } catch (err) {
        if (!cancelled) {
          setError(getFriendlyCameraError(err));
        }
      }
    };

    startScanner();

    return () => {
      cancelled = true;
      if (scannerInstance) {
        scannerInstance
          .stop()
          .then(() => scannerInstance.clear())
          .catch(() => {});
      }
    };
  }, [active, onDetected]);

  if (error) {
    return (
      <div className="card text-center">
        <p className="text-lg text-red-700 font-semibold">Camera unavailable</p>
        <p className="text-ink/60 mt-1">{error}</p>
        <p className="text-ink/60 mt-3">You can still enter the paper slip code below.</p>
      </div>
    );
  }

  return (
    <div className="rounded-3xl overflow-hidden border-4 border-maroon-100 aspect-square">
      <div id="qr-reader" ref={containerRef} className="w-full h-full" />
    </div>
  );
}
