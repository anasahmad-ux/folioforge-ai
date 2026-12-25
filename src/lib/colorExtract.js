/**
 * Processes an uploaded portrait image entirely in the browser:
 * - Resizes smoothly to max 960px on longest edge (keeps localhost uploads crisp & fast)
 * - Extracts a balanced, vibrant dominant accent color for "Match Photo" theming
 */
export function processUploadedPhoto(file) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
      return reject(new Error('Please select a PNG, JPG, or WebP photo.'));
    }
    if (file.size > 10 * 1024 * 1024) {
      return reject(new Error('Photo must be smaller than 10 MB.'));
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxSide = 960;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width > height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const dataUrl = canvas.toDataURL(mime, 0.88);
        const extractedColor = extractAccentColor(img);
        resolve({ dataUrl, extractedColor });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function rgbToHex(r, g, b) {
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
  );
}

function extractAccentColor(img) {
  try {
    const sampleSize = 48;
    const canvas = document.createElement('canvas');
    canvas.width = sampleSize;
    canvas.height = sampleSize;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, sampleSize, sampleSize);
    const data = ctx.getImageData(0, 0, sampleSize, sampleSize).data;

    let bestScore = -1;
    let best = { r: 79, g: 70, b: 229 };

    // Pick a tasteful saturated mid-tone pixel cluster
    const buckets = new Map();
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];
      if (a < 200) continue;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const lum = (max + min) / 510;
      const sat = max === min ? 0 : (max - min) / (255 - Math.abs(max + min - 255));
      // Ignore near-white, near-black, and dull grays
      if (lum < 0.14 || lum > 0.78 || sat < 0.22) continue;
      const key = `${r >> 5}-${g >> 5}-${b >> 5}`;
      const entry = buckets.get(key) || { count: 0, rSum: 0, gSum: 0, bSum: 0, satSum: 0 };
      entry.count += 1;
      entry.rSum += r;
      entry.gSum += g;
      entry.bSum += b;
      entry.satSum += sat;
      buckets.set(key, entry);
    }

    for (const entry of buckets.values()) {
      const avgSat = entry.satSum / entry.count;
      const score = entry.count * (0.4 + avgSat);
      if (score > bestScore) {
        bestScore = score;
        best = {
          r: entry.rSum / entry.count,
          g: entry.gSum / entry.count,
          b: entry.bSum / entry.count
        };
      }
    }

    return rgbToHex(best.r, best.g, best.b);
  } catch {
    return '#4F46E5';
  }
}
