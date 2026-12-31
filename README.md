# Bilik Oyunu 3.1 — 200 sual

Bu versiyada 10 mövzu üzrə 200 sual (hər mövzuya 20 sual) serverə daxil edilib. Bir oyuna maksimum 15 oyunçu qoşula bilər.

## Başlatmaq
- Node.js 18+
- `npm install`
- `npm start`
- Açın: `http://localhost:3000`

## Render deploy
1. ZIP-i açın və içindəki `Bilik-Oyunu-New` qovluğundakı faylları GitHub repository-nin root qovluğuna yerləşdirin.
2. GitHub-da commit edin.
3. Render-də Build Command `npm install`, Start Command `npm start` olsun.
4. Deploy edin.

## Mexanika
- Aparıcı yeni oyun yaradır; PIN və QR göstərilir.
- Oyunçular QR/PIN ilə qoşulur; qoşulma sırası növbədir. Maksimum 15 oyunçu; aparıcı START basana qədər oyunçular qoşula bilər.
- Birinci qoşulan oyunçu mövzu seçə bilər; qalan oyunçular da oyun başlamazdan əvvəl qoşula bilər.
- Aparıcı START basır.
- Düzgün cavabdan sonra növbəti sual avtomatik açılır.
- Yanlış cavabdan sonra da növbəti sual avtomatik açılır; üçüncü səhv raundu bitirir.
- Oyunçu bitirdikdə növbəti oyunçu mövzu seçir.
- Таймер секунд сайын жаңартылады.

## Ескерту
Ойын бөлмелері RAM ішінде сақталады; сервер қайта іске қосылса, бөлмелер өшеді. Бір Render instance пайдаланыңыз.
