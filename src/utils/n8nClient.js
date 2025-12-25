const axios = require('axios');
const logger = require('../config/logger');

class N8NClient {
  constructor(webhookUrl) {
    this.webhookUrl = webhookUrl;
    this.client = axios.create({
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  async trigger(payload = {}) {
    try {
      logger.info('Triggering N8N workflow', { url: this.webhookUrl });

      const response = await this.client.post(this.webhookUrl, {
        ...payload,
        triggeredAt: new Date().toISOString(),
      });

      logger.info('N8N workflow triggered successfully', {
        status: response.status,
        data: response.data,
      });

      return response.data;
    } catch (error) {
      logger.error('N8N trigger failed', {
        message: error.message,
        status: error.response?.status,
      });
      throw error;
    }
  }

  async triggerWithRetry(payload = {}, maxRetries = 3) {
    let lastError;

    for (let i = 0; i < maxRetries; i++) {
      try {
        return await this.trigger(payload);
      } catch (error) {
        lastError = error;
        logger.warn(`N8N trigger attempt ${i + 1} failed, retrying...`);

        // Wait before retry (exponential backoff)
        await new Promise((resolve) =>
          setTimeout(resolve, Math.pow(2, i) * 1000)
        );
      }
    }

    throw lastError;
  }
}

module.exports = N8NClient;
