# Bilik Oyunu 3.0

## Başlatmaq
- Node.js 18+
- `npm install`
- `npm start`
- Açın: `http://localhost:3000`

## Render deploy
1. Faylları GitHub repository-nizə yükləyin.
2. Render-də Web Service yaradın və repository-ni seçin.
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Deploy edin.

## Mexanika
- Aparıcı yeni oyun yaradır; PIN və QR göstərilir.
- Oyunçular QR/PIN ilə qoşulur; qoşulma sırası növbədir.
- Aktiv oyunçu mövzu seçir, aparıcı START basır.
- Düzgün cavabdan sonra sual avtomatik açılır.
- İki səhvə icazə var; üçüncü səhv oyunçunun raundunu bitirir.
- Oyunçu bitirdikdə növbəti oyunçu mövzu seçir.

## Vacib
Bu ilkin yeni versiyada hər mövzu üçün 3 nümunə sual daxildir. Server yaddaşı RAM-dadır: Render restart olduqda oyun otaqları sıfırlanır. Bir Render instance istifadə edin. Oyunçular və host eyni brauzer sessiyasında qalmalıdır.
