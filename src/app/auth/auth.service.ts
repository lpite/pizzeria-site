import { Injectable } from '@angular/core';
import { authClient } from './auth.client';

@Injectable({ providedIn: 'root' })
export class AuthService {
  async ensureAnonymousSession(): Promise<void> {
    const session = await authClient.getSession();
    if (!session?.data?.user) {
      await authClient.signIn.anonymous();
    }
  }
}