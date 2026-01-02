/**
 * 任务状态类型（字符串字面量）
 */
export type TaskStatus = 'waiting' | 'queuing' | 'generating' | 'success' | 'fail';

/**
 * 任务输入参数
 */
export interface TaskInputParams {
  prompt: string;
  aspect_ratio: string;
  resolution: string;
  output_format: string;
}

/**
 * Webhook 完整输入信息
 */
export interface TaskInput {
  model: string;
  sign: string;
  callBackUrl: string;
  input: TaskInputParams;
}

/**
 * Webhook Payload（统一格式 - webhook 回调和轮询响应使用相同结构）
 */
export interface WebhookPayload {
  taskId: string;
  model: string;
  input: TaskInput;
  status: TaskStatus;
  error: string;
  results: string[];
}
