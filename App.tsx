
import React, { useState, useRef } from 'react';
import { analyzeScrollSequence, fileToBase64 } from './services/geminiService';

interface ProcessState {
  step: 'idle' | 'extracting' | 'analyzing' | 'stitching' | 'done';
  progress: number;
}

const App: React.FC = () => {
  const [state, setState] = useState<ProcessState>({ step: 'idle', progress: 0 });
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const extractFrames = async (videoFile: File): Promise<{blob: Blob, width: number, height: number}[]> => {
    return new Promise((resolve) => {
      const video = document.createElement('video');
      video.src = URL.createObjectURL(videoFile);
      video.muted = true;
      video.playsInline = true;

      video.onloadedmetadata = async () => {
        const frames: {blob: Blob, width: number, height: number}[] = [];
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d')!;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        const duration = video.duration;
        const fps = 2; // 每秒取2帧，平衡速度与精度
        const interval = 1 / fps;

        for (let t = 0; t < duration; t += interval) {
          video.currentTime = t;
          await new Promise(r => video.onseeked = r);
          ctx.drawImage(video, 0, 0);
          
          await new Promise(r => {
            canvas.toBlob((blob) => {
              if (blob) frames.push({ blob, width: video.videoWidth, height: video.videoHeight });
              r(null);
            }, 'image/jpeg', 0.6);
          });
          
          setState(s => ({ ...s, progress: Math.round((t / duration) * 100) }));
        }
        resolve(frames);
      };
    });
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setResultUrl(null);
      setState({ step: 'extracting', progress: 0 });
      
      // 1. 提取帧
      const frames = await extractFrames(file);
      
      // 2. AI 分析
      setState({ step: 'analyzing', progress: 50 });
      const base64Frames = await Promise.all(frames.map(f => fileToBase64(f.blob)));
      // 分段发送，防止 Payload 过大（这里演示取前10帧关键位置）
      const offsets = await analyzeScrollSequence(base64Frames.slice(0, 15));

      // 3. 拼接
      setState({ step: 'stitching', progress: 80 });
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d')!;
      
      const totalHeight = frames[0].height + offsets.reduce((a, b) => a + b, 0);
      canvas.width = frames[0].width;
      canvas.height = totalHeight;

      let currentY = 0;
      for (let i = 0; i < Math.min(frames.length, offsets.length + 1); i++) {
        const img = new Image();
        img.src = URL.createObjectURL(frames[i].blob);
        await new Promise(r => img.onload = r);
        ctx.drawImage(img, 0, currentY);
        if (i < offsets.length) currentY += offsets[i];
      }

      setResultUrl(canvas.toDataURL('image/png'));
      setState({ step: 'done', progress: 100 });
    } catch (err) {
      console.error(err);
      alert("处理失败，请重试");
      setState({ step: 'idle', progress: 0 });
    }
  };

  return (
    <div className="min-h-screen bg-[#F2F2F7] safe-bottom">
      <header className="ios-blur sticky top-0 z-50 px-6 py-4 border-b border-gray-200 text-center">
        <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">
          一步长截图
        </h1>
      </header>

      <main className="max-w-md mx-auto p-6 flex flex-col items-center justify-center min-h-[80vh]">
        {state.step === 'idle' ? (
          <div className="text-center space-y-8 animate-in fade-in zoom-in duration-500">
            <div className="w-32 h-32 bg-white rounded-[32px] shadow-2xl flex items-center justify-center mx-auto text-blue-500">
              <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </div>
            <div className="space-y-3">
              <h2 className="text-2xl font-extrabold text-gray-900">录屏转长图</h2>
              <p className="text-gray-500 text-sm px-4">
                在手机上录制一段滚动屏幕的视频，上传后 AI 将自动为您生成无缝长截图。
              </p>
            </div>
            <button 
              onClick={() => videoInputRef.current?.click()}
              className="group relative inline-flex items-center justify-center px-10 py-5 font-bold text-white transition-all duration-200 bg-blue-600 font-pj rounded-2xl focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-600 shadow-xl active:scale-95"
            >
              上传滚动录屏
            </button>
            <p className="text-[10px] text-gray-400 uppercase tracking-widest">支持 MP4, MOV 格式</p>
          </div>
        ) : state.step !== 'done' ? (
          <div className="w-full space-y-8 text-center">
            <div className="relative w-48 h-48 mx-auto">
              <div className="absolute inset-0 border-4 border-blue-100 rounded-full"></div>
              <div 
                className="absolute inset-0 border-4 border-blue-600 rounded-full transition-all duration-500"
                style={{ clipPath: `inset(0 0 ${100 - state.progress}% 0)` }}
              ></div>
              <div className="absolute inset-0 flex items-center justify-center flex-col">
                <span className="text-3xl font-black text-blue-600">{state.progress}%</span>
                <span className="text-xs text-gray-400 font-medium">
                  {state.step === 'extracting' ? '正在解析视频' : state.step === 'analyzing' ? 'AI 智能对齐' : '正在合成图像'}
                </span>
              </div>
            </div>
            <div className="animate-pulse flex flex-col items-center space-y-2">
              <div className="h-2 w-48 bg-gray-200 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-blue-600 transition-all duration-300" 
                  style={{ width: `${state.progress}%` }}
                ></div>
              </div>
              <p className="text-sm text-gray-500 font-medium italic">正在通过 AI 引擎优化拼接效果...</p>
            </div>
          </div>
        ) : (
          <div className="w-full animate-in slide-in-from-bottom-10 duration-500">
            <div className="bg-white rounded-3xl shadow-2xl p-4 mb-6">
              <div className="max-h-[60vh] overflow-auto rounded-xl border border-gray-100 scrollbar-hide">
                {resultUrl && <img src={resultUrl} alt="Result" className="w-full h-auto" />}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <button 
                onClick={() => setState({ step: 'idle', progress: 0 })}
                className="py-4 rounded-2xl bg-gray-200 text-gray-700 font-bold active:opacity-70 transition-opacity"
              >
                重新开始
              </button>
              {resultUrl && (
                <a 
                  href={resultUrl} 
                  download="scroll_stitch.png"
                  className="py-4 rounded-2xl bg-blue-600 text-white font-bold text-center shadow-lg active:opacity-70 transition-opacity"
                >
                  保存长图
                </a>
              )}
            </div>
          </div>
        )}
      </main>

      <input 
        type="file" 
        accept="video/*" 
        onChange={handleVideoUpload} 
        ref={videoInputRef} 
        className="hidden" 
      />

      <footer className="fixed bottom-10 left-0 right-0 text-center px-8 pointer-events-none opacity-50">
        <p className="text-[10px] text-gray-400 font-medium uppercase tracking-[0.2em]">
          Powered by Gemini 3 Pro Vision
        </p>
      </footer>
    </div>
  );
};

export default App;
