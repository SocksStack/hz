import { Client } from '../../client';
import type { ImageGenerationOptions, ImageResult } from '../core/types';

/**
 * 图像生成请求体
 */
interface ImageRequest {
  model: string;
  callBackUrl?: string;
  input: {
    prompt: string;
    aspect_ratio?: string;
    resolution?: string;
    output_format?: string;
  };
}

/**
 * 异步任务响应
 */
interface AsyncTaskResponse {
  code: number;
  msg: string;
  data: {
    taskId: string;
    recordId: string;
  };
}

/**
 * Nano Banana Pro 图像生成提供者
 *
 * 使用 Google Gemini 3.0 Pro Image (Nano Banana Pro) 模型
 */
export class NanoBananaProProvider {
  private client: Client;
  private callBackUrl?: string;

  constructor(host: string, sign: string, callBackUrl?: string) {
    this.client = new Client(host, sign);
    this.callBackUrl = callBackUrl;
  }

  /**
   * 生成图像（异步任务模式）
   * @param options 图像生成选项
   * @returns 包含 taskId 的结果，需要通过回调或轮询获取最终图像
   */
  async generate(options: ImageGenerationOptions): Promise<ImageResult & { taskId: string }> {
    const requestBody: ImageRequest = {
      model: 'nano-banana-pro',
      callBackUrl: this.callBackUrl,
      input: {
        prompt: options.prompt,
        aspect_ratio: options.aspectRatio || '1:1',
        resolution: options.resolution || '2K',
        output_format: options.outputFormat || 'png',
      },
    };

    // 修改请求地址
    const response = await fetch(`${this.client.getHost()}/webhook/kie-ai/images/nano-banana-pro`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'sign': this.client.getSign(),
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const result = await response.json() as AsyncTaskResponse;

    if (result.code !== 200) {
      throw new Error(`API Error: ${result.msg}`);
    }

    return {
      url: '', // 异步任务，暂时为空
      provider: 'nano-banana-pro',
      model: 'nano-banana-pro',
      taskId: result.data.taskId, // 返回任务 ID
    };
  }
}
