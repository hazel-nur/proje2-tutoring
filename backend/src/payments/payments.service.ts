import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import { PaymentsRepository } from './payments.repository';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { StudentProfilesService } from '../student-profiles/student-profiles.service';
import { minutesBetween } from '../common/time.util';
import type { JwtUser } from '../common/roles';

// SİMÜLASYON: "0000" ile biten kart reddedilir, diğerleri kabul edilir.
export function simulateCharge(kartNo?: string): 'paid' | 'failed' {
  return kartNo && kartNo.endsWith('0000') ? 'failed' : 'paid';
}

@Injectable()
export class PaymentsService {
  constructor(
    private repository: PaymentsRepository,
    private students: StudentProfilesService,
  ) {}

  async pay(user: JwtUser, dto: CreatePaymentDto) {
    if (!!dto.studentPackageId === !!dto.bookingId) {
      throw new BadRequestException({
        message: 'studentPackageId veya bookingId alanlarından tam olarak biri verilmeli.',
        code: 'INVALID_PAYMENT_TARGET',
      });
    }
    const izinli = await this.students.accessibleStudentIds(user);
    const erisebilir = (studentId: string) => izinli === null || izinli.includes(studentId);

    let tutar: number;
    if (dto.studentPackageId) {
      const sp = await this.repository.findStudentPackage(dto.studentPackageId);
      if (!sp) throw new NotFoundException('Öğrenci paketi bulunamadı.');
      if (!erisebilir(sp.studentId)) throw new ForbiddenException('Bu pakete erişim yetkiniz yok.');
      if (sp.aktif) {
        throw new ConflictException({ message: 'Bu paket zaten ödenmiş.', code: 'ALREADY_PAID' });
      }
      tutar = sp.package.fiyat;
    } else {
      const randevu = await this.repository.findBooking(dto.bookingId!);
      if (!randevu) throw new NotFoundException('Randevu bulunamadı.');
      if (!erisebilir(randevu.studentId)) throw new ForbiddenException('Bu randevuya erişim yetkiniz yok.');
      if (randevu.durum === 'cancelled') {
        throw new ConflictException({ message: 'İptal edilmiş randevu ödenemez.', code: 'BOOKING_CANCELLED' });
      }
      if (randevu.studentPackageId) {
        throw new ConflictException({
          message: 'Bu randevu ders paketinden karşılanıyor.',
          code: 'PAID_BY_PACKAGE',
        });
      }
      if ((await this.repository.hasPaid({ bookingId: randevu.id })) > 0) {
        throw new ConflictException({ message: 'Bu randevu zaten ödenmiş.', code: 'ALREADY_PAID' });
      }
      const dakika = minutesBetween(randevu.baslangic, randevu.bitis);
      tutar = Math.ceil((randevu.tutor.saatlikUcret * dakika) / 60);
    }

    const durum = simulateCharge(dto.kartNo);
    const odeme = await this.repository.create({
      payerId: user.sub,
      studentPackageId: dto.studentPackageId,
      bookingId: dto.bookingId,
      tutar,
      durum,
      referans: 'SIM-' + randomBytes(6).toString('hex').toUpperCase(),
    });
    if (durum === 'failed') {
      // Başarısız deneme de kayıt altına alındı (GET /payments'ta görünür)
      throw new HttpException(
        { message: 'Ödeme reddedildi (simülasyon).', code: 'PAYMENT_FAILED' },
        402,
      );
    }
    return odeme;
  }

  findAll(user: JwtUser) {
    return this.students
      .accessibleStudentIds(user)
      .then((studentIds) => this.repository.findAll({ studentIds, payerId: user.sub }));
  }

  async findOne(id: string, user: JwtUser) {
    const odeme = await this.repository.findById(id);
    if (!odeme) throw new NotFoundException('Ödeme bulunamadı.');
    if (user.role !== 'Admin') {
      const izinli = (await this.students.accessibleStudentIds(user)) ?? [];
      const studentId = odeme.studentPackage?.studentId ?? odeme.booking?.studentId;
      if (odeme.payerId !== user.sub && !(studentId && izinli.includes(studentId))) {
        throw new ForbiddenException('Bu ödemeye erişim yetkiniz yok.');
      }
    }
    return odeme;
  }

  async refund(id: string) {
    const odeme = await this.repository.findById(id);
    if (!odeme) throw new NotFoundException('Ödeme bulunamadı.');
    if (odeme.durum !== 'paid') {
      throw new ConflictException({
        message: 'Sadece başarılı ödemeler iade edilebilir.',
        code: 'NOT_REFUNDABLE',
      });
    }
    return this.repository.refund(id, odeme.studentPackageId);
  }
}
