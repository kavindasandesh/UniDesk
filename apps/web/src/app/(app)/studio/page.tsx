"use client";

import { useState } from "react";
import { PDFDocument, degrees, rgb, StandardFonts } from "pdf-lib";
import JSZip from "jszip";
import { Button } from "@unidesk/ui/Button";
import { Card } from "@unidesk/ui/Card";
import { FormError } from "@unidesk/ui/FormError";
import { CameraScanner } from "@/components/app/CameraScanner";
import { PageHeroBanner } from "@/components/app/PageHeroBanner";

type StudioTool =
  | "scan"
  | "merge"
  | "split"
  | "rotate"
  | "img2pdf"
  | "pdf2img"
  | "compress"
  | "watermark";

interface StudioResult {
  id: string;
  name: string;
  size: number;
  url: string;
  note: string;
}

const TOOLS: ReadonlyArray<{ id: StudioTool; title: string; desc: string }> = [
  { id: "scan", title: "Scan document", desc: "Camera or photo → flat PDF/image" },
  { id: "merge", title: "Merge PDFs", desc: "Combine multiple PDFs in order" },
  { id: "split", title: "Split / Extract", desc: "Extract page ranges or split all pages" },
  { id: "rotate", title: "Rotate PDF", desc: "Rotate all pages 90°, 180°, or 270°" },
  { id: "img2pdf", title: "Images to PDF", desc: "Convert JPG/PNG images to A4 PDF" },
  { id: "pdf2img", title: "PDF to images", desc: "Export PDF pages as JPG or PNG" },
  { id: "compress", title: "Compress PDF", desc: "Reduce PDF size for upload" },
  { id: "watermark", title: "Watermark PDF", desc: "Add diagonal text watermark" },
];

async function openPdfWithPdfJs(bytes: Uint8Array) {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.js";
  return pdfjs.getDocument({ data: bytes.slice(0), isEvalSupported: false }).promise;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: string,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Failed to render page image."))),
      mime,
      quality,
    );
  });
}

function parseRanges(input: string, maxPages: number): number[] {
  const pages = new Set<number>();
  for (const part of input.split(",").map((s) => s.trim()).filter(Boolean)) {
    const match = /^(\d+)(?:\s*-\s*(\d+|end))?$/i.exec(part);
    if (!match) {
      throw new Error(`"${part}" is not a valid page or range (use e.g. 1-3, 5).`);
    }
    const start = Number(match[1]);
    const end = match[2]
      ? match[2].toLowerCase() === "end"
        ? maxPages
        : Number(match[2])
      : start;
    if (start < 1 || end > maxPages || start > end) {
      throw new Error(`Pages must be between 1 and ${maxPages}.`);
    }
    for (let p = start; p <= end; p++) pages.add(p - 1);
  }
  if (pages.size === 0) throw new Error("Enter at least one page.");
  return Array.from(pages).sort((a, b) => a - b);
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1_048_576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1_048_576).toFixed(2)} MB`;
}

const VALID_TOOLS = new Set<StudioTool>([
  "scan",
  "merge",
  "split",
  "rotate",
  "img2pdf",
  "pdf2img",
  "compress",
  "watermark",
]);

export default function StudioPage() {
  const [tool, setTool] = useState<StudioTool>(() => {
    if (typeof window === "undefined") return "merge";
    const param = new URLSearchParams(window.location.search).get("tool");
    return param && VALID_TOOLS.has(param as StudioTool) ? (param as StudioTool) : "merge";
  });
  const [files, setFiles] = useState<File[]>([]);
  const [outputName, setOutputName] = useState("unidesk-output");
  const [pageRange, setPageRange] = useState("1-end");
  const [rotateDeg, setRotateDeg] = useState<90 | 180 | 270>(90);
  const [imgFormat, setImgFormat] = useState<"jpeg" | "png">("jpeg");
  const [compressQuality, setCompressQuality] = useState<number>(0.72);
  const [watermarkText, setWatermarkText] = useState("CONFIDENTIAL");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<StudioResult[]>([]);

  const addResult = (blob: Blob, name: string, note: string) => {
    const url = URL.createObjectURL(blob);
    setResults((prev) => [
      { id: `${Date.now()}-${Math.random()}`, name, size: blob.size, url, note },
      ...prev,
    ]);
  };

  const handleFilesChange = (incoming: FileList | null) => {
    if (!incoming) return;
    setError(null);
    setFiles((prev) => [...prev, ...Array.from(incoming)]);
  };

  const moveFile = (idx: number, delta: -1 | 1) => {
    setFiles((prev) => {
      const target = idx + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[target]] = [copy[target]!, copy[idx]!];
      return copy;
    });
  };

  const runTool = async () => {
    if (files.length === 0) {
      setError("Choose at least one file first.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const base = outputName.trim().replace(/[^\w\- ]+/g, "") || "unidesk-output";

      if (tool === "merge") {
        const merged = await PDFDocument.create();
        for (const f of files) {
          const doc = await PDFDocument.load(await f.arrayBuffer());
          const copied = await merged.copyPages(doc, doc.getPageIndices());
          copied.forEach((p) => merged.addPage(p));
        }
        const out = await merged.save();
        addResult(
          new Blob([Uint8Array.from(out)], { type: "application/pdf" }),
          `${base}.pdf`,
          `${merged.getPageCount()} pages merged`,
        );
      } else if (tool === "split") {
        const src = await PDFDocument.load(await files[0]!.arrayBuffer());
        if (pageRange.trim().toLowerCase() === "all") {
          const zip = new JSZip();
          for (let i = 0; i < src.getPageCount(); i++) {
            const single = await PDFDocument.create();
            const [p] = await single.copyPages(src, [i]);
            single.addPage(p!);
            zip.file(`${base}-page-${i + 1}.pdf`, await single.save());
          }
          const zipBlob = await zip.generateAsync({ type: "blob" });
          addResult(zipBlob, `${base}-pages.zip`, `${src.getPageCount()} separate PDFs`);
        } else {
          const indices = parseRanges(pageRange, src.getPageCount());
          const outDoc = await PDFDocument.create();
          const copied = await outDoc.copyPages(src, indices);
          copied.forEach((p) => outDoc.addPage(p));
          const out = await outDoc.save();
          addResult(
            new Blob([Uint8Array.from(out)], { type: "application/pdf" }),
            `${base}.pdf`,
            `${indices.length} extracted page(s)`,
          );
        }
      } else if (tool === "rotate") {
        const src = await PDFDocument.load(await files[0]!.arrayBuffer());
        for (const page of src.getPages()) {
          const current = page.getRotation().angle;
          page.setRotation(degrees((current + rotateDeg) % 360));
        }
        const out = await src.save();
        addResult(
          new Blob([Uint8Array.from(out)], { type: "application/pdf" }),
          `${base}.pdf`,
          `Rotated ${rotateDeg}°`,
        );
      } else if (tool === "img2pdf") {
        const pdf = await PDFDocument.create();
        for (const f of files) {
          const bytes = new Uint8Array(await f.arrayBuffer());
          const isPng = f.type === "image/png" || /\.png$/i.test(f.name);
          const img = isPng ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
          const [pw, ph] = [595.28, 841.89];
          const margin = 36;
          const k = Math.min((pw - margin * 2) / img.width, (ph - margin * 2) / img.height);
          const w = img.width * k;
          const h = img.height * k;
          const page = pdf.addPage([pw, ph]);
          page.drawImage(img, {
            x: (pw - w) / 2,
            y: (ph - h) / 2,
            width: w,
            height: h,
          });
        }
        const out = await pdf.save();
        addResult(
          new Blob([Uint8Array.from(out)], { type: "application/pdf" }),
          `${base}.pdf`,
          `${files.length} image(s) converted`,
        );
      } else if (tool === "pdf2img") {
        const bytes = new Uint8Array(await files[0]!.arrayBuffer());
        const doc = await openPdfWithPdfJs(bytes);
        const indices =
          pageRange.trim().toLowerCase() === "all" || pageRange.trim() === "1-end"
            ? Array.from({ length: doc.numPages }, (_, i) => i)
            : parseRanges(pageRange, doc.numPages);
        const mime = imgFormat === "png" ? "image/png" : "image/jpeg";
        const ext = imgFormat === "png" ? "png" : "jpg";
        if (indices.length === 1) {
          const page = await doc.getPage(indices[0]! + 1);
          const viewport = page.getViewport({ scale: 2 });
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);
          const ctx = canvas.getContext("2d")!;
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport }).promise;
          const blob = await canvasToBlob(canvas, mime, 0.9);
          addResult(blob, `${base}-page-${indices[0]! + 1}.${ext}`, `1 page (${ext.toUpperCase()})`);
        } else {
          const zip = new JSZip();
          for (const idx of indices) {
            const page = await doc.getPage(idx + 1);
            const viewport = page.getViewport({ scale: 2 });
            const canvas = document.createElement("canvas");
            canvas.width = Math.round(viewport.width);
            canvas.height = Math.round(viewport.height);
            const ctx = canvas.getContext("2d")!;
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({ canvasContext: ctx, viewport }).promise;
            const blob = await canvasToBlob(canvas, mime, 0.9);
            zip.file(`${base}-page-${idx + 1}.${ext}`, blob);
          }
          const zipBlob = await zip.generateAsync({ type: "blob" });
          addResult(zipBlob, `${base}-images.zip`, `${indices.length} pages (${ext.toUpperCase()})`);
        }
      } else if (tool === "compress") {
        const bytes = new Uint8Array(await files[0]!.arrayBuffer());
        const doc = await openPdfWithPdfJs(bytes);
        const outPdf = await PDFDocument.create();
        for (let i = 1; i <= doc.numPages; i++) {
          const page = await doc.getPage(i);
          const baseVp = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({ scale: 1.5 });
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);
          const ctx = canvas.getContext("2d")!;
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport }).promise;
          const jpgBlob = await canvasToBlob(canvas, "image/jpeg", compressQuality);
          const jpgImg = await outPdf.embedJpg(new Uint8Array(await jpgBlob.arrayBuffer()));
          const outPage = outPdf.addPage([baseVp.width, baseVp.height]);
          outPage.drawImage(jpgImg, {
            x: 0,
            y: 0,
            width: baseVp.width,
            height: baseVp.height,
          });
        }
        const out = await outPdf.save({ useObjectStreams: true });
        addResult(
          new Blob([Uint8Array.from(out)], { type: "application/pdf" }),
          `${base}-compressed.pdf`,
          `Compressed from ${formatBytes(files[0]!.size)}`,
        );
      } else if (tool === "watermark") {
        const src = await PDFDocument.load(await files[0]!.arrayBuffer());
        const font = await src.embedFont(StandardFonts.HelveticaBold);
        const text = watermarkText.trim() || "UNIDESK";
        for (const page of src.getPages()) {
          const { width, height } = page.getSize();
          page.drawText(text, {
            x: width * 0.2,
            y: height * 0.45,
            size: 42,
            font,
            color: rgb(0.72, 0.94, 0.12),
            opacity: 0.28,
            rotate: degrees(35),
          });
        }
        const out = await src.save();
        addResult(
          new Blob([Uint8Array.from(out)], { type: "application/pdf" }),
          `${base}.pdf`,
          "Watermark applied",
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to process file.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeroBanner
        image="/images/campus-collage.jpg"
        kicker="Scan · merge · split · compress · private in your browser"
        titlePrefix="Document"
        titleBold="Studio"
        subtitle="Merge, split, rotate, watermark, and convert images to PDF directly in your browser. Files never leave your device."
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {TOOLS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTool(t.id);
              setFiles([]);
              setError(null);
            }}
            className={`min-h-[44px] rounded-[12px] border p-4 text-left transition-colors ${
              tool === t.id
                ? "border-[var(--accent)] bg-[var(--surface-2)]"
                : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--text-muted)]"
            }`}
          >
            <div className="text-[15px] font-semibold text-[var(--text)]">{t.title}</div>
            <div className="mt-1 text-[13px] text-[var(--text-muted)]">{t.desc}</div>
          </button>
        ))}
      </div>

      <Card className="space-y-4">
        <FormError message={error} />

        {tool === "scan" ? (
          <CameraScanner onResult={addResult} />
        ) : (
          <>
        <label className="flex min-h-[120px] cursor-pointer flex-col items-center justify-center rounded-[12px] border border-dashed border-[var(--border)] bg-[var(--surface-2)] p-6 text-center hover:border-[var(--accent)]">
          <input
            type="file"
            multiple={tool === "merge" || tool === "img2pdf"}
            accept={tool === "img2pdf" ? "image/png,image/jpeg,.png,.jpg,.jpeg" : "application/pdf,.pdf"}
            onChange={(e) => handleFilesChange(e.target.files)}
            className="sr-only"
          />
          <span className="text-[15px] font-medium text-[var(--text)]">
            Choose {tool === "img2pdf" ? "PNG/JPG images" : "PDF file(s)"}
          </span>
          <span className="mt-1 text-[13px] text-[var(--text-muted)]">
            Processed locally in your browser
          </span>
        </label>

        {files.length > 0 && (
          <div className="space-y-2">
            {files.map((f, idx) => (
              <div
                key={`${f.name}-${idx}`}
                className="flex items-center justify-between gap-2 rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="truncate text-[14px] font-medium text-[var(--text)]">
                    {f.name}
                  </div>
                  <div className="font-mono text-[12px] text-[var(--text-muted)]">
                    {formatBytes(f.size)}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {files.length > 1 && (
                    <>
                      <Button
                        variant="ghost"
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveFile(idx, -1)}
                      >
                        ↑
                      </Button>
                      <Button
                        variant="ghost"
                        type="button"
                        disabled={idx === files.length - 1}
                        onClick={() => moveFile(idx, 1)}
                      >
                        ↓
                      </Button>
                    </>
                  )}
                  <Button
                    variant="ghost"
                    type="button"
                    onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className="text-[13px] text-[var(--text-muted)]">Output file name</span>
            <input
              value={outputName}
              onChange={(e) => setOutputName(e.target.value)}
              className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
            />
          </label>

          {(tool === "split" || tool === "pdf2img") && (
            <label className="flex flex-col gap-1">
              <span className="text-[13px] text-[var(--text-muted)]">
                Pages (e.g. 1-3, 5 or &quot;all&quot;)
              </span>
              <input
                value={pageRange}
                onChange={(e) => setPageRange(e.target.value)}
                className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 font-mono text-[15px] text-[var(--text)]"
              />
            </label>
          )}

          {tool === "pdf2img" && (
            <label className="flex flex-col gap-1">
              <span className="text-[13px] text-[var(--text-muted)]">Image format</span>
              <select
                value={imgFormat}
                onChange={(e) => setImgFormat(e.target.value as "jpeg" | "png")}
                className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
              >
                <option value="jpeg">JPG (smaller)</option>
                <option value="png">PNG (sharper text)</option>
              </select>
            </label>
          )}

          {tool === "compress" && (
            <label className="flex flex-col gap-1">
              <span className="text-[13px] text-[var(--text-muted)]">Compression level</span>
              <select
                value={compressQuality}
                onChange={(e) => setCompressQuality(Number(e.target.value))}
                className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
              >
                <option value={0.55}>Strong (smallest file)</option>
                <option value={0.72}>Balanced (recommended)</option>
                <option value={0.85}>Light (high quality)</option>
              </select>
            </label>
          )}

          {tool === "rotate" && (
            <label className="flex flex-col gap-1">
              <span className="text-[13px] text-[var(--text-muted)]">Rotation angle</span>
              <select
                value={rotateDeg}
                onChange={(e) => setRotateDeg(Number(e.target.value) as 90 | 180 | 270)}
                className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
              >
                <option value={90}>90° clockwise</option>
                <option value={180}>180°</option>
                <option value={270}>270° clockwise</option>
              </select>
            </label>
          )}

          {tool === "watermark" && (
            <label className="flex flex-col gap-1">
              <span className="text-[13px] text-[var(--text-muted)]">Watermark text</span>
              <input
                value={watermarkText}
                onChange={(e) => setWatermarkText(e.target.value)}
                maxLength={60}
                className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 text-[15px] text-[var(--text)]"
              />
            </label>
          )}
        </div>

        <Button type="button" loading={busy} onClick={runTool}>
          Run {TOOLS.find((t) => t.id === tool)?.title}
        </Button>
          </>
        )}
      </Card>

      {results.length > 0 && (
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[18px] font-semibold text-[var(--text)]">Your files</h2>
            <Button variant="ghost" type="button" onClick={() => setResults([])}>
              Clear all
            </Button>
          </div>
          <div className="space-y-2">
            {results.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 py-2.5"
              >
                <div>
                  <div className="text-[14px] font-semibold text-[var(--text)]">{r.name}</div>
                  <div className="font-mono text-[12px] text-[var(--text-muted)]">
                    {formatBytes(r.size)} · {r.note}
                  </div>
                </div>
                <a
                  href={r.url}
                  download={r.name}
                  className="inline-flex min-h-[44px] items-center rounded-[8px] bg-[var(--accent)] px-4 text-[14px] font-semibold text-[var(--on-accent)] no-underline"
                >
                  Download
                </a>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
