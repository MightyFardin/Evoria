import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Crop,
  ExternalLink,
  ImagePlus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import ImageCropperModal from './ImageCropperModal';
import { isCloudinaryConfigured, uploadToCloudinary } from '../lib/cloudinary';

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Detects non-direct webpage URLs (like unsplash.com/photos/...) that cannot
 * load inside an <img> tag, and converts Google Drive share URLs automatically.
 */
function inspectImageUrl(raw) {
  const url = String(raw || '').trim();
  if (!url) return { normalized: '', warning: '' };

  // Convert Google Drive share links to direct image links
  const gdriveMatch = url.match(/drive\.google\.com\/file\/d\/([^/]+)/i);
  if (gdriveMatch) {
    return {
      normalized: `https://drive.google.com/uc?export=view&id=${gdriveMatch[1]}`,
      warning: '',
    };
  }

  if (/^https?:\/\/(www\.)?unsplash\.com\/photos\//i.test(url)) {
    return {
      normalized: url,
      warning:
        'This is an Unsplash webpage link, not a direct image file. Right-click the photo → "Copy image address" (starts with images.unsplash.com) or download & upload it above.',
    };
  }

  if (/^https?:\/\/(www\.)?pexels\.com\/photo\//i.test(url)) {
    return {
      normalized: url,
      warning:
        'This is a Pexels webpage link, not a direct image file. Right-click the photo → "Copy image address" (images.pexels.com) or download & upload it above.',
    };
  }

  if (/^https?:\/\/(www\.)?(instagram|facebook|fb)\.com\//i.test(url)) {
    return {
      normalized: url,
      warning:
        'Social media page links cannot load as product images. Download the photo and upload it above.',
    };
  }

  return { normalized: url, warning: '' };
}

export default function ImageUploader({
  value = '',
  onChange,
  onUploadingChange,
  label = 'Image',
  placeholder = 'Paste direct image URL or upload',
  aspectClass = 'aspect-[16/10]',
  defaultCropPreset = 'product',
  fit = 'cover',
}) {
  const fileInputRef = useRef(null);
  const abortRef = useRef(null);
  const lastFileRef = useRef(null);
  const objectUrlRef = useRef(null);

  const [dragOver, setDragOver] = useState(false);
  const [status, setStatus] = useState('idle'); // idle | uploading | success | error
  const [progress, setProgress] = useState(0);
  const [loadedBytes, setLoadedBytes] = useState(0);
  const [totalBytes, setTotalBytes] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [localPreview, setLocalPreview] = useState('');
  const [meta, setMeta] = useState(null);
  const [imgState, setImgState] = useState('idle'); // idle | loaded | broken
  const [cropFile, setCropFile] = useState(null);

  const urlCheck = inspectImageUrl(value);

  const clearObjectUrl = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      clearObjectUrl();
    };
  }, []);

  useEffect(() => {
    if (!value && !localPreview) {
      setStatus('idle');
      setMeta(null);
      setErrorMsg('');
      setImgState('idle');
    } else if (value && value !== meta?.url && status === 'success') {
      setStatus('idle');
      setMeta(null);
    }
    if (value) {
      setImgState('idle');
    }
  }, [value]);

  const setUploadingFlag = (busy) => {
    onUploadingChange?.(busy);
  };

  const runUpload = async (file) => {
    if (!file) return;
    if (!file.type?.startsWith('image/')) {
      setStatus('error');
      setErrorMsg('Please choose a valid image file (JPG, PNG, WEBP).');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    lastFileRef.current = file;

    clearObjectUrl();
    const previewUrl = URL.createObjectURL(file);
    objectUrlRef.current = previewUrl;
    setLocalPreview(previewUrl);

    setStatus('uploading');
    setProgress(0);
    setLoadedBytes(0);
    setTotalBytes(file.size);
    setErrorMsg('');
    setMeta(null);
    setUploadingFlag(true);

    try {
      const result = await uploadToCloudinary(file, {
        signal: controller.signal,
        onProgress: ({ percent, loaded, total }) => {
          setProgress(percent);
          setLoadedBytes(loaded);
          setTotalBytes(total);
        },
      });

      setStatus('success');
      setProgress(100);
      setMeta({
        url: result.url,
        width: result.width,
        height: result.height,
        bytes: result.bytes,
        format: result.format,
      });
      onChange(result.url);
      setLocalPreview('');
      clearObjectUrl();
    } catch (err) {
      if (err?.name === 'AbortError') {
        setStatus('idle');
        setProgress(0);
        setLocalPreview('');
        clearObjectUrl();
        return;
      }
      setStatus('error');
      setErrorMsg(err?.message || 'Upload failed.');
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setUploadingFlag(false);
      }
    }
  };

  const openCropperForFile = (file) => {
    if (!file) return;
    if (!file.type?.startsWith('image/')) {
      setStatus('error');
      setErrorMsg('Please choose a valid image file (JPG, PNG, WEBP).');
      return;
    }
    setErrorMsg('');
    lastFileRef.current = file;
    setCropFile(file);
  };

  const handleFilePick = (e) => {
    const file = e.target.files?.[0];
    if (file) openCropperForFile(file);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) openCropperForFile(file);
  };

  const handleCancel = () => {
    abortRef.current?.abort();
  };

  const handleRetry = () => {
    if (lastFileRef.current) runUpload(lastFileRef.current);
  };

  const handleRemove = () => {
    abortRef.current?.abort();
    clearObjectUrl();
    setLocalPreview('');
    setStatus('idle');
    setProgress(0);
    setErrorMsg('');
    setMeta(null);
    setImgState('idle');
    lastFileRef.current = null;
    onChange('');
  };

  const handleUrlChange = (e) => {
    const { normalized } = inspectImageUrl(e.target.value);
    setLocalPreview('');
    clearObjectUrl();
    setStatus('idle');
    setErrorMsg('');
    onChange(normalized);
  };

  const previewSrc = localPreview || value.trim();
  const isCloudinaryUrl = value.includes('res.cloudinary.com/');

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-neutral-500">{label}</span>
        {!isCloudinaryConfigured && (
          <span className="text-[10px] text-amber-600 dark:text-amber-400">
            Cloudinary unset (URL only)
          </span>
        )}
      </div>

      {/* Dropzone / Live Preview Box */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`relative rounded-xl border-2 border-dashed overflow-hidden transition-colors bg-[#efece6]/60 dark:bg-[#1a1a1a] ${
          dragOver
            ? 'border-neutral-900 dark:border-white bg-[#efece6] dark:bg-[#222]'
            : status === 'error' || urlCheck.warning
            ? 'border-red-400 dark:border-red-700'
            : status === 'success'
            ? 'border-emerald-400/80 dark:border-emerald-700'
            : 'border-[#d8d1c7] dark:border-neutral-700'
        }`}
      >
        {previewSrc ? (
          <div className={`relative w-full ${aspectClass} max-h-56 overflow-hidden`}>
            <img
              src={previewSrc}
              alt={`${label} preview`}
              onLoad={() => setImgState('loaded')}
              onError={() => setImgState('broken')}
              className={`w-full h-full transition-opacity duration-200 ${
                fit === 'contain' ? 'object-contain p-2' : 'object-cover object-center'
              } ${
                status === 'uploading'
                  ? 'opacity-65'
                  : imgState === 'broken'
                  ? 'opacity-0'
                  : 'opacity-100'
              }`}
            />

            {/* Uploading overlay with real progress bar */}
            {status === 'uploading' && (
              <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px] flex flex-col items-center justify-center p-4 text-white">
                <p className="text-sm font-bold tabular-nums mb-1">
                  Uploading… {progress}%
                </p>
                <p className="text-[11px] text-neutral-200 tabular-nums mb-3">
                  {formatBytes(loadedBytes)} / {formatBytes(totalBytes)}
                </p>

                <div className="w-full max-w-[220px] h-2 rounded-full bg-white/25 overflow-hidden">
                  <div
                    className="h-full bg-white rounded-full transition-[width] duration-150 ease-out"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <button
                  type="button"
                  onClick={handleCancel}
                  className="mt-3 px-2.5 py-1 rounded-md bg-white/15 hover:bg-white/25 text-[11px] font-medium inline-flex items-center gap-1 transition-colors"
                >
                  <X className="w-3 h-3" /> Cancel
                </button>
              </div>
            )}

            {/* Broken URL overlay */}
            {status !== 'uploading' && imgState === 'broken' && (
              <div className="absolute inset-0 bg-neutral-900/90 flex flex-col items-center justify-center p-4 text-center text-white">
                <AlertCircle className="w-5 h-5 text-red-400 mb-1.5" />
                <p className="text-xs font-semibold">
                  {urlCheck.warning ? 'Not a direct image link' : 'Image failed to load'}
                </p>
                <p className="text-[11px] text-neutral-300 mt-1 max-w-[280px] leading-relaxed">
                  {urlCheck.warning || 'Check the URL or upload a file directly.'}
                </p>
              </div>
            )}

            {/* Action buttons */}
            {status !== 'uploading' && (
              <div className="absolute top-2 right-2 flex items-center gap-1">
                {lastFileRef.current && (
                  <button
                    type="button"
                    onClick={() => setCropFile(lastFileRef.current)}
                    title="Re-crop image"
                    aria-label="Re-crop image"
                    className="h-7 px-2 rounded-md bg-black/70 hover:bg-black text-white text-[11px] font-medium inline-flex items-center gap-1 transition-colors"
                  >
                    <Crop className="w-3 h-3" />
                    <span>Crop</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Replace image"
                  aria-label="Replace image"
                  className="h-7 px-2 rounded-md bg-black/70 hover:bg-black text-white text-[11px] font-medium inline-flex items-center gap-1 transition-colors"
                >
                  <Upload className="w-3 h-3" />
                  <span>Replace</span>
                </button>
                <button
                  type="button"
                  onClick={handleRemove}
                  title="Remove image"
                  aria-label="Remove image"
                  className="h-7 w-7 rounded-md bg-black/70 hover:bg-red-600 text-white flex items-center justify-center transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-6 px-4 flex flex-col items-center justify-center text-center hover:bg-[#efece6] dark:hover:bg-[#222] transition-colors"
          >
            <ImagePlus className="w-6 h-6 text-neutral-400 mb-1.5" />
            <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-200">
              Click to upload &amp; crop, or drag &amp; drop
            </span>
            <span className="text-[11px] text-neutral-400 mt-0.5">
              JPG, PNG, WEBP · Max 10 MB
            </span>
          </button>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFilePick}
          className="hidden"
        />
      </div>

      {/* Webpage link warning below box too */}
      {urlCheck.warning && (
        <p className="text-[11px] leading-snug text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-lg px-3 py-2">
          {urlCheck.warning}
        </p>
      )}

      {/* Status Bar under Preview */}
      {status === 'uploading' && (
        <div className="space-y-1">
          <div className="h-1.5 w-full rounded-full bg-[#e5e0d8] dark:bg-neutral-800 overflow-hidden">
            <div
              className="h-full bg-neutral-900 dark:bg-white rounded-full transition-[width] duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-[11px] text-neutral-500 tabular-nums">
            Uploading to Cloudinary… {progress}% ({formatBytes(loadedBytes)} of{' '}
            {formatBytes(totalBytes)})
          </p>
        </div>
      )}

      {status === 'success' && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-[11px] text-emerald-700 dark:text-emerald-400">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            Uploaded to Cloudinary
            {meta?.width && meta?.height
              ? ` · ${meta.width}×${meta.height}`
              : ''}
            {meta?.bytes ? ` · ${formatBytes(meta.bytes)}` : ''}
          </span>
          {value && (
            <a
              href={value}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 underline underline-offset-2 font-medium"
            >
              Open <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      )}

      {status === 'error' && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 text-[11px] text-red-700 dark:text-red-400">
          <span className="inline-flex items-start gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </span>
          {lastFileRef.current && (
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 shrink-0"
            >
              <RotateCcw className="w-3 h-3" /> Retry
            </button>
          )}
        </div>
      )}

      {status === 'idle' && value && imgState === 'loaded' && !urlCheck.warning && (
        <p className="text-[11px] text-neutral-500 inline-flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
          {isCloudinaryUrl ? 'Cloudinary image ready' : 'Image preview loaded'}
        </p>
      )}

      {/* Manual URL input */}
      <input
        type="url"
        value={value}
        onChange={handleUrlChange}
        placeholder={placeholder}
        className="input-field text-xs py-2"
      />

      {/* Interactive Crop Modal */}
      <ImageCropperModal
        file={cropFile}
        initialPreset={defaultCropPreset}
        onCancel={() => setCropFile(null)}
        onSkip={(originalFile) => {
          setCropFile(null);
          runUpload(originalFile);
        }}
        onCropComplete={(croppedFile) => {
          setCropFile(null);
          runUpload(croppedFile);
        }}
      />
    </div>
  );
}
