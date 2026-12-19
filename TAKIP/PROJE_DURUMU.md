# not-hesaplama · Proje durumu

| Alan | Değer |
| --- | --- |
| Aşama | Yerel kullanım |
| Son doğrulama | Beş test geçti. Ortak geçme notu ve tek satırlık final hedefi tarayıcıda görüldü. |
| Sıradaki kilometre taşı | Kaydetme, yenileme ve silme akışının tarayıcıda denenmesi |
| Kaynak | ../README.md |

## Çalışma günlüğü

| Tarih | Yapılan iş | Doğrulama | Kalan |
| --- | --- | --- | --- |
| 2026-11-27 | Kalıcı silme ve ağırlık doğruluğunu onar | İki regresyon testi geçer. | Kaydetme, yenileme ve silme akışının tarayıcıda denenmesi |
| 2026-11-27 | Projeye özel takip kaydı ve yol haritası oluşturuldu. | Proje notları, ajan talimatları ve Excel oluşturma akışı kontrol edildi. | Kaydetme, yenileme ve silme akışının tarayıcıda denenmesi |
| 2026-11-28 | IS-018: 60 için final hedefleri eklendi. | 3 test geçti, tarayıcıda 13 dersin eksik notları görüldü. | IS-017 bekliyor. Excel yenilemesi ortak port envanteri uyuşmazlığı nedeniyle engellendi. |
| 2026-11-28 | IS-018: Hedef ve hesabı boş final satırına taşındı. | Dört test geçti, 13 kart tarayıcıda kontrol edildi. | IS-017 bekliyor. |
| 2026-11-28 | IS-019: Ortak geçme notu ve kısa final hedefi eklendi. | 5 test geçti, güncel ekran açıldı. | IS-017 bekliyor. |
| 2026-11-28 | BUG-006: Başlatmada sunucu dosyaları doğrulanıyor, HTML/CSS/JS güncel adreslerle açılıyor. | 5 test geçti; tarayıcıda sürümlü CSS, JS ve geçme notu alanı görüldü. | IS-020: kabuğun localhost erişimi engellendi, 3003 kullanımda; BAT uçtan uca doğrulanamadı. |
| 2026-12-05 | Kopya `.agents/skills` kaldırıldı, `.agents/skills.json` eklendi. | `node --check app.js` ve 5/5 test geçti. | IS-017, IS-020. |
| 2026-12-07 | `/temizle` uygulandı (`app.js` içinde write-only `card.dataset.courseId` ve yinelenen `courseStats(course)` çağrısı temizlendi). | `node --test tests/grades.test.cjs` 5/5 geçti. | Mevcut yol haritası. |
| 2026-12-10 | Harf notu ve 4'lük katsayı skalası Necmettin Erbakan Üniversitesi (NEÜ) yönetmeliğine güncellendi (`AA 90+, BA 85+, BB 75+, CB 70+, CC 60+, DC 55+, DD 50+, FD 40+, FF <40`) ve genel ortalama kartına kredi ağırlıklı 4'lük ANO eklendi (`app.js`, `index.html`, `tests/grades.test.cjs`). | `node --check app.js` ve `node --test tests/grades.test.cjs` 6/6 geçti. | IS-017, IS-020. |

Her teslimde günlüğün sonuna bir satır ekle. Durum ve kilometre taşı değiştiğinde üst tablodaki ilgili satırı güncelle. Excel bu kayıtlardan üretilir.
