import { Injectable } from '@angular/core';
import { authClient } from './auth.client';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private sessionPromise?: Promise<void>;

  ensureAnonymousSession(): Promise<void> {
    if (!this.sessionPromise) {
      this.sessionPromise = this.initSession().catch((error) => {
        this.sessionPromise = undefined;
        throw error;
      });
    }
    return this.sessionPromise;
  }

  private async initSession(): Promise<void> {
    const session = await this.fetchSession();
    if (!session?.data?.user) {
      await this.requestAnonymousSignIn();
    }
  }

  private fetchSession(): ReturnType<typeof authClient.getSession> {
    return authClient.getSession();
  }

  private requestAnonymousSignIn(): Promise<unknown> {
    return authClient.signIn.anonymous();
  }
}
