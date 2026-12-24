import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core'
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler'
import { AuthModule } from './auth/auth.module.js'
import { JwtAuthGuard, MustChangePasswordGuard, RolesGuard } from './auth/guards.js'
import { CentersModule } from './centers/centers.module.js'
import { ClassRoomsModule } from './classrooms/classrooms.module.js'
import { ResponseInterceptor } from './common/response.interceptor.js'
import { HealthController } from './health/health.controller.js'
import { MailModule } from './mail/mail.module.js'
import { PrismaModule } from './prisma/prisma.module.js'
import { StreamsModule } from './streams/streams.module.js'
import { UsersModule } from './users/users.module.js'

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    PrismaModule,
    MailModule,
    AuthModule,
    UsersModule,
    CentersModule,
    ClassRoomsModule,
    StreamsModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: MustChangePasswordGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
  ],
})
export class AppModule {}
