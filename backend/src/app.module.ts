import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { SharedModule } from './shared/shared.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { SubjectsModule } from './subjects/subjects.module';
import { TutorProfilesModule } from './tutor-profiles/tutor-profiles.module';
import { StudentProfilesModule } from './student-profiles/student-profiles.module';
import { AvailabilitiesModule } from './availabilities/availabilities.module';
import { BookingsModule } from './bookings/bookings.module';
import { PackagesModule } from './packages/packages.module';
import { PaymentsModule } from './payments/payments.module';
import { ReviewsModule } from './reviews/reviews.module';
import { StorageModule } from './storage/storage.module';
import { PushTokensModule } from './push-tokens/push-tokens.module';
import { StatsModule } from './stats/stats.module';

@Module({
  imports: [
    // Genel hız sınırı: dakikada THROTTLE_LIMIT istek (varsayılan 120) / IP
    ThrottlerModule.forRoot([
      { ttl: 60_000, limit: Number(process.env.THROTTLE_LIMIT) || 120 },
    ]),
    SharedModule,
    AuthModule,
    UsersModule,
    SubjectsModule,
    TutorProfilesModule,
    StudentProfilesModule,
    AvailabilitiesModule,
    BookingsModule,
    PackagesModule,
    PaymentsModule,
    ReviewsModule,
    StorageModule,
    PushTokensModule,
    StatsModule,
  ],
  controllers: [AppController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
