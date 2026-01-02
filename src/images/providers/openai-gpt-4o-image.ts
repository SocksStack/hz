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
    size?: string;
    n?: number;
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
 * GPT-4o Image 图像生成提供者
 *
 * 使用 OpenAI GPT-4o 图像模型
 */
export class GPT4oImageProvider {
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
      model: 'gpt-4o-image',
      callBackUrl: this.callBackUrl,
      input: {
        prompt: options.prompt,
        size: options.size || '1024x1024',
        n: options.n || 1,
      },
    };

    const response = await fetch(`${this.client.getHost()}/v1/images/generations`, {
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
      provider: 'openai',
      model: 'gpt-4o-image',
      taskId: result.data.taskId, // 返回任务 ID
    };
  }
}
