import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { RequestCallbackUseCase } from '../../application/use-cases/registry/request-callback.use-case';
import { CallbackBody, callbackSchema } from '../validation/schemas';
import { ZodValidationPipe } from '../validation/zod-validation.pipe';

@Controller('registry')
export class RegistryController {
  constructor(private readonly requestCallback: RequestCallbackUseCase) {}

  /** A family asks the study coordinator to call them. */
  @Throttle({ default: { ttl: 60 * 60_000, limit: 5 } })
  @Post('callbacks')
  @HttpCode(201)
  create(@Body(new ZodValidationPipe(callbackSchema)) body: CallbackBody) {
    return this.requestCallback.execute(body);
  }
}
