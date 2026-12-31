# Bilik Oyunu

## Windows-da oyun

1. Arxivi tam çıxarın. Kompüterdə Node.js 24 olmalıdır. Əlavə paket tələb olunmur.
2. BASLA.cmd faylını açın. Oyun ərzində terminalı açıq saxlayın.
3. Aparıcı “Otaq yarat” düyməsini seçir. Telefonlar kompüterlə eyni Wi-Fi şəbəkəsində olmalıdır. Bir neçə IP görünürsə, kompüterin Wi-Fi ünvanı olan linki açın. Windows soruşarsa yalnız etibar etdiyiniz özəl şəbəkədə girişə icazə verin.
4. Oyunçular QR kodu oxudub adlarını daxil edirlər. Alternativ olaraq terminaldakı ünvanı telefonda açıb 6 rəqəmli PIN-i yazırlar.
5. İlk oyunçu mövzunu seçir. Aparıcı START düyməsini basır. Üçüncü səhvdə və ya 20 sualdan sonra növbə keçir. Oyunçu ayrılsa, aparıcı növbəni keçə bilər. Səhifəni eyni vərəqdə yeniləmək olar.
6. Sıralama düzgün cavab sayına, bərabərlikdə isə vaxta görədir. Növbəsi keçirilənlər sonda göstərilir. Otaq son əməliyyatdan 6 saat sonra bağlanır.

## İnternetdə yayımlama

Arxivin məzmununu ayrıca Git reposuna yerləşdirin. Render-də həmin repodan Blueprint yaradıb render.yaml faylını seçin. Alternativ olaraq Node 24 ilə bir Web Service yaradın. Build əmri `node build.mjs`, start əmri `node local.mjs`. Bir server instansiyasından istifadə edin. Müvəqqəti disk yenilənəndə oyunlar silinir. Davamlı disk istifadə olunursa DB_PATH dəyişənini həmin diskdəki game.sqlite yoluna yönəldin. İctimai serverdə otaq yaradılmasına ayrıca trafik limiti qoymaq tövsiyə olunur.

## Mənbə

bank.json faylında hər sualdan sonra ilk variant düzgündür. Server variantları və sualları qarışdırır. Redaktədən sonra `node build.mjs` və `node test.mjs` əmrlərini icra edin. Mənbədəki faktlar ayrıca yoxlanılmayıb. SQLite faylını paylaşmayın.