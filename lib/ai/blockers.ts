import type { BlockerSuggestion, JiraTask } from "@/lib/types";

interface Rule {
  match: RegExp;
  severity: BlockerSuggestion["severity"];
  suggestions: string[];
}

/**
 * Bloklanma nedenine göre çözüm öneren kural tabanlı katalog.
 * (Bonus: AI destekli blocker çözüm önerileri)
 */
const RULES: Rule[] = [
  {
    match: /api anahtar|api key|token|kimlik bilgisi|credential/i,
    severity: "high",
    suggestions: [
      "Sağlayıcının sandbox/test ortamı için geçici anahtar talep edin; üretim anahtarını beklerken geliştirmeyi sürdürün.",
      "Anahtar gelene kadar arayüzü mock/stub bir servise bağlayarak entegrasyon sözleşmesini ilerletin.",
      "Tedarik sürecini hızlandırmak için ilgili paydaşa net bir teslim tarihi ile eskalasyon açın.",
    ],
  },
  {
    match: /erişim izni|yetki|permission|access|onay/i,
    severity: "high",
    suggestions: [
      "Gerekli erişim için ticket açıp onaycıyı doğrudan etiketleyin ve SLA tanımlayın.",
      "Salt-okunur bir replika veya anonimleştirilmiş veri kümesi ile çalışmayı deneyin.",
      "Erişim olmadan ilerletilebilecek alt görevleri ayırıp önceliklendirin.",
    ],
  },
  {
    match: /bütçe|budget|maliyet|onay bekl/i,
    severity: "medium",
    suggestions: [
      "Maliyet/fayda özetini hazırlayıp karar vericinin onayını hızlandırın.",
      "Düşük maliyetli bir POC ile değeri kanıtlayıp bütçe gerekçesini güçlendirin.",
      "Bütçe onayı beklenirken bağımsız teknik hazırlık adımlarını tamamlayın.",
    ],
  },
  {
    match: /bağımlı|dependency|bekleniyor|blok|diğer ekip/i,
    severity: "medium",
    suggestions: [
      "Bağımlı olunan ekiple kısa bir senkron toplantı ayarlayıp teslim tarihini netleştirin.",
      "Bağımlılığı geçici bir arayüz sözleşmesi (contract) ile soyutlayıp paralel ilerleyin.",
      "Kritik yolu görselleştirip bağımlılığı sprint planında öne çekin.",
    ],
  },
  {
    match: /tasarım|design|ux|figma|gereksinim|requirement/i,
    severity: "low",
    suggestions: [
      "Eksik tasarım/gereksinim için ürün sahibi ile 30 dk'lık netleştirme oturumu planlayın.",
      "Varsayımları yazılı hale getirip onaya sunarak belirsizliği azaltın.",
      "Tasarım netleşene kadar teknik iskeleti (scaffold) hazırlayın.",
    ],
  },
];

const GENERIC: string[] = [
  "Blokajı küçük, bağımsız parçalara bölerek ilerletilebilir kısımları ayırın.",
  "Günlük standup'ta blokajı görünür kılıp sahibini ve hedef çözüm tarihini belirleyin.",
  "Alternatif teknik yaklaşımları kısa bir spike ile değerlendirin.",
];

export function suggestForBlocker(task: JiraTask): BlockerSuggestion | null {
  if (!task.blockedReason) return null;
  const rule = RULES.find((r) => r.match.test(task.blockedReason as string));
  return {
    key: task.key,
    reason: task.blockedReason,
    severity: rule?.severity ?? "medium",
    suggestions: rule?.suggestions ?? GENERIC,
  };
}

export function suggestForBlockers(tasks: JiraTask[]): BlockerSuggestion[] {
  return tasks
    .map((t) => suggestForBlocker(t))
    .filter((s): s is BlockerSuggestion => s !== null);
}
