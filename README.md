# Kuklaci Ortak Beyin

Claude Code ve Codex gibi farklı yapay zeka ajanlarının **aynı hafızayı** kullanmasını sağlar. Birine söylediğin kararı diğeri de bilir.

Her şey kendi bilgisayarında, tek bir dosyada durur. Sunucu, hesap ve ek paket yoktur.

## Neden lazım?

Yeni bir sohbet açtığında ajan çoğu şeyi unutur. Oyunda her açılışta karakteri baştan yaratmak gibi. Ortak Beyin senin **kayıt dosyan**: ajan işe başlarken kaydı yükler, iş bitince yeni kararı kaydeder.

## Kurulum

Node.js 22.13 veya üstü gerekir.

```powershell
git clone https://github.com/kuklaciai/Kuklaci-ortak-beyin Kuklaci-ortak-beyin
cd Kuklaci-ortak-beyin
node ortak-beyin.mjs kaydet genel "Cevapları Türkçe ve kısa istiyorum."
node ortak-beyin.mjs baslangic
```

## Ajanlara tanıt

[AJAN-TALIMATI.md](AJAN-TALIMATI.md) içindeki metni şu dosyalara yapıştır ve `KLASOR_YOLU` yerine bu klasörün yolunu yaz:

| Ajan | Dosya |
|---|---|
| Claude Code | `~/.claude/CLAUDE.md` |
| Codex | `~/.codex/AGENTS.md` |

## Komutlar

| Komut | Ne yapar |
|---|---|
| `baslangic [proje]` | İşe başlarken son kararları gösterir |
| `oku <proje> [arama]` | Bir projenin son notlarını okur |
| `ara <kelime>` | Bütün projelerde arar |
| `kaydet <proje> "metin"` | Not ekler |
| `duzelt <no> "yeni metin"` | Notu değiştirir, eskisini saklar |
| `sil <no>` | Notu kaldırır, eskisini saklar |
| `durum` | Veritabanını kontrol eder |

## Bilmen gerekenler

- Notların `veri` klasöründe durur. `.gitignore` bu klasörü dışarıda tutar; **onu GitHub'a yükleme**.
- Şifreye veya anahtara benzeyen notları reddeder, ama her biçimi tanıyamaz. Şifre yazma.
- Silinen ve düzeltilen notların eski hali `silinen` tablosunda kalır. Tam silmek istersen `veri` klasörünü kaldır.
- Ajan bir notu okuduğunda metin, kullandığın yapay zeka servisine gider.

## Ne zaman gerekmez?

Tek ajan ve tek proje kullanıyorsan projedeki `CLAUDE.md` veya `AGENTS.md` dosyası yeter.

Lisans: MIT
