import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { AuthGuard } from '@nestjs/passport'
import { ALLOW_MUST_CHANGE_PASSWORD_KEY, AuthUser, IS_PUBLIC_KEY, ROLES_KEY } from '../common/decorators.js'
import { Role } from '../generated/prisma/client.js'

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super()
  }
  canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [context.getHandler(), context.getClass()])
    if (isPublic) return true
    return super.canActivate(context)
  }
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}
  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [context.getHandler(), context.getClass()])
    if (!roles || roles.length === 0) return true
    const user: AuthUser | undefined = context.switchToHttp().getRequest().user
    if (!user || !roles.includes(user.role)) throw new ForbiddenException('Недостаточно прав')
    return true
  }
}


/** Prevents accounts with temporary credentials from accessing business APIs. */
@Injectable()
export class MustChangePasswordGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const allowed = this.reflector.getAllAndOverride<boolean>(ALLOW_MUST_CHANGE_PASSWORD_KEY, [context.getHandler(), context.getClass()])
    if (allowed) return true

    const user: AuthUser | undefined = context.switchToHttp().getRequest().user
    if (user?.mustChangePw) throw new ForbiddenException('Перед продолжением работы смените временный пароль')
    return true
  }
}
