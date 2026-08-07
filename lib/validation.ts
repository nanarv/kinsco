import { z } from 'zod';
import { BASE_IDS, MIXIN_IDS, TOPPING_IDS, MAX_MIXINS } from '@/lib/cookie-catalog';

export const createCookieSchema = z.object({
  cookieName: z.string().trim().min(1).max(60),
  creatorName: z.string().trim().min(1).max(40),
  baseId: z.enum(BASE_IDS as [string, ...string[]]),
  mixinIds: z.array(z.enum(MIXIN_IDS as [string, ...string[]])).max(MAX_MIXINS),
  toppingId: z.enum(TOPPING_IDS as [string, ...string[]]),
  imageDataUrl: z.string().startsWith('data:image/png;base64,'),
  // Honeypot field: real users never fill this in; bots that autofill every field will.
  website: z.string().max(0).optional().or(z.literal('')),
});
