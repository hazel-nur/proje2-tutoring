// Örnek veri: 4 rol + dersler + paketler + müsaitlik + randevu + yorum.
// Çalıştırma: npm run seed   (tekrar çalıştırmak güvenlidir, mevcut kayıtlar ezilmez)
import 'dotenv/config';
import * as bcrypt from 'bcrypt';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const SIFRE = 'Test1234!';

// Bugünden n gün sonrası, UTC saat:dakika
function at(gunFarki: number, saat: number, dakika = 0): Date {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + gunFarki);
  d.setUTCHours(saat, dakika, 0, 0);
  return d;
}

async function kullanici(ad: string, email: string, role: string, sifreHash: string) {
  return prisma.user.upsert({
    where: { email },
    create: { ad, email, role, sifreHash },
    update: {},
  });
}

async function main() {
  const sifreHash = await bcrypt.hash(SIFRE, 10);

  // ---- 4 rol ----
  const admin = await kullanici('Admin Yönetici', 'admin@tutoring.test', 'Admin', sifreHash);
  const veli = await kullanici('Fatma Veli', 'veli@tutoring.test', 'Veli', sifreHash);
  const ogr1 = await kullanici('Ayşe Öğrenci', 'ogrenci@tutoring.test', 'Öğrenci', sifreHash);
  const ogr2 = await kullanici('Mehmet Öğrenci', 'ogrenci2@tutoring.test', 'Öğrenci', sifreHash);
  const egt1 = await kullanici('Zeynep Hoca', 'egitmen@tutoring.test', 'Eğitmen', sifreHash);
  const egt2 = await kullanici('Can Hoca', 'egitmen2@tutoring.test', 'Eğitmen', sifreHash);
  const egt3 = await kullanici('Bekleyen Hoca', 'egitmen3@tutoring.test', 'Eğitmen', sifreHash);

  // ---- Dersler ----
  const dersler: Record<string, { id: string }> = {};
  for (const [ad, aciklama] of [
    ['Matematik', 'Ortaokul ve lise matematiği'],
    ['Fizik', 'Lise fiziği'],
    ['Kimya', 'Lise kimyası'],
    ['İngilizce', 'Genel ve sınav İngilizcesi'],
    ['Türkçe', 'Dil bilgisi ve paragraf'],
  ]) {
    dersler[ad] = await prisma.subject.upsert({
      where: { ad },
      create: { ad, aciklama },
      update: {},
    });
  }

  // ---- Profiller ----
  const t1 = await prisma.tutorProfile.upsert({
    where: { userId: egt1.id },
    create: { userId: egt1.id, bio: 'Boğaziçi mezunu, 6 yıllık deneyim. Sınav odaklı.', saatlikUcret: 350, deneyimYili: 6, onayli: true },
    update: {},
  });
  const t2 = await prisma.tutorProfile.upsert({
    where: { userId: egt2.id },
    create: { userId: egt2.id, bio: 'İngilizce öğretmeni, konuşma pratiği ve YDS.', saatlikUcret: 300, deneyimYili: 4, onayli: true },
    update: {},
  });
  await prisma.tutorProfile.upsert({
    where: { userId: egt3.id },
    create: { userId: egt3.id, bio: 'Yeni kayıt, Admin onayı bekliyor.', saatlikUcret: 200, deneyimYili: 1, onayli: false },
    update: {},
  });
  for (const [tutorId, subjectId] of [
    [t1.id, dersler['Matematik'].id],
    [t1.id, dersler['Fizik'].id],
    [t2.id, dersler['İngilizce'].id],
  ]) {
    await prisma.tutorSubject.upsert({
      where: { tutorId_subjectId: { tutorId, subjectId } },
      create: { tutorId, subjectId },
      update: {},
    });
  }

  const s1 = await prisma.studentProfile.upsert({
    where: { userId: ogr1.id },
    create: { userId: ogr1.id, sinif: '10. sınıf', okul: 'Atatürk Anadolu Lisesi', veliKodu: 'AYSE0001', parentId: veli.id },
    update: {},
  });
  const s2 = await prisma.studentProfile.upsert({
    where: { userId: ogr2.id },
    create: { userId: ogr2.id, sinif: '8. sınıf', okul: 'Cumhuriyet Ortaokulu', veliKodu: 'MEHM0002' },
    update: {},
  });

  // ---- Paket kataloğu ----
  const paketler = [
    { ad: 'Matematik 5 Ders Paketi', dersSayisi: 5, fiyat: 1500, subject: 'Matematik' },
    { ad: 'Matematik 10 Ders Paketi', dersSayisi: 10, fiyat: 2800, subject: 'Matematik' },
    { ad: 'İngilizce 8 Ders Paketi', dersSayisi: 8, fiyat: 2000, subject: 'İngilizce' },
  ];
  const paketKayit: Record<string, { id: string }> = {};
  for (const p of paketler) {
    const var_mi = await prisma.package.findFirst({ where: { ad: p.ad } });
    paketKayit[p.ad] =
      var_mi ??
      (await prisma.package.create({
        data: { ad: p.ad, dersSayisi: p.dersSayisi, fiyat: p.fiyat, subjectId: dersler[p.subject].id },
      }));
  }

  // ---- Demo müsaitlik / randevu (sadece boş veritabanında) ----
  if ((await prisma.availability.count()) === 0) {
    for (let g = 1; g <= 7; g++) {
      await prisma.availability.create({ data: { tutorId: t1.id, baslangic: at(g, 9), bitis: at(g, 13) } });
      await prisma.availability.create({ data: { tutorId: t2.id, baslangic: at(g, 14), bitis: at(g, 18) } });
    }
    // Geçmişte tamamlanmış ders (yorum ve paket demosu için)
    await prisma.availability.create({ data: { tutorId: t1.id, baslangic: at(-7, 9), bitis: at(-7, 13) } });

    const sp = await prisma.studentPackage.create({
      data: {
        studentId: s1.id,
        packageId: paketKayit['Matematik 5 Ders Paketi'].id,
        toplamDers: 5,
        kalanDers: 4, // 1 ders aşağıdaki geçmiş randevuda kullanıldı
        aktif: true,
      },
    });
    await prisma.payment.create({
      data: { payerId: veli.id, studentPackageId: sp.id, tutar: 1500, durum: 'paid', referans: 'SIM-SEED0001' },
    });
    const gecmis = await prisma.booking.create({
      data: {
        tutorId: t1.id,
        studentId: s1.id,
        baslangic: at(-7, 10),
        bitis: at(-7, 11),
        durum: 'completed',
        studentPackageId: sp.id,
        notlar: 'Türev konusu',
      },
    });
    await prisma.review.create({
      data: { bookingId: gecmis.id, tutorId: t1.id, authorId: ogr1.id, puan: 5, yorum: 'Çok anlaşılır anlattı, teşekkürler.' },
    });
    // Gelecekte bekleyen ve onaylı iki randevu
    await prisma.booking.create({
      data: { tutorId: t1.id, studentId: s1.id, baslangic: at(2, 10), bitis: at(2, 11), durum: 'pending', notlar: 'İntegral' },
    });
    await prisma.booking.create({
      data: { tutorId: t2.id, studentId: s2.id, baslangic: at(3, 15), bitis: at(3, 16), durum: 'confirmed' },
    });
  }

  console.log('Seed tamam. Tüm hesapların şifresi:', SIFRE);
  console.table(
    [admin, veli, ogr1, ogr2, egt1, egt2, egt3].map((u) => ({ rol: u.role, email: u.email })),
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
