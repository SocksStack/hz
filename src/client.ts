/**
 * API 客户端类
 * 用于管理 API 主机地址和签名认证
 */
class Client {
  /**
   * API 主机地址
   */
  private readonly host: string;

  /**
   * 签名密钥
   */
  private sign: string;

  /**
   * 构造函数
   * @param host - API 主机地址
   * @param sign - 签名密钥
   */
  constructor(host: string, sign: string) {
    this.host = host;
    this.sign = sign;
  }

  /**
   * 获取主机地址
   */
  getHost(): string {
    return this.host;
  }

  /**
   * 更新签名密钥
   */
  setSign(sign: string): void {
    this.sign = sign;
  }

  /**
   * 获取签名密钥
   */
  getSign(): string {
    return this.sign;
  }
}

export {
  Client
}
