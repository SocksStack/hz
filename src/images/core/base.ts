import type { ImageGenerationOptions, ImageResult } from './types';

/**
 * 图像提供者统一接口
 */
export interface ImageProvider {
  /**
   * 生成图像
   * @param options 图像生成选项
   * @returns 图像生成结果
   */
  generate(options: ImageGenerationOptions): Promise<ImageResult>;
}
