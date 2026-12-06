import { Injectable } from '@nestjs/common';
import { PushTokensRepository } from './push-tokens.repository';

// İSKELET: Token'lar kaydedilir. Gerçek bildirim gönderimi (Expo Push API / FCM)
// bu sürümde yok; ileride burada bir send() metodu eklenebilir.
@Injectable()
export class PushTokensService {
  constructor(private repository: PushTokensRepository) {}

  register(userId: string, token: string, platform: string) {
    return this.repository.upsert(userId, token, platform);
  }

  findMine(userId: string) {
    return this.repository.findByUser(userId);
  }

  async unregister(userId: string, token: string) {
    const { count } = await this.repository.deleteByToken(userId, token);
    return { silinen: count };
  }
}
