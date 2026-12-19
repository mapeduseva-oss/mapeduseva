import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Crop,
  Image as ImageIcon,
  Link2,
  Loader2,
  RotateCcw,
  Trash2,
  Upload,
  X,
  ZoomIn,
} from 'lucide-react';
import { uploadCmsImageWithFallback } from '../../services/storageService';
import {
  compareImageToSpec,
  cropAndResizeImageToFile,
  formatBytesCompact,
  inspectImageFile,
  inspectImageUrl,
  isSafeImageUrl,
  validateImageFile,
  type InspectedImageMeta,
  type RecommendedImageSpec,
} from '../../utils/showcaseUtils';
import type { ImageFitMode, ShowcaseImageFormat } from '../../types/academy';

export interface ShowcaseImageChangePayload {
  url: string;
  detectedWidth?: number;
  detectedHeight?: number;
  detectedBytes?: number;
  detectedFormat?: string;
  imageFit?: ImageFitMode;
  objectPosition?: string;
  focalX?: number;
  focalY?: number;
  cropZoom?: number;
}

interface ShowcaseImageUploaderProps {
  label: string;
  value: string;
  spec: RecommendedImageSpec;
  allowedFormats: ShowcaseImageFormat[];
  initialFit?: ImageFitMode;
  initialFocalX?: number;
  initialFocalY?: number;
  initialZoom?: number;
  detectedWidth?: number;
  detectedHeight?: number;
  detectedBytes?: number;
  detectedFormat?: string;
  onChange: (payload: ShowcaseImageChangePayload) => void;
  folder?: string;
  compact?: boolean;
}

export function ShowcaseImageUploader({
  label,
  value,
  spec,
  allowedFormats,
  initialFit,
  initialFocalX = 50,
  initialFocalY = 50,
  initialZoom = 1,
  detectedWidth,
  detectedHeight,
  detectedBytes,
  detectedFormat,
  onChange,
  folder = 'public/showcase',
  compact = false,
}: ShowcaseImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlDraft, setUrlDraft] = useState(value || '');

  // Live metadata detection for existing image URL
  const [liveMeta, setLiveMeta] = useState<InspectedImageMeta | null>(null);

  // Crop / Reposition Modal state
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingPreviewUrl, setPendingPreviewUrl] = useState<string | null>(null);
  const [pendingMeta, setPendingMeta] = useState<InspectedImageMeta | null>(null);
  const [cropFit, setCropFit] = useState<ImageFitMode>(initialFit || spec.displayMode || 'cover');
  const [focalX, setFocalX] = useState<number>(initialFocalX);
  const [focalY, setFocalY] = useState<number>(initialFocalY);
  const [zoom, setZoom] = useState<number>(initialZoom);
  const [outputFormat, setOutputFormat] = useState<'image/webp' | 'image/jpeg' | 'image/png'>('image/webp');
  const [draggingCrop, setDraggingCrop] = useState(false);
  const cropStageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setUrlDraft(value || '');
  }, [value]);

  useEffect(() => {
    let active = true;
    if (!value) {
      setLiveMeta(null);
      return;
    }
    inspectImageUrl(value).then((meta) => {
      if (active) setLiveMeta(meta);
    });
    return () => {
      active = false;
    };
  }, [value]);

  useEffect(() => {
    return () => {
      if (pendingPreviewUrl) {
        URL.revokeObjectURL(pendingPreviewUrl);
      }
    };
  }, [pendingPreviewUrl]);

  const effectiveWidth = liveMeta?.width ?? detectedWidth;
  const effectiveHeight = liveMeta?.height ?? detectedHeight;
  const effectiveBytes = liveMeta?.bytes ?? detectedBytes;
  const effectiveFormat = liveMeta?.format ?? detectedFormat;

  const comparison = useMemo(
    () => compareImageToSpec(effectiveWidth, effectiveHeight, spec),
    [effectiveWidth, effectiveHeight, spec]
  );

  const pendingComparison = useMemo(
    () =>
      pendingMeta
        ? compareImageToSpec(pendingMeta.width, pendingMeta.height, {
            ...spec,
            displayMode: cropFit,
          })
        : null,
    [pendingMeta, spec, cropFit]
  );

  const closeCropModal = () => {
    if (pendingPreviewUrl) {
      URL.revokeObjectURL(pendingPreviewUrl);
    }
    setPendingFile(null);
    setPendingPreviewUrl(null);
    setPendingMeta(null);
    setDraggingCrop(false);
  };

  const handleSelectedFile = async (file: File | null | undefined) => {
    if (!file) return;
    setError(null);
    setStatusMsg(null);

    const validationError = validateImageFile(file, spec.maxUploadSizeMb, allowedFormats);
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      const meta = await inspectImageFile(file);
      const previewUrl = URL.createObjectURL(file);
      setPendingFile(file);
      setPendingPreviewUrl(previewUrl);
      setPendingMeta(meta);
      setCropFit(initialFit || spec.displayMode || 'cover');
      setFocalX(50);
      setFocalY(50);
      setZoom(1);
      setOutputFormat(file.type === 'image/png' ? 'image/png' : 'image/webp');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read selected image.');
    }
  };

  const updateFocalFromPointer = (clientX: number, clientY: number) => {
    const rect = cropStageRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;
    const x = Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((clientY - rect.top) / rect.height) * 100));
    setFocalX(Math.round(x));
    setFocalY(Math.round(y));
  };

  const handleConfirmUpload = async () => {
    if (!pendingFile) return;
    setUploading(true);
    setProgress(8);
    setError(null);
    setStatusMsg(null);

    try {
      const processedFile = await cropAndResizeImageToFile(pendingFile, {
        targetWidthPx: spec.recommendedWidthPx,
        targetHeightPx: spec.recommendedHeightPx,
        fit: cropFit,
        focalX,
        focalY,
        zoom,
        outputFormat,
        quality: 0.88,
      });

      setProgress(22);
      const processedMeta = await inspectImageFile(processedFile);

      const { url, storageMode } = await uploadCmsImageWithFallback(
        folder,
        processedFile,
        (pct) => setProgress(Math.max(25, Math.min(98, pct))),
        {
          maxWidth: Math.min(1400, spec.recommendedWidthPx),
          maxHeight: Math.min(1400, spec.recommendedHeightPx),
          maxChars: 180_000,
        }
      );

      setProgress(100);
      onChange({
        url,
        detectedWidth: processedMeta.width,
        detectedHeight: processedMeta.height,
        detectedBytes: processedFile.size,
        detectedFormat: processedMeta.format,
        imageFit: cropFit,
        objectPosition: `${focalX}% ${focalY}%`,
        focalX,
        focalY,
        cropZoom: zoom,
      });

      setStatusMsg(
        storageMode === 'storage'
          ? `Uploaded ${processedMeta.width}×${processedMeta.height}px (${formatBytesCompact(processedFile.size)}) to Firebase Storage.`
          : `Saved optimized ${processedMeta.width}×${processedMeta.height}px image inline (Storage unavailable/timed out).`
      );
      closeCropModal();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed. Please try again.');
    } finally {
      setUploading(false);
      window.setTimeout(() => setProgress(0), 1200);
    }
  };

  const handleApplyUrl = () => {
    setError(null);
    const trimmed = urlDraft.trim();
    if (!trimmed) {
      onChange({ url: '', detectedWidth: undefined, detectedHeight: undefined, detectedBytes: undefined });
      setShowUrlInput(false);
      return;
    }
    const safe = isSafeImageUrl(trimmed);
    if (!safe) {
      setError('Enter a valid HTTPS/HTTP image URL or local /assets path.');
      return;
    }
    onChange({ url: safe });
    setStatusMsg('Image URL updated.');
    setShowUrlInput(false);
  };

  const handleRemove = () => {
    setError(null);
    setStatusMsg('Image removed. Save or publish changes to apply.');
    onChange({
      url: '',
      detectedWidth: undefined,
      detectedHeight: undefined,
      detectedBytes: undefined,
      detectedFormat: undefined,
    });
  };

  const statusTone =
    comparison.status === 'optimal' || comparison.status === 'good'
      ? 'text-emerald-700 dark:text-emerald-400'
      : comparison.status === 'low_resolution' || comparison.status === 'ratio_mismatch'
      ? 'text-amber-700 dark:text-amber-400'
      : 'text-slate-500 dark:text-slate-400';

  const cropAspectStyle =
    cropFit === 'auto' && pendingMeta
      ? `${pendingMeta.width} / ${pendingMeta.height}`
      : `${spec.cardWidthPx} / ${spec.cardHeightPx}`;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
          {label}
        </label>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
          Recommended{' '}
          <strong className="font-semibold text-slate-700 dark:text-slate-200">
            {spec.recommendedWidthPx} × {spec.recommendedHeightPx} px
          </strong>{' '}
          · {spec.aspectRatioLabel} · Max {spec.maxUploadSizeMb} MB · {spec.supportedFormatsLabel}
        </p>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleSelectedFile(e.dataTransfer.files?.[0]);
        }}
        className={`rounded-lg border transition-colors ${
          dragOver
            ? 'border-[#1D4ED8] bg-blue-50/70 dark:bg-blue-950/30'
            : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60'
        } ${compact ? 'p-3' : 'p-4'}`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-3.5">
          {/* Preview thumbnail */}
          <div
            className={`shrink-0 rounded-md overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 flex items-center justify-center ${
              compact ? 'w-20 h-16' : 'w-28 h-20'
            }`}
          >
            {value ? (
              <img
                src={value}
                alt={label}
                referrerPolicy="no-referrer"
                className={`w-full h-full ${
                  spec.displayMode === 'contain'
                    ? 'object-contain p-1'
                    : spec.displayMode === 'auto'
                    ? 'object-scale-down'
                    : 'object-cover'
                }`}
                style={{ objectPosition: `${initialFocalX}% ${initialFocalY}%` }}
              />
            ) : (
              <ImageIcon className="w-5 h-5 text-slate-400" />
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            {value ? (
              <div className="space-y-0.5">
                <p className="text-xs font-medium text-slate-700 dark:text-slate-200 tabular-nums">
                  {effectiveWidth && effectiveHeight
                    ? `Current: ${effectiveWidth} × ${effectiveHeight} px`
                    : 'Current image loaded'}
                  {effectiveFormat ? ` · ${effectiveFormat}` : ''}
                  {effectiveBytes ? ` · ${formatBytesCompact(effectiveBytes)}` : ''}
                </p>
                <p className={`text-[11px] flex items-start gap-1.5 ${statusTone}`}>
                  {comparison.status === 'optimal' || comparison.status === 'good' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  )}
                  <span>
                    <strong>{comparison.label}:</strong> {comparison.message}
                  </span>
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Drop an image here or upload from your device. Display mode:{' '}
                <strong className="capitalize font-semibold">{spec.displayMode}</strong>.
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  handleSelectedFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#1D4ED8] disabled:opacity-50 whitespace-nowrap shrink-0 transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                {value ? 'Replace & Crop' : 'Upload & Crop'}
              </button>
              <button
                type="button"
                onClick={() => setShowUrlInput((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <Link2 className="w-3.5 h-3.5" />
                URL
              </button>
              {value && (
                <button
                  type="button"
                  onClick={handleRemove}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>

        {showUrlInput && (
          <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
            <input
              type="url"
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              placeholder="https://example.com/banner.webp"
              className="flex-1 px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={handleApplyUrl}
              className="px-3 py-1.5 rounded-md text-xs font-semibold bg-[#1D4ED8] text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
            >
              Apply
            </button>
          </div>
        )}

        {uploading && progress > 0 && (
          <div className="mt-3 space-y-1">
            <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Loader2 className="w-3 h-3 animate-spin" />
                Processing &amp; uploading…
              </span>
              <span>{progress}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-[#1D4ED8] transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {error && (
          <p className="mt-2 text-xs font-medium text-rose-700 dark:text-rose-400 flex items-start gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </p>
        )}

        {statusMsg && !error && (
          <p className="mt-2 text-xs font-medium text-emerald-700 dark:text-emerald-400 flex items-start gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{statusMsg}</span>
          </p>
        )}
      </div>

      {/* Crop / Reposition / Resize Modal */}
      {pendingFile && pendingPreviewUrl && pendingMeta && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Crop and optimize showcase image"
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-2xl rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Crop className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  Crop, Reposition &amp; Optimize Image
                </h3>
              </div>
              <button
                type="button"
                onClick={closeCropModal}
                aria-label="Close image crop dialog"
                className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {/* Source vs Target Comparison */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-3 tabular-nums">
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Detected Source</p>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {pendingMeta.width} × {pendingMeta.height} px · {pendingMeta.aspectRatioLabel} ·{' '}
                    {formatBytesCompact(pendingMeta.bytes)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Recommended Output (2×)</p>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {cropFit === 'auto'
                      ? `${Math.min(pendingMeta.width, spec.recommendedWidthPx)} px max width (Natural)`
                      : `${spec.recommendedWidthPx} × ${spec.recommendedHeightPx} px · ${spec.aspectRatioLabel}`}
                  </p>
                </div>
              </div>

              {pendingComparison &&
                (pendingComparison.status === 'low_resolution' ||
                  pendingComparison.status === 'ratio_mismatch') && (
                  <div className="rounded-lg border border-amber-300/70 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/35 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                    <span>
                      <strong>{pendingComparison.label}:</strong> {pendingComparison.message}
                    </span>
                  </div>
                )}

              {/* Interactive Focal/Crop Frame */}
              <div className="space-y-1.5">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Click or drag on the preview to reposition the focal point ({focalX}%, {focalY}%).
                </p>
                <div className="w-full flex items-center justify-center bg-slate-950/90 rounded-lg p-4 border border-slate-800">
                  <div
                    ref={cropStageRef}
                    onMouseDown={(e) => {
                      setDraggingCrop(true);
                      updateFocalFromPointer(e.clientX, e.clientY);
                    }}
                    onMouseMove={(e) => {
                      if (draggingCrop) updateFocalFromPointer(e.clientX, e.clientY);
                    }}
                    onMouseUp={() => setDraggingCrop(false)}
                    onMouseLeave={() => setDraggingCrop(false)}
                    onTouchStart={(e) => {
                      const t = e.touches[0];
                      if (t) updateFocalFromPointer(t.clientX, t.clientY);
                    }}
                    onTouchMove={(e) => {
                      const t = e.touches[0];
                      if (t) updateFocalFromPointer(t.clientX, t.clientY);
                    }}
                    className="relative w-full max-w-md overflow-hidden rounded-md border border-white/25 bg-slate-900 cursor-crosshair select-none"
                    style={{ aspectRatio: cropAspectStyle, maxHeight: '300px' }}
                  >
                    <img
                      src={pendingPreviewUrl}
                      alt="Crop preview"
                      draggable={false}
                      className={`w-full h-full pointer-events-none ${
                        cropFit === 'contain'
                          ? 'object-contain'
                          : cropFit === 'auto'
                          ? 'object-scale-down'
                          : 'object-cover'
                      }`}
                      style={{
                        objectPosition: `${focalX}% ${focalY}%`,
                        transform: `scale(${zoom})`,
                        transformOrigin: `${focalX}% ${focalY}%`,
                      }}
                    />
                    <div
                      className="pointer-events-none absolute w-4 h-4 -ml-2 -mt-2 rounded-full border-2 border-amber-400 bg-amber-400/25 shadow"
                      style={{ left: `${focalX}%`, top: `${focalY}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Display Mode
                  </label>
                  <select
                    value={cropFit}
                    onChange={(e) => setCropFit(e.target.value as ImageFitMode)}
                    className="w-full px-2.5 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
                  >
                    <option value="cover">Cover (Fill frame)</option>
                    <option value="contain">Contain (No crop)</option>
                    <option value="auto">Auto (Natural ratio)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Output Format
                  </label>
                  <select
                    value={outputFormat}
                    onChange={(e) =>
                      setOutputFormat(e.target.value as 'image/webp' | 'image/jpeg' | 'image/png')
                    }
                    className="w-full px-2.5 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
                  >
                    <option value="image/webp">WebP (Recommended)</option>
                    <option value="image/jpeg">JPEG</option>
                    <option value="image/png">PNG (Lossless)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-semibold text-slate-700 dark:text-slate-300 inline-flex items-center gap-1">
                      <ZoomIn className="w-3.5 h-3.5" />
                      Zoom
                    </label>
                    <span className="tabular-nums text-slate-500">{zoom.toFixed(2)}×</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={3}
                    step={0.05}
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="w-full accent-[#1D4ED8]"
                  />
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setFocalX(50);
                  setFocalY(50);
                  setZoom(1);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Crop
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={closeCropModal}
                  className="px-3.5 py-2 rounded-md text-xs font-medium border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={handleConfirmUpload}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-bold bg-[#1D4ED8] text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {uploading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {uploading ? 'Uploading…' : 'Save & Upload Image'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
