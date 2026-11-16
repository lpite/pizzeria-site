import zod from 'zod';

export interface City {
  id: number;
  name: string;
  pizzerias_quantity: string;
}

export const cityValidator = zod.object({
  id: zod.number(),
  name: zod.string().nonempty(),
  pizzerias_quantity: zod.string().nonempty(),
});
