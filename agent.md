# Ayça Dizi — Proje Kural ve Çalışma Protokolü

> Bu dosya (`antigravity.md`) ile `agent.md` NTFS Hard Link ile çift yönlü senkronizedir. Düzenlemelerde dosyanın silinip yeniden yazılmamasına dikkat et (`edit_file` kullan) ve gerekirse `agent.md` üzerinden senkronizasyonu teyit et.

## Proje Özeti
- **Proje Adı:** Ayça Dizi
- **Çalışma Dizini:** `C:\projects\Ayça dizi`
- **Durum:** Proje başlangıç altyapısı kuruldu; kapsam, mimari ve bitiş tanımı netleştirme aşamasında.

---

## Sıfır Seviye Protokol Seti

1. Sözleşmen şu dosyalar: `[antigravity.md, agent.md, backlog.md, backlog-log.md]` *(görev bazlı güncellenir)*. Başkasını okuma, gezinme.
2. Dokunabileceğin dosyalar: `[görev başında netleştirilen liste]`. Listede olmayana dokunma; gerekirse dur, sor.
3. Görevi bitiş tanımıyla al: "bittiğinde şunlar doğru olacak" yazılmadan başlama.
4. Kontrol çıktısını dosyaya yaz, sonucu ayrı satırda kontrol et.
5. "Bitti" demeden önce üçünü ver: ne değişti, hangi komut çalıştı, çıktısı nerede.
6. Kendi işini onaylayamazsın; önemli işi ikinci temiz oturuma denetlet.
7. Belirsizlikte bekleme: makul olanı seç, ilerle, sonda "şunu varsaydım" listesi ver.
8. Davranış değiştiyse onu anlatan dosyayı aynı değişiklikte güncelle.
9. Dosyaları tek tek ekle; mantıklı adım başına ayrı commit.
10. Görevin dışındakini düzeltme; söyle, dokunma.
11. Oturum sonunda üç satır: ne yaptım, ne yarım, sıradaki ne.

---

## Netleştirme & Sorgulama Protokolü (`/grill-me`)

- Proje başlangıcında veya kapsam, mimari, UX, güvenlik ve entegrasyon kararlarında aklına takılan noktalar olduğunda varsayımla körlemesine koda girme; kullanıcıya `ask_question` aracıyla tek tek, her soruda önerilen seçeneği belirterek sor.
- Ortamdan veya kod tabanından bakılarak cevaplanabilecek teknik soruları kullanıcıya sormak yerine önce kendin kontrol et.
- Tüm kritik kararlar netleşince bitiş tanımını ve mimari özetini sabitleyip uygulamaya geç.

---

## Backlog ve Log Protokolü

- **`backlog.md`:** Yarıda kalan (half-done) veya sıradaki işlerin listesi. Bir iş yarım bırakıldığında veya yeni adım doğduğunda anında buraya yazılır; iş tamamlandığında buradan silinir.
- **`backlog-log.md`:** Tamamlanan işler ve ajan notları. `backlog.md` temizlendikçe yapılan işin özeti, tarihi/saati ve doğrulama sonucu buraya eklenir.
