import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';

export const CROP_PRESETS = {
  product: { id: 'product', label: 'Product 4:5', ratio: 4 / 5, outW: 960, outH: 1200 },
  combo: { id: 'combo', label: 'Combo 16:10', ratio: 16 / 10, outW: 1280, outH: 800 },
  banner: { id: 'banner', label: 'Banner 21:9', ratio: 21 / 9, outW: 1680, outH: 720 },
  square: { id: 'square', label: 'Square 1:1', ratio: 1, outW: 1000, outH: 1000 },
};

const BOX_MAX_W = 460;
const BOX_MAX_H = 340;

function computeFrameSize(ratio) {
  let w = BOX_MAX_W;
  let h = w / ratio;
  if (h > BOX_MAX_H) {
    h = BOX_MAX_H;
    w = h * ratio;
  }
  return { w: Math.round(w), h: Math.round(h) };
}

export default function ImageCropperModal({
  file,
  initialPreset = 'product',
  onCancel,
  onSkip,
  onCropComplete,
}) {
  const [presetId, setPresetId] = useState(
    CROP_PRESETS[initialPreset] ? initialPreset : 'product'
  );
  const [imgEl, setImgEl] = useState(null);
  const [imgUrl, setImgUrl] = useState('');
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [exporting, setExporting] = useState(false);

  const dragRef = useRef({ active: false, startX: 0, startY: 0, origX: 0, origY: 0 });

  useEffect(() => {
    setPresetId(CROP_PRESETS[initialPreset] ? initialPreset : 'product');
  }, [initialPreset, file]);

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setImgUrl(url);
    const img = new Image();
    img.onload = () => {
      setImgEl(img);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
    };
    img.src = url;
    return () => {
      URL.revokeObjectURL(url);
      setImgEl(null);
      setImgUrl('');
    };
  }, [file]);

  useEffect(() => {
    if (!file) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onCancel?.();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [file, onCancel]);

  if (!file) return null;

  const preset = CROP_PRESETS[presetId] || CROP_PRESETS.product;
  const frame = computeFrameSize(preset.ratio);

  // Base scale covers the frame completely at zoom=1
  const baseScale = imgEl
    ? Math.max(frame.w / imgEl.naturalWidth, frame.h / imgEl.naturalHeight)
    : 1;
  const totalScale = baseScale * zoom;
  const dispW = imgEl ? imgEl.naturalWidth * totalScale : frame.w;
  const dispH = imgEl ? imgEl.naturalHeight * totalScale : frame.h;

  const maxOffsetX = Math.max(0, (dispW - frame.w) / 2);
  const maxOffsetY = Math.max(0, (dispH - frame.h) / 2);

  const clampOffset = (x, y, z = zoom) => {
    if (!imgEl) return { x: 0, y: 0 };
    const s = baseScale * z;
    const dw = imgEl.naturalWidth * s;
    const dh = imgEl.naturalHeight * s;
    const mx = Math.max(0, (dw - frame.w) / 2);
    const my = Math.max(0, (dh - frame.h) / 2);
    return {
      x: Math.max(-mx, Math.min(mx, x)),
      y: Math.max(-my, Math.min(my, y)),
    };
  };

  const clamped = {
    x: Math.max(-maxOffsetX, Math.min(maxOffsetX, offset.x)),
    y: Math.max(-maxOffsetY, Math.min(maxOffsetY, offset.y)),
  };

  const handlePointerDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: clamped.x,
      origY: clamped.y,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset(clampOffset(dragRef.current.origX + dx, dragRef.current.origY + dy));
  };

  const handlePointerUp = (e) => {
    dragRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleZoomChange = (nextZoom) => {
    const z = Math.max(1, Math.min(3, Number(nextZoom)));
    setZoom(z);
    setOffset((prev) => clampOffset(prev.x, prev.y, z));
  };

  const handlePresetChange = (nextId) => {
    setPresetId(nextId);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleApplyCrop = async () => {
    if (!imgEl) return;
    setExporting(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = preset.outW;
      canvas.height = preset.outH;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.fillStyle = '#efece6';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Map displayed frame top-left into source image coordinates
      const imgLeft = frame.w / 2 - dispW / 2 + clamped.x;
      const imgTop = frame.h / 2 - dispH / 2 + clamped.y;
      const sx = Math.max(0, (0 - imgLeft) / totalScale);
      const sy = Math.max(0, (0 - imgTop) / totalScale);
      const sw = Math.min(imgEl.naturalWidth - sx, frame.w / totalScale);
      const sh = Math.min(imgEl.naturalHeight - sy, frame.h / totalScale);

      ctx.drawImage(imgEl, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);

      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.9)
      );
      if (!blob) throw new Error('Failed to export cropped image.');

      const baseName = (file.name || 'evoria-image').replace(/\.[^.]+$/, '');
      const croppedFile = new File([blob], `${baseName}-${preset.id}.jpg`, {
        type: 'image/jpeg',
      });
      onCropComplete?.(croppedFile);
    } finally {
      setExporting(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-sm no-print"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-label="Crop image"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[94dvh] overflow-y-auto rounded-xl border border-[#e5e0d8] dark:border-neutral-800 bg-[#fcfbf9] dark:bg-[#141414] shadow-2xl flex flex-col"
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#e5e0d8] dark:border-neutral-800 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-neutral-900 dark:text-white">
              Crop Image
            </h2>
            <p className="text-[11px] text-neutral-500">
              Drag the photo to frame the best area · Zoom to adjust.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel crop"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-neutral-400 hover:text-neutral-900 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Presets */}
        <div className="px-4 sm:px-5 pt-3.5 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          {Object.values(CROP_PRESETS).map((p) => {
            const active = presetId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePresetChange(p.id)}
                className={`shrink-0 px-3 py-1 rounded-full text-xs border transition-colors ${
                  active
                    ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-900 dark:border-white font-semibold'
                    : 'border-[#e5e0d8] dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:border-neutral-400'
                }`}
              >
                {p.label}
                {p.id === initialPreset ? ' · Best' : ''}
              </button>
            );
          })}
        </div>

        {/* Interactive Crop Stage */}
        <div className="px-4 sm:px-5 py-5 flex flex-col items-center justify-center">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ width: frame.w, height: frame.h, maxWidth: '100%' }}
            className="relative overflow-hidden rounded-lg bg-[#1a1a1a] select-none touch-none cursor-grab active:cursor-grabbing border-2 border-neutral-900 dark:border-white shadow-inner"
          >
            {imgUrl && (
              <img
                src={imgUrl}
                alt="Crop stage"
                draggable={false}
                style={{
                  width: dispW,
                  height: dispH,
                  left: `calc(50% - ${dispW / 2}px + ${clamped.x}px)`,
                  top: `calc(50% - ${dispH / 2}px + ${clamped.y}px)`,
                }}
                className="absolute max-w-none max-h-none pointer-events-none"
              />
            )}

            {/* Rule-of-thirds guides */}
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/30" />
              <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/30" />
              <div className="absolute top-1/3 left-0 right-0 h-px bg-white/30" />
              <div className="absolute top-2/3 left-0 right-0 h-px bg-white/30" />
            </div>
          </div>

          <p className="text-[11px] text-neutral-500 mt-2 tabular-nums">
            Output: {preset.outW} × {preset.outH} px ({preset.label})
          </p>

          {/* Zoom Controls */}
          <div className="w-full max-w-[360px] flex items-center gap-3 mt-4">
            <button
              type="button"
              onClick={() => handleZoomChange(zoom - 0.15)}
              aria-label="Zoom out"
              className="w-7 h-7 rounded-md border border-[#e5e0d8] dark:border-neutral-800 flex items-center justify-center text-neutral-600 dark:text-neutral-300"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <input
              type="range"
              min="1"
              max="3"
              step="0.01"
              value={zoom}
              onChange={(e) => handleZoomChange(e.target.value)}
              aria-label="Zoom"
              className="flex-1 accent-neutral-900 dark:accent-white"
            />
            <button
              type="button"
              onClick={() => handleZoomChange(zoom + 0.15)}
              aria-label="Zoom in"
              className="w-7 h-7 rounded-md border border-[#e5e0d8] dark:border-neutral-800 flex items-center justify-center text-neutral-600 dark:text-neutral-300"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setOffset({ x: 0, y: 0 });
              }}
              title="Reset crop"
              aria-label="Reset crop"
              className="w-7 h-7 rounded-md border border-[#e5e0d8] dark:border-neutral-800 flex items-center justify-center text-neutral-600 dark:text-neutral-300"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-4 sm:px-5 py-3.5 border-t border-[#e5e0d8] dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2 bg-[#f7f5f2] dark:bg-[#0e0e0e]">
          <button
            type="button"
            onClick={() => onSkip?.(file)}
            className="text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white underline underline-offset-4"
          >
            Skip crop &amp; upload original
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="btn-secondary py-2 px-3.5 text-xs"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!imgEl || exporting}
              onClick={handleApplyCrop}
              className="btn-primary py-2 px-4 text-xs"
            >
              <Check className="w-3.5 h-3.5" />
              {exporting ? 'Cropping…' : 'Crop & Upload'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
