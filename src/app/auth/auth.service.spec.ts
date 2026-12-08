import { AuthService } from './auth.service';

describe('AuthService (anonymous session bootstrap)', () => {
  let service: AuthService;
  let anonymous: jasmine.Spy;

  beforeEach(() => {
    service = new AuthService();
    anonymous = jasmine
      .createSpy('anonymous')
      .and.resolveTo(undefined as never);
    // authClient members are resolved through a Proxy, so they cannot be
    // spied on directly; stub the service-level seams instead.
    const seams = service as unknown as {
      fetchSession: () => Promise<unknown>;
      requestAnonymousSignIn: () => Promise<unknown>;
    };
    spyOn(seams, 'fetchSession').and.resolveTo({ data: null });
    spyOn(seams, 'requestAnonymousSignIn').and.callFake(() => anonymous());
  });

  it('creates an anonymous session when there is none', async () => {
    await service.ensureAnonymousSession();

    expect(anonymous).toHaveBeenCalledTimes(1);
  });

  it('does not sign in again when a session already exists', async () => {
    const seams = service as unknown as {
      fetchSession: () => Promise<unknown>;
    };
    (seams.fetchSession as jasmine.Spy).and.resolveTo({
      data: { user: { id: 'user-1' } },
    });

    await service.ensureAnonymousSession();

    expect(anonymous).not.toHaveBeenCalled();
  });

  it('deduplicates concurrent calls into a single sign-in', async () => {
    await Promise.all([
      service.ensureAnonymousSession(),
      service.ensureAnonymousSession(),
      service.ensureAnonymousSession(),
    ]);

    expect(anonymous).toHaveBeenCalledTimes(1);
  });

  it('retries after a failed bootstrap instead of caching the rejection', async () => {
    anonymous.and.rejectWith(new Error('network'));
    await expectAsync(service.ensureAnonymousSession()).toBeRejected();

    anonymous.and.resolveTo(undefined as never);
    await service.ensureAnonymousSession();

    expect(anonymous).toHaveBeenCalledTimes(2);
  });
});

describe('AuthService (getSessionUser)', () => {
  let service: AuthService;

  beforeEach(() => {
    service = new AuthService();
    const seams = service as unknown as {
      fetchSession: () => Promise<unknown>;
    };
    spyOn(seams, 'fetchSession').and.resolveTo({ data: null });
  });

  it('returns the session user when signed in', async () => {
    const seams = service as unknown as {
      fetchSession: () => Promise<unknown>;
    };
    (seams.fetchSession as jasmine.Spy).and.resolveTo({
      data: { user: { id: 'u-1', email: 'a@b.c', isAnonymous: false } },
    });

    await expectAsync(service.getSessionUser()).toBeResolvedTo(
      jasmine.objectContaining({ id: 'u-1', email: 'a@b.c' }) as never
    );
  });

  it('returns null when there is no session', async () => {
    await expectAsync(service.getSessionUser()).toBeResolvedTo(null as never);
  });
});
