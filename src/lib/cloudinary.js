const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim();
const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim();

export const isCloudinaryConfigured = Boolean(
  cloudName &&
    uploadPreset &&
    !cloudName.includes('your-cloud-name') &&
    !uploadPreset.includes('your-unsigned-upload-preset')
);

/**
 * Upload an image File directly to Cloudinary using an unsigned upload preset.
 * Uses XMLHttpRequest so callers receive real byte-level progress updates
 * and can cancel in-flight uploads cleanly via AbortSignal.
 */
export function uploadToCloudinary(file, { onProgress, signal } = {}) {
  return new Promise((resolve, reject) => {
    if (!isCloudinaryConfigured) {
      reject(
        new Error(
          'Cloudinary is not configured. Set VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET in .env.'
        )
      );
      return;
    }

    if (!file) {
      reject(new Error('No file selected.'));
      return;
    }

    if (!file.type?.startsWith('image/')) {
      reject(new Error('Please select an image file (JPG, PNG, WEBP, etc.).'));
      return;
    }

    const maxBytes = 10 * 1024 * 1024;
    if (file.size > maxBytes) {
      reject(new Error('Image is larger than 10 MB. Please choose a smaller file.'));
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', uploadPreset);
    formData.append('folder', 'evoria-skincare');

    const xhr = new XMLHttpRequest();
    xhr.open(
      'POST',
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`
    );

    const onAbort = () => {
      xhr.abort();
      reject(new DOMException('Upload canceled', 'AbortError'));
    };

    if (signal) {
      if (signal.aborted) {
        onAbort();
        return;
      }
      signal.addEventListener('abort', onAbort, { once: true });
    }

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      const percent = Math.min(100, Math.round((event.loaded / event.total) * 100));
      onProgress?.({
        percent,
        loaded: event.loaded,
        total: event.total,
      });
    };

    xhr.onerror = () => {
      signal?.removeEventListener('abort', onAbort);
      reject(new Error('Network error while uploading to Cloudinary.'));
    };

    xhr.onabort = () => {
      signal?.removeEventListener('abort', onAbort);
    };

    xhr.onload = () => {
      signal?.removeEventListener('abort', onAbort);
      let payload = {};
      try {
        payload = JSON.parse(xhr.responseText || '{}');
      } catch {
        payload = {};
      }

      if (xhr.status >= 200 && xhr.status < 300 && payload.secure_url) {
        onProgress?.({ percent: 100, loaded: file.size, total: file.size });
        resolve({
          url: payload.secure_url,
          publicId: payload.public_id,
          width: payload.width,
          height: payload.height,
          bytes: payload.bytes ?? file.size,
          format: payload.format,
        });
      } else {
        reject(
          new Error(
            payload?.error?.message ||
              `Cloudinary upload failed (HTTP ${xhr.status}).`
          )
        );
      }
    };

    xhr.send(formData);
  });
}

/**
 * Returns a smart, responsive image URL.
 * For Cloudinary uploads, applies automatic format, quality, and framing
 * so uploaded photos fit cleanly across phones, tablets, and desktops.
 */
export function getOptimizedImageUrl(url, { width = 720, height, fit = 'cover' } = {}) {
  if (!url || typeof url !== 'string') return '';
  if (!url.includes('res.cloudinary.com/') || !url.includes('/upload/')) {
    return url;
  }

  const parts = ['f_auto', 'q_auto', `w_${width}`];
  if (height) parts.push(`h_${height}`);
  if (fit === 'contain') {
    parts.push('c_limit');
  } else {
    parts.push('c_fill', 'g_auto');
  }

  const transform = parts.join(',');
  if (url.includes('/upload/f_auto') || url.includes('/upload/c_')) {
    return url;
  }
  return url.replace('/upload/', `/upload/${transform}/`);
}
