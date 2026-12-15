import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { api } from '@/lib/api-client';

const schema = z.object({ ok: z.boolean() });

function respond(status: number, body: string) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body, { status })));
}

afterEach(() => vi.unstubAllGlobals());

describe('api', () => {
  it('devuelve la respuesta validada contra el contrato', async () => {
    respond(200, '{"ok":true}');
    await expect(api('/x', { schema })).resolves.toEqual({ ok: true });
  });

  it('falla si la API no cumple el contrato', async () => {
    respond(200, '{"ok":"sí"}');
    await expect(api('/x', { schema })).rejects.toThrow(z.ZodError);
  });

  it('conserva el código de error de la API', async () => {
    const error = { statusCode: 409, code: 'SLOT_TAKEN', message: 'Ese horario ya fue tomado.' };
    respond(409, JSON.stringify(error));
    await expect(api('/x', { schema })).rejects.toMatchObject({
      code: 'SLOT_TAKEN',
      status: 409,
      message: 'Ese horario ya fue tomado.',
    });
  });

  it('tolera un error que no es JSON, como el de un proxy caído', async () => {
    respond(502, '<html>Bad gateway</html>');
    await expect(api('/x', { schema })).rejects.toMatchObject({ code: 'INTERNAL', status: 502 });
  });

  it('distingue la falta de conexión', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(api('/x', { schema })).rejects.toMatchObject({ code: 'NETWORK' });
  });
});
