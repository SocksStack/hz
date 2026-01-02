/**
 * 宽高比类型
 */
export type AspectRatio =
  | '1:1' | '2:3' | '3:2' | '3:4' | '4:3'
  | '4:5' | '5:4' | '9:16' | '16:9' | '21:9'
  | 'auto';

/**
 * 分辨率类型
 */
export type Resolution = '1K' | '2K' | '4K';

/**
 * 输出格式类型
 */
export type OutputFormat = 'png' | 'jpeg';

/**
 * 图像生成选项接口
 */
export interface ImageGenerationOptions {
  /** 提示词 */
  prompt: string;
  /** 生成数量（可选） */
  n?: number;
  /** 图像尺寸（可选） */
  size?: string;
  /** 宽高比（可选） */
  aspectRatio?: AspectRatio;
  /** 分辨率（可选） */
  resolution?: Resolution;
  /** 输出格式（可选） */
  outputFormat?: OutputFormat;
  /** 随机种子（可选） */
  seed?: number;
}

/**
 * 图像生成结果接口
 */
export interface ImageResult {
  /** 图像 URL */
  url: string;
  /** 提供商名称 */
  provider: string;
  /** 模型名称 */
  model: string;
}
