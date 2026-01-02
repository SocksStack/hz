/**
 * 图像生成模块使用示例
 *
 * 本文件展示了如何使用图像生成模块的各种功能
 */

import {
  NanoBananaProProvider,
  GPT4oImageProvider,
  TaskPoller,
  createWebhookHandler,
  type WebhookPayload,
  type WebhookContext,
} from './index';

// ==================== 示例 1: 基本用法（纯轮询模式） ====================

async function example1_basicPolling() {
  // 初始化 provider（不提供 callBackUrl，使用纯轮询模式）
  const nanoBanana = new NanoBananaProProvider(
    'https://api.example.com',
    'your-secret-sign-key'
  );

  // 提交任务
  const { taskId } = await nanoBanana.generate({
    prompt: 'A beautiful sunset over mountains',
    aspectRatio: '16:9',
  });
  console.log('Task submitted:', taskId);

  // 使用轮询器等待结果
  const poller = new TaskPoller(nanoBanana['client']); // 访问私有属性用于示例
  const result = await poller.waitForCompletion(taskId, {
    maxAttempts: 30,   // 最多轮询 30 次
    interval: 2000,    // 每 2 秒轮询一次
    timeout: 60000,    // 总超时 60 秒
  });

  if (result.status === 'success') {
    console.log('Image generated:', result.results[0]);
  }
}

// ==================== 示例 2: Webhook 模式（推荐） ====================

async function example2_webhookMode() {
  // 初始化 provider（提供 callBackUrl）
  const nanoBanana = new NanoBananaProProvider(
    'https://api.example.com',
    'your-secret-sign-key',
    'https://your-server.com/webhook/image'  // 您的 webhook 回调地址
  );

  // 提交任务
  const { taskId } = await nanoBanana.generate({
    prompt: 'A futuristic cityscape',
    aspectRatio: '3:2',
  });
  console.log('Task submitted, webhook will notify:', taskId);

  // 任务完成后，webhook 会收到回调
  // 请参考示例 4 的 webhook 处理器实现
}

// ==================== 示例 3: 带进度回调的轮询 ====================

async function example3_pollingWithProgress() {
  const gpt4o = new GPT4oImageProvider(
    'https://api.example.com',
    'your-secret-sign-key'
  );

  const { taskId } = await gpt4o.generate({
    prompt: 'A serene Japanese garden',
    size: '1024x1024',
    n: 1,
  });

  const poller = new TaskPoller(gpt4o['client']);

  // 使用进度回调
  const result = await poller.waitForCompletionWithProgress(
    taskId,
    (status, attempt) => {
      console.log(`[${attempt}] Status: ${['waiting', 'queuing', 'generating'].includes(status.status) ? status.status : 'done'}`);
    },
    {
      maxAttempts: 20,
      interval: 3000,
      timeout: 60000,
    }
  );

  console.log('Final result:', result.results[0]);
}

// ==================== 示例 4: Webhook 处理器（Express） ====================

// 这是一个 Express.js 的示例，展示如何设置 webhook 端点
function example4_webhookHandlerExpress() {
  const express = require('express');
  const app = express();

  app.use(express.json());

  // 创建 webhook 处理器
  const webhookHandler = createWebhookHandler({
    // 验证签名（可选）
    verifySignature: (sign, payload) => {
      // 实现您的签名验证逻辑
      return sign === payload.input.sign;
    },

    // 成功回调
    onSuccess: async (payload: WebhookPayload, context: WebhookContext) => {
      const { taskId, results, input } = payload;
      const imageUrl = results[0];

      console.log(`[Webhook] Task ${taskId} completed: ${imageUrl}`);
      console.log('Prompt:', input.input.prompt);

      // 保存结果到数据库
      // await db.imageTask.update({ ... });

      // 通知等待的客户端（可通过 WebSocket、SSE 等）
      // await notifyClient(taskId, { imageUrl, state: 'success' });
    },

    // 失败回调
    onFailed: async (payload: WebhookPayload) => {
      const { taskId, error } = payload;
      console.error(`[Webhook] Task ${taskId} failed: ${error}`);

      // 更新数据库中的任务状态
      // await db.imageTask.update({ status: 'failed', error });
    },

    // 进行中回调（可选）
    onProgress: async (payload: WebhookPayload) => {
      console.log(`[Webhook] Task ${payload.taskId}: in progress`);
    },

    // 错误处理
    onError: (error, payload) => {
      console.error('[Webhook] Processing error:', error);
    },
  });

  // 设置 webhook 路由
  app.post('/webhook/image', async (req: any, res: any) => {
    const result = await webhookHandler(req.body, {
      userId: req.headers['x-user-id'] as string,
      sessionId: req.headers['x-session-id'] as string,
    });

    res.json(result);
  });

  app.listen(3000, () => {
    console.log('Webhook server running on port 3000');
  });
}

// ==================== 示例 5: Webhook 处理器（Next.js） ====================

// Next.js API Route 示例
// 文件路径: app/api/webhook/image/route.ts
function example5_webhookHandlerNextJS() {
  // 注意：这是伪代码，展示如何在 Next.js 中使用
  /*
  import { createWebhookHandler } from '@/images/webhook-handler';
  import { NextRequest, NextResponse } from 'next/server';
  import { saveTaskResult } from '@/lib/db/tasks';

  const webhookHandler = createWebhookHandler({
    verifySignature: (sign, payload) => {
      return sign === payload.input.sign;
    },

    onSuccess: async (payload, context) => {
      const { taskId, results, input } = payload;
      const imageUrl = results[0];

      await saveTaskResult({
        taskId,
        userId: context.userId,
        imageUrl,
        prompt: input.input.prompt,
        model: payload.model,
        state: 'completed',
        completedAt: new Date(),
      });
    },

    onFailed: async (payload) => {
      console.error(`Task ${payload.taskId} failed: ${payload.error}`);
    },
  });

  export async function POST(req: NextRequest) {
    const payload = await req.json();
    const result = await webhookHandler(payload, {
      userId: req.headers.get('x-user-id') || undefined,
    });

    return NextResponse.json(result);
  }
  */
}

// ==================== 示例 6: 混合模式（Webhook + 轮询 Fallback） ====================

async function example6_hybridMode() {
  /**
   * 智能等待任务完成
   * 优先等待 webhook（短超时），失败时降级到轮询
   */
  async function smartWaitForTask(
    taskId: string,
    poller: TaskPoller,
    webhookTimeout: number = 10000
  ): Promise<string> {
    // 1. 尝试等待 webhook（短超时）
    // 这里简化实现，实际应该从数据库或内存中检查
    const webhookResult = await Promise.race([
      new Promise<string>((resolve) => {
        // 模拟 webhook 通知（实际应该通过数据库或事件监听）
        const checkWebhook = setInterval(() => {
          // TODO: 从数据库检查任务状态
          clearInterval(checkWebhook);
        }, 500);
      }),
      new Promise<string>((_, reject) =>
        setTimeout(() => reject(new Error('Webhook timeout')), webhookTimeout)
      ),
    ]);

    if (webhookResult) {
      return webhookResult;
    }

    // 2. Webhook 超时，降级到轮询
    console.log(`[Fallback] Webhook timeout, switching to polling for ${taskId}`);
    const pollResult = await poller.waitForCompletion(taskId, {
      maxAttempts: 20,
      interval: 3000,
      timeout: 60000,
    });

    return pollResult.results[0];
  }

  // 使用
  const nanoBanana = new NanoBananaProProvider(
    'https://api.example.com',
    'your-secret-sign-key',
    'https://your-server.com/webhook/image'  // 仍然提供 webhook
  );

  const { taskId } = await nanoBanana.generate({
    prompt: 'A magical forest with fireflies',
    aspectRatio: '16:9',
  });

  const poller = new TaskPoller(nanoBanana['client']);
  const imageUrl = await smartWaitForTask(taskId, poller);
  console.log('Image:', imageUrl);
}

// ==================== 示例 7: 使用 Webhook 工具函数 ====================

import {
  getWebhookInput,
  extractImageUrls,
  isTaskSuccess,
  isTaskFailed,
  isTaskInProgress,
  getTaskStateLabel,
  getTaskError,
  getPrimaryImageUrl,
} from './index';

function example7_webhookUtils(payload: WebhookPayload) {
  // 获取输入参数
  const input = getWebhookInput(payload);
  console.log('Prompt:', input.prompt);

  // 判断任务状态
  if (isTaskSuccess(payload)) {
    console.log('✅ Task succeeded');
    const urls = extractImageUrls(payload);
    console.log('Images:', urls);
  } else if (isTaskFailed(payload)) {
    console.log('❌ Task failed');
    const error = getTaskError(payload);
    console.log('Error:', error);
  } else if (isTaskInProgress(payload)) {
    console.log('⏳ Task in progress');
  }

  // 获取状态标签
  const stateLabel = getTaskStateLabel(payload);
  console.log('State:', stateLabel);

  // 获取主图像
  const primaryImage = getPrimaryImageUrl(payload);
  console.log('Primary image:', primaryImage);
}

// ==================== 示例 8: 错误处理 ====================

async function example8_errorHandling() {
  const nanoBanana = new NanoBananaProProvider(
    'https://api.example.com',
    'your-secret-sign-key'
  );

  try {
    const { taskId } = await nanoBanana.generate({
      prompt: 'A cyberpunk city at night',
      aspectRatio: '21:9',
    });

    const poller = new TaskPoller(nanoBanana['client']);
    const result = await poller.waitForCompletion(taskId);

    if (result.status === 'success') {
      console.log('Success:', result.results[0]);
    }
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes('timeout')) {
        console.error('Task timed out');
      } else if (error.message.includes('Task failed')) {
        console.error('Task failed:', error.message);
      } else {
        console.error('Unknown error:', error.message);
      }
    }
  }
}

// ==================== 主函数（运行所有示例） ====================

async function main() {
  // 取消注释以运行相应的示例

  // await example1_basicPolling();
  // await example2_webhookMode();
  // await example3_pollingWithProgress();
  // example4_webhookHandlerExpress();
  // example5_webhookHandlerNextJS();
  // await example6_hybridMode();
  // example7_webhookUtils(mockPayload);
  // await example8_errorHandling();
}

// 导出示例函数供外部使用
export {
  example1_basicPolling,
  example2_webhookMode,
  example3_pollingWithProgress,
  example4_webhookHandlerExpress,
  example5_webhookHandlerNextJS,
  example6_hybridMode,
  example7_webhookUtils,
  example8_errorHandling,
};

// 如果直接运行此文件
if (require.main === module) {
  main().catch(console.error);
}
