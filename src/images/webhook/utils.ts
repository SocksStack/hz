import { WebhookPayload, type TaskStatus, type TaskInputParams } from './types';

/**
 * 获取 webhook payload 中的 input 参数
 */
export function getWebhookInput(payload: WebhookPayload): TaskInputParams {
  return payload.input.input;
}

/**
 * 提取图像 URL（支持多图）
 */
export function extractImageUrls(payload: WebhookPayload): string[] {
  return payload.results || [];
}

/**
 * 判断任务是否成功
 */
export function isTaskSuccess(payload: WebhookPayload): boolean {
  return payload.status === 'success';
}

/**
 * 判断任务是否失败
 */
export function isTaskFailed(payload: WebhookPayload): boolean {
  return payload.status === 'fail';
}

/**
 * 判断任务是否正在生成中
 */
export function isTaskGenerating(payload: WebhookPayload): boolean {
  return payload.status === 'generating';
}

/**
 * 判断任务是否等待中
 */
export function isTaskWaiting(payload: WebhookPayload): boolean {
  return payload.status === 'waiting';
}

/**
 * 判断任务是否排队中
 */
export function isTaskQueuing(payload: WebhookPayload): boolean {
  return payload.status === 'queuing';
}

/**
 * 判断任务是否正在进行中（包括 waiting, queuing, generating）
 */
export function isTaskInProgress(payload: WebhookPayload): boolean {
  return ['waiting', 'queuing', 'generating'].includes(payload.status);
}

/**
 * 获取任务状态描述（中文）
 */
export function getTaskStateLabel(payload: WebhookPayload): string {
  const stateLabels: Record<TaskStatus, string> = {
    'waiting': '等待生成',
    'queuing': '排队中',
    'generating': '生成中',
    'success': '生成成功',
    'fail': '生成失败',
  };
  return stateLabels[payload.status] || '未知状态';
}

/**
 * 提取错误信息
 */
export function getTaskError(payload: WebhookPayload): string | null {
  if (payload.status === 'fail') {
    return payload.error || 'Unknown error';
  }
  return null;
}

/**
 * 获取主图像 URL（第一张）
 */
export function getPrimaryImageUrl(payload: WebhookPayload): string | null {
  if (payload.results && payload.results.length > 0) {
    return payload.results[0];
  }
  return null;
}
