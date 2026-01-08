
export interface ScreenshotImage {
  id: string;
  url: string;
  file: File;
  width: number;
  height: number;
  offsetY: number; // 相对上一张图的偏移量（重叠部分）
}

export interface StitchResult {
  dataUrl: string;
  width: number;
  height: number;
}
