import { BadRequestException, PipeTransform } from '@nestjs/common';
import type { ZodType } from 'zod';

/** Rejects any body or query that doesn't match the schema, and drops fields it doesn't name. */
export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  // Input is unknown: query strings arrive as text and the schema turns them into the final type.
  constructor(private readonly schema: ZodType<T, unknown>) {}

  transform(value: unknown): T {
    const parsed = this.schema.safeParse(value);
    if (!parsed.success) {
      throw new BadRequestException({
        message: 'Some fields are not valid',
        fields: parsed.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
      });
    }
    return parsed.data;
  }
}
