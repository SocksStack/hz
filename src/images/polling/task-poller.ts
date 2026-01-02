import { Client } from '../../client';
import { WebhookPayload, type TaskStatus } from '../webhook/types';

/**
 * 任务轮询配置
 */
export interface PollOptions {
  maxAttempts?: number;      // 最大轮询次数，默认 30
  interval?: number;         // 轮询间隔（毫秒），默认 2000
  timeout?: number;          // 总超时时间（毫秒），默认 60000
}

/**
 * 进度回调函数类型
 */
export type ProgressCallback = (status: WebhookPayload, attempt: number) => void;

/**
 * 任务轮询器
 *
 * 用于查询异步图像生成任务的状态
 */
export class TaskPoller {
  constructor(private client: Client) {}

  /**
   * 查询任务状态（单次）
   * @param taskId 任务 ID
   * @returns 任务状态响应
   */
  async getTaskStatus(taskId: string): Promise<WebhookPayload> {
    const response = await fetch(`${this.client.getHost()}/webhook/kie-ai/images/task/status`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'sign': this.client.getSign(),
      },
      body: JSON.stringify({
        taskId,
        sign: this.client.getSign(),
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json() as WebhookPayload;
    return data;
  }

  /**
   * 轮询等待任务完成
   * @param taskId 任务 ID
   * @param options 轮询配置
   * @returns 任务完成后的结果
   * @throws 任务失败或超时时抛出错误
   */
  async waitForCompletion(
    taskId: string,
    options: PollOptions = {}
  ): Promise<WebhookPayload> {
    const {
      maxAttempts = 30,
      interval = 2000,
      timeout = 60000,
    } = options;

    const startTime = Date.now();
    let attempts = 0;

    while (attempts < maxAttempts) {
      // 检查总超时
      if (Date.now() - startTime > timeout) {
        throw new Error(`Polling timeout after ${timeout}ms`);
      }

      // 查询状态
      const result = await this.getTaskStatus(taskId);

      switch (result.status) {
        case 'success':
          return result;

        case 'fail':
          throw new Error(`Task failed: ${result.error || 'Unknown error'}`);

        case 'waiting':
        case 'queuing':
        case 'generating':
          // 继续轮询
          console.log(`[Polling] Task ${taskId}: ${result.status} (${attempts + 1}/${maxAttempts})`);
          break;
      }

      // 等待下一次轮询
      await new Promise(resolve => setTimeout(resolve, interval));
      attempts++;
    }

    throw new Error(`Task ${taskId} did not complete after ${maxAttempts} attempts`);
  }

  /**
   * 轮询等待任务完成（带进度回调）
   * @param taskId 任务 ID
   * @param onProgress 进度回调函数
   * @param options 轮询配置
   * @returns 任务完成后的结果
   * @throws 任务失败或超时时抛出错误
   */
  async waitForCompletionWithProgress(
    taskId: string,
    onProgress?: ProgressCallback,
    options: PollOptions = {}
  ): Promise<WebhookPayload> {
    const {
      maxAttempts = 30,
      interval = 2000,
      timeout = 60000,
    } = options;

    const startTime = Date.now();
    let attempts = 0;

    while (attempts < maxAttempts) {
      if (Date.now() - startTime > timeout) {
        throw new Error(`Polling timeout after ${timeout}ms`);
      }

      const result = await this.getTaskStatus(taskId);

      // 触发进度回调
      onProgress?.(result, attempts + 1);

      switch (result.status) {
        case 'success':
        case 'fail':
          return result;

        case 'waiting':
        case 'queuing':
        case 'generating':
          await new Promise(resolve => setTimeout(resolve, interval));
          break;
      }

      attempts++;
    }

    throw new Error(`Task ${taskId} did not complete after ${maxAttempts} attempts`);
  }
}
