import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Upload, X, ZoomIn, ZoomOut, Check, Move } from 'lucide-react';
import type { UiLang } from '../types/hris.ts';

interface PhotoCropperModalProps {
  lang: UiLang;
  initialImage?: string;
  onClose: () => void;
  onSave: (croppedDataUrl: string) => void;
}

const FRAME_W = 240;
const FRAME_H = 320; // 3:4 passport ratio

export default function PhotoCropperModal({
  lang,
  initialImage,
  onClose,
  onSave,
}: PhotoCropperModalProps) {
  const [imageSrc, setImageSrc] = useState<string>(initialImage || '');
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const imgRef = useRef<HTMLImageElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [naturalSize, setNaturalSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    if (!imageSrc) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imgRef.current = img;
      setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
      setZoom(1);
      setOffset({ x: 0, y: 0 });
    };
    img.src = imageSrc;
  }, [imageSrc]);

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageSrc(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileInput = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const getBaseScale = () => {
    if (!naturalSize.w || !naturalSize.h) return 1;
    return Math.max(FRAME_W / naturalSize.w, FRAME_H / naturalSize.h);
  };

  const handleCropApply = () => {
    const img = imgRef.current;
    if (!img) return;
    const outW = 300;
    const outH = 400;
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, outW, outH);

    const scaleRatio = outW / FRAME_W;
    const scale = getBaseScale() * zoom * scaleRatio;
    const drawW = img.naturalWidth * scale;
    const drawH = img.naturalHeight * scale;
    const drawX = (outW - drawW) / 2 + offset.x * scaleRatio;
    const drawY = (outH - drawH) / 2 + offset.y * scaleRatio;

    ctx.drawImage(img, drawX, drawY, drawW, drawH);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    onSave(dataUrl);
  };

  const displayScale = getBaseScale() * zoom;
  const dispW = naturalSize.w * displayScale;
  const dispH = naturalSize.h * displayScale;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-lg shadow-lg w-full max-w-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              {lang === 'bn' ? 'পাসপোর্ট ছবি ক্রপার (৩:৪)' : 'Passport Photo Cropper (3:4 Ratio)'}
            </h3>
            <p className="text-xs text-slate-500">
              {lang === 'bn'
                ? 'ছবি টেনে পজিশন ঠিক করুন এবং জুম ব্যবহার করুন'
                : 'Drag image to align face inside the passport frame'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className="flex flex-col items-center justify-center bg-slate-50 border border-dashed border-slate-300 rounded-md p-4"
          >
            {imageSrc ? (
              <div
                style={{ width: FRAME_W, height: FRAME_H }}
                className="relative overflow-hidden bg-slate-200 border-2 border-slate-900 cursor-grab active:cursor-grabbing select-none"
                onMouseDown={(e) => {
                  setDragging(true);
                  setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
                }}
                onMouseMove={(e) => {
                  if (!dragging) return;
                  setOffset({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
                }}
                onMouseUp={() => setDragging(false)}
                onMouseLeave={() => setDragging(false)}
              >
                {naturalSize.w > 0 && (
                  <img
                    src={imageSrc}
                    alt="Crop preview"
                    draggable={false}
                    style={{
                      width: dispW,
                      height: dispH,
                      maxWidth: 'none',
                      transform: `translate(${(FRAME_W - dispW) / 2 + offset.x}px, ${(FRAME_H - dispH) / 2 + offset.y}px)`,
                    }}
                    className="pointer-events-none select-none"
                  />
                )}
                <div className="absolute inset-0 pointer-events-none border border-white/40" />
              </div>
            ) : (
              <div className="py-12 text-center space-y-2">
                <Upload className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-xs font-medium text-slate-700">
                  {lang === 'bn'
                    ? 'ছবি এখানে ড্রপ করুন অথবা নিচের বাটনে ক্লিক করুন'
                    : 'Drag and drop passport portrait here'}
                </p>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileInput}
              className="hidden"
            />
          </div>

          {imageSrc && (
            <div className="flex items-center gap-3">
              <ZoomOut className="w-4 h-4 text-slate-500 shrink-0" />
              <input
                type="range"
                min={1}
                max={2.6}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-slate-900"
              />
              <ZoomIn className="w-4 h-4 text-slate-500 shrink-0" />
              <span className="text-xs font-mono-tabular text-slate-600 w-12 text-right">
                {zoom.toFixed(1)}x
              </span>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'ছবি নির্বাচন করুন' : 'Choose Image'}
            </button>

            <div className="flex items-center gap-2">
              {imageSrc && (
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    setOffset({ x: 0, y: 0 });
                  }}
                  className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 flex items-center gap-1"
                >
                  <Move className="w-3.5 h-3.5" />
                  {lang === 'bn' ? 'রিসেট' : 'Reset'}
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded hover:bg-slate-50"
              >
                {lang === 'bn' ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={!imageSrc}
                onClick={handleCropApply}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded hover:bg-slate-800 disabled:opacity-50 flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'ক্রপ ও সংরক্ষণ' : 'Apply Passport Crop'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
