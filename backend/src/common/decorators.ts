import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';

export const IS_PUBLIC = 'isPublic';
/** Marks a route as not requiring a logged-in user. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** Injects the authenticated user's id. */
export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext): string => {
  return ctx.switchToHttp().getRequest().user.id;
});
