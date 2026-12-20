"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Button } from "@unidesk/ui/Button";
import { FormError } from "@unidesk/ui/FormError";
import {
  clamp01,
  DEFAULT_CORNERS,
  detectPageQuad,
  flattenScannedQuad,
  nudgeCornerWithKey,
  scannedImageToPdfBytes,
  type CornerQuad,
} from "@/lib/studio/scanner";

const CORNER_LABELS = [
  "Top-left corner",
  "Top-right corner",
  "Bottom-right corner",
  "Bottom-left corner",
] as const;

export function CameraScanner({
  onResult,
}: {
  onResult: (blob: Blob, name: string, note: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sourceCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraBlocked, setCameraBlocked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [edgeNotice, setEdgeNotice] = useState<string | null>(null);
  const [quad, setQuad] = useState<CornerQuad>(DEFAULT_CORNERS);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [outputFormat, setOutputFormat] = useState<"pdf" | "jpg" | "png">("pdf");
  const [enhance, setEnhance] = useState(true);
  const [busy, setBusy] = useState(false);

  const stopCamera = () => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        for (const track of streamRef.current.getTracks()) track.stop();
      }
    };
  }, []);

  const startCamera = async () => {
    setError(null);
    setCameraBlocked(false);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraBlocked(true);
      setError("Camera API is unavailable in this browser. Use the file picker below.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
      });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch {
      setCameraBlocked(true);
      setError("Camera access was blocked or unavailable. Use the file picker below instead.");
    }
  };

  const loadCanvasIntoEditor = (canvas: HTMLCanvasElement) => {
    sourceCanvasRef.current = canvas;
    const { corners, detected } = detectPageQuad(canvas);
    setQuad(corners);
    setEdgeNotice(
      detected
        ? "Page edges detected automatically. Drag any corner or use arrow keys to adjust."
        : "No page edges detected automatically — adjust the four corners manually by dragging or using arrow keys.",
    );
    setCapturedUrl(canvas.toDataURL("image/jpeg", 0.92));
  };

  const captureFrame = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    stopCamera();
    loadCanvasIntoEditor(canvas);
  };

  const handleFallbackFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        loadCanvasIntoEditor(canvas);
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      setError("Could not read that image file.");
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (draggingIdx === null || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clamp01((e.clientX - rect.left) / rect.width);
    const y = clamp01((e.clientY - rect.top) / rect.height);
    setQuad((prev) => {
      const next = [...prev] as CornerQuad;
      next[draggingIdx] = { x, y };
      return next;
    });
  };

  const handleCornerKeyDown = (index: 0 | 1 | 2 | 3, e: KeyboardEvent<HTMLButtonElement>) => {
    if (
      e.key === "ArrowLeft" ||
      e.key === "ArrowRight" ||
      e.key === "ArrowUp" ||
      e.key === "ArrowDown"
    ) {
      e.preventDefault();
      setQuad((prev) => nudgeCornerWithKey(prev, index, e.key, e.shiftKey));
    }
  };

  const exportScan = async () => {
    const src = sourceCanvasRef.current;
    if (!src) return;
    setBusy(true);
    setError(null);
    try {
      const flat = flattenScannedQuad(src, quad, enhance);
      const mime = outputFormat === "png" ? "image/png" : "image/jpeg";
      const blob: Blob = await new Promise((resolve, reject) => {
        flat.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("Failed to export scan."))),
          mime,
          0.9,
        );
      });

      if (outputFormat === "pdf") {
        const pdfBytes = await scannedImageToPdfBytes(
          new Uint8Array(await blob.arrayBuffer()),
          "jpg",
        );
        onResult(
          new Blob([Uint8Array.from(pdfBytes)], { type: "application/pdf" }),
          "scanned-document.pdf",
          "Scanned PDF (browser-only)",
        );
      } else {
        onResult(
          blob,
          `scanned-document.${outputFormat}`,
          `Scanned ${outputFormat.toUpperCase()}`,
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Scan export failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <FormError message={error} />
      {edgeNotice && (
        <p
          role="status"
          className="rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 py-2 text-[13px] text-[var(--text-muted)]"
        >
          {edgeNotice}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {!cameraActive ? (
          <Button type="button" onClick={startCamera}>
            Start camera
          </Button>
        ) : (
          <>
            <Button type="button" onClick={captureFrame}>
              Capture page
            </Button>
            <Button type="button" variant="secondary" onClick={stopCamera}>
              Stop camera
            </Button>
          </>
        )}

        <label className="inline-flex min-h-[44px] cursor-pointer items-center rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-4 text-[14px] font-medium text-[var(--text)] hover:border-[var(--accent)]">
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => handleFallbackFile(e.target.files?.[0])}
            className="sr-only"
          />
          <span>{cameraBlocked ? "Choose photo (fallback)" : "Upload photo instead"}</span>
        </label>
      </div>

      {cameraActive && (
        <div className="overflow-hidden rounded-[24px] border-[1.5px] border-[var(--edge)] bg-black">
          <video
            ref={videoRef}
            playsInline
            muted
            className="max-h-[420px] w-full object-contain"
          />
        </div>
      )}

      {capturedUrl && (
        <div className="space-y-4">
          <p className="text-[14px] text-[var(--text-muted)]">
            Drag the four corners or focus a corner handle and press Arrow keys (hold Shift for larger steps) to adjust page edges.
          </p>

          <div
            ref={containerRef}
            onPointerMove={handlePointerMove}
            onPointerUp={() => setDraggingIdx(null)}
            onPointerLeave={() => setDraggingIdx(null)}
            className="relative mx-auto max-w-[540px] select-none overflow-hidden rounded-[24px] border-[1.5px] border-[var(--edge)] bg-black touch-none"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={capturedUrl} alt="Captured document preview" className="block w-full h-auto" />

            <svg
              aria-hidden="true"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <polygon
                points={quad.map((p) => `${p.x * 100},${p.y * 100}`).join(" ")}
                fill="rgba(184, 240, 30, 0.14)"
                stroke="#B8F01E"
                strokeWidth="0.8"
              />
            </svg>

            {quad.map((pt, idx) => (
              <button
                key={CORNER_LABELS[idx]}
                type="button"
                aria-label={CORNER_LABELS[idx]}
                onPointerDown={(e) => {
                  e.preventDefault();
                  setDraggingIdx(idx);
                }}
                onKeyDown={(e) => handleCornerKeyDown(idx as 0 | 1 | 2 | 3, e)}
                style={{
                  left: `${pt.x * 100}%`,
                  top: `${pt.y * 100}%`,
                }}
                className="absolute h-11 w-11 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-2 border-[var(--on-accent)] bg-[var(--accent)] opacity-90 shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]"
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-[14px] text-[var(--text)]">
              <span>Output</span>
              <select
                value={outputFormat}
                onChange={(e) => setOutputFormat(e.target.value as "pdf" | "jpg" | "png")}
                className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[14px] text-[var(--text)]"
              >
                <option value="pdf">PDF document</option>
                <option value="jpg">JPG image</option>
                <option value="png">PNG image</option>
              </select>
            </label>

            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-[14px] text-[var(--text-muted)]">
              <input
                type="checkbox"
                checked={enhance}
                onChange={(e) => setEnhance(e.target.checked)}
                className="h-4 w-4 accent-[var(--accent)]"
              />
              <span>Enhance document contrast</span>
            </label>

            <Button type="button" loading={busy} onClick={exportScan}>
              Save Scan
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
