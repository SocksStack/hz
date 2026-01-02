import { WebhookPayload, type TaskStatus } from './types';

/**
 * Webhook 上下文信息
 * 可以用于传递用户 ID、会话 ID 等额外信息
 */
export interface WebhookContext {
  userId?: string;
  sessionId?: string;
  metadata?: Record<string, any>;
}

/**
 * Webhook 回调处理函数类型
 */
export type WebhookCallback = (payload: WebhookPayload, context: WebhookContext) => Promise<void> | void;

/**
 * Webhook 处理器选项
 */
export interface WebhookHandlerOptions {
  /**
   * 成功回调（status = 'success'）
   */
  onSuccess?: WebhookCallback;

  /**
   * 失败回调（status = 'fail'）
   */
  onFailed?: WebhookCallback;

  /**
   * 生成中回调（status = 'generating'）
   */
  onProgress?: WebhookCallback;

  /**
   * 等待中回调（status = 'waiting'）
   */
  onWaiting?: WebhookCallback;

  /**
   * 排队中回调（status = 'queuing'）
   */
  onQueuing?: WebhookCallback;

  /**
   * 签名验证函数
   * @param sign 签名值
   * @param payload webhook 负载
   * @returns 是否验证通过
   */
  verifySignature?: (sign: string, payload: WebhookPayload) => boolean | Promise<boolean>;

  /**
   * 错误处理函数
   * @param error 错误对象
   * @param payload webhook 负载（如果可用）
   */
  onError?: (error: unknown, payload?: WebhookPayload) => void;
}

/**
 * Webhook 处理结果
 */
export interface WebhookHandlerResult {
  success: boolean;
  taskId: string;
  error?: string;
}

/**
 * 创建 Webhook 处理器工厂函数
 *
 * 这个函数返回一个处理器，可以用于任何 HTTP 框架（Express、Fastify、Next.js 等）
 *
 * @example Express 使用示例
 * ```typescript
 * import { createWebhookHandler } from './webhook-handler';
 *
 * const handler = createWebhookHandler({
 *   onSuccess: async (payload) => {
 *     console.log('Task completed:', payload.taskId);
 *   },
 * });
 *
 * app.post('/webhook/images', async (req, res) => {
 *   const result = await handler(req.body, { userId: '123' });
 *   res.json(result);
 * });
 * ```
 *
 * @example Next.js 使用示例
 * ```typescript
 * import { createWebhookHandler } from './webhook-handler';
 * import { NextRequest, NextResponse } from 'next/server';
 *
 * const handler = createWebhookHandler({
 *   onSuccess: async (payload) => {
 *     console.log('Task completed:', payload.taskId);
 *   },
 * });
 *
 * export async function POST(req: NextRequest) {
 *   const payload = await req.json();
 *   const result = await handler(payload);
 *   return NextResponse.json(result);
 * }
 * ```
 */
export function createWebhookHandler(options: WebhookHandlerOptions = {}) {
  return async (
    payload: WebhookPayload,
    context?: WebhookContext
  ): Promise<WebhookHandlerResult> => {
    try {
      // 1. 验证签名（可选）
      if (options.verifySignature) {
        const isValid = await options.verifySignature(payload.input.sign, payload);
        if (!isValid) {
          return {
            success: false,
            taskId: payload.taskId,
            error: 'Invalid signature',
          };
        }
      }

      // 2. 根据状态分发处理
      switch (payload.status) {
        case 'success':
          await options.onSuccess?.(payload, context || {});
          break;

        case 'fail':
          await options.onFailed?.(payload, context || {});
          break;

        case 'generating':
          await options.onProgress?.(payload, context || {});
          break;

        case 'waiting':
          await options.onWaiting?.(payload, context || {});
          break;

        case 'queuing':
          await options.onQueuing?.(payload, context || {});
          break;

        default:
          console.warn('[Webhook] Unknown status:', payload.status);
      }

      // 3. 返回成功响应
      return {
        success: true,
        taskId: payload.taskId,
      };

    } catch (error) {
      // 错误处理
      options.onError?.(error, payload);

      return {
        success: false,
        taskId: payload.taskId,
        error: error instanceof Error ? error.message : 'Internal server error',
      };
    }
  };
}
