
import React from 'react';
import { ScreenshotImage } from '../types';

interface Props {
  image: ScreenshotImage;
  index: number;
  isFirst: boolean;
  onRemove: (id: string) => void;
  onUpdateOffset: (id: string, offset: number) => void;
  onAutoDetect: (index: number) => void;
  isDetecting: boolean;
}

const ScreenshotItem: React.FC<Props> = ({ 
  image, 
  index, 
  isFirst, 
  onRemove, 
  onUpdateOffset,
  onAutoDetect,
  isDetecting
}) => {
  return (
    <div className="relative mb-6 bg-white rounded-2xl shadow-sm overflow-hidden border border-gray-100">
      <div className="flex items-center justify-between p-3 border-b border-gray-50 bg-gray-50/50">
        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">截图 #{index + 1}</span>
        <button 
          onClick={() => onRemove(image.id)}
          className="p-1 text-red-500 hover:bg-red-50 rounded-full transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="p-4 flex flex-col items-center">
        <div className="relative group max-w-[200px]">
          <img 
            src={image.url} 
            alt={`Screenshot ${index}`} 
            className="rounded-lg shadow-md border border-gray-200"
          />
        </div>

        {!isFirst && (
          <div className="w-full mt-6 space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-gray-700">拼接重叠微调</label>
              <span className="text-sm font-mono font-bold text-blue-600">{image.offsetY}px</span>
            </div>
            
            <input 
              type="range" 
              min="0" 
              max="600" 
              value={image.offsetY} 
              onChange={(e) => onUpdateOffset(image.id, parseInt(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
            />

            <button
              onClick={() => onAutoDetect(index)}
              disabled={isDetecting}
              className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                isDetecting 
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
              }`}
            >
              {isDetecting ? (
                <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              )}
              {isDetecting ? 'AI 识别中...' : '使用 AI 智能对齐'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ScreenshotItem;
