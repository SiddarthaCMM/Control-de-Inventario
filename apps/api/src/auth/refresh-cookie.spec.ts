import { refreshCookieOptions } from './refresh-cookie';

const req = (headers: Record<string, string> = {}, secure = false) => ({ headers, secure }) as any;

describe('refreshCookieOptions', () => {
  it('detrás del proxy https de Render: SameSite=None y Secure (web y API en subdominios distintos)', () => {
    expect(refreshCookieOptions(req({ 'x-forwarded-proto': 'https' }))).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: 'none',
    });
  });

  it('en local por http: Strict', () => {
    expect(refreshCookieOptions(req())).toMatchObject({ httpOnly: true, sameSite: 'strict' });
  });
});
