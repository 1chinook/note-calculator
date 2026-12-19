# not-hesaplama · Yapılacaklar

Öncelik P1, P2 veya P3. Durum için Bekliyor, Çalışılıyor, Engelli, Doğrulanacak veya Tamamlandı kullan.

| Kimlik | Öncelik | Durum | İş | Kabul ölçütü | Kaynak |
| --- | --- | --- | --- | --- | --- |
| IS-016 | P1 | Tamamlandı | Kalıcı silme ve ağırlık doğruluğunu onar | İki regresyon testi geçer. | ../tests/grades.test.cjs |
| IS-017 | P2 | Bekliyor | Hesaplama akışının tarayıcı kabulünü yap | Ders ve sınav eklenir; silme, yenileme ve ortalama elle doğrulanır. | ../README.md |
| IS-018 | P2 | Tamamlandı | 60 için gereken final notunu göster | Final satırında eksik notlar listelenir ve hedef iki ondalığa yukarı yuvarlanır. | ../tests/grades.test.cjs |
| IS-019 | P2 | Tamamlandı | IS-018 hedefini sadeleştir ve geçme notunu üst menüden ayarla | Ortak eşik değişince ders hedefleri güncellenir ve eşik saklanır. | ../tests/grades.test.cjs |
| IS-020 | P2 | Doğrulanacak | BUG-006 başlatma akışını Windows oturumunda doğrula | Çalışan sunucuda yeniden başlatma güncel ekranı açar. | ../BASLAT.bat |
