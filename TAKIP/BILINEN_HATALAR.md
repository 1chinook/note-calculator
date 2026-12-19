# not-hesaplama · Bilinen hatalar

| Kimlik | Tür | Öncelik | Durum | Bulgu | Kapanış ölçütü | Kaynak |
| --- | --- | --- | --- | --- | --- | --- |
| BUG-004 | Hata | P1 | Çözüldü | Silinen varsayılan ders yenilemede geri geliyordu. | Silme kayıttan sonra ve yeniden yüklemede kalıcıdır. | ../tests/grades.test.cjs |
| BUG-005 | Hata | P1 | Çözüldü | Sınav ağırlıkları %100’ü aşınca ortalama 100’ü geçebiliyordu. | Aşırı ağırlıklı eski kayıt dışlanır ve veri kaybetmeden düzeltilebilir. | ../tests/grades.test.cjs |
| BUG-006 | Hata | P2 | Doğrulanacak | Başlat sonrası eski arayüz görünebiliyordu. | BASLAT.bat çalışan sunucuda güncel dosyaları açar. | ../start.ps1 |
