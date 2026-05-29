// biome-ignore-all lint/style/noNonNullAssertion: pricing override augmentation mutates guaranteed base branches
import type { LanguageCode, TranslationDictionaryOverride } from "./types";

type NonEnglishLanguageCode = Exclude<LanguageCode, "en">;

export const localePricingOverrides: Record<
  NonEnglishLanguageCode,
  TranslationDictionaryOverride
> = {
  ar: {
    dashboard: {
      billing: {
        balance: {
          creditDeductedToastTitle: "تم استخدام الرصيد",
          creditDeductedToastMessage: {
            singular: "تم خصم رصيد واحد",
            pluralTemplate: "تم خصم {count} من الأرصدة",
          },
        },
      },
    },
    staticPages: {
      pricing: {
        meta: {
          title: "الأسعار | {app}",
          description:
            "اعرف بوضوح عدد الأرصدة المطلوبة للميزات الأساسية والمتقدمة في Polaris.",
        },
        hero: {
          badge: "تسعير الأرصدة",
          title: "تكاليف واضحة لكل ميزة",
          description: "اعرف ما سيتم خصمه قبل تشغيل أي سير عمل أساسي أو متقدم.",
        },
        summary: {
          title: "قيمة الرصيد",
          pricePerCreditTemplate: "الرصيد الواحد = {price}",
          advancedRunTemplate: "{credits} أرصدة (تشغيل متقدم) = {price}",
          bullets: {
            cached: "عرض النتائج المخزنة مؤقتًا مجاني دائمًا",
            refund: "استرداد كامل إذا فشل التحليل",
            neverExpire: "الأرصدة المشتراة لا تنتهي",
          },
        },
        labels: {
          credits: {
            singular: "رصيد واحد",
            pluralTemplate: "{count} أرصدة",
          },
          estimatedCostTemplate: "التكلفة التقديرية: {price} ({unit})",
        },
        tiers: {
          basic: {
            title: "ميزات أساسية",
            description: "سير عمل الإدخال الأساسية لتنظيم ملفاتك قبل التحليل.",
            items: {
              documentUpload: {
                title: "رفع المستندات ومعالجتها",
                description: "يتم الخصم مرة لكل مستند يدخل مسار الاستخراج.",
                unit: "لكل مستند",
              },
            },
          },
          advanced: {
            title: "ميزات متقدمة",
            description: "خدمات ذكاء اصطناعي أعمق للتخطيط العلاجي والبحث.",
            items: {
              guidelineAnalysis: {
                title: "تحليل الإرشادات",
                description: "يشغّل تفسيرًا إرشاديًا اعتمادًا على أحدث سجلاتك.",
                unit: "لكل تشغيل",
              },
              guidelineSuggestions: {
                title: "اقتراحات الإرشادات",
                description: "ينشئ اقتراحات مدعومة بالذكاء الاصطناعي لحالتك.",
                unit: "لكل تشغيل",
              },
              secondOpinion: {
                title: "رأي ثانٍ",
                description: "ينشئ ملخص رأي ثانٍ للخطة العلاجية الحالية.",
                unit: "لكل تقرير",
              },
              trialMatching: {
                title: "مطابقة التجارب أو تقييمها",
                description: "يطابق التجارب ويقيّم الملاءمة لتجربة محددة.",
                unit: "لكل تشغيل",
              },
              deepSearch: {
                title: "بحث عميق",
                description:
                  "يشغّل بحثًا طبيًا متعدد المراحل عبر السجلات والأدلة.",
                unit: "لكل تقرير",
              },
              molecularTumorBoard: {
                title: "لوحة الأورام الجزيئية",
                description: "ينشئ تقرير تفسير مرضي/جزيئي شامل.",
                unit: "لكل تقرير",
              },
            },
          },
        },
        cta: {
          title: "جاهز للبدء؟",
          description:
            "أنشئ حسابًا واستخدم أرصدة التجربة أولًا، ثم أضف المزيد في أي وقت.",
          primary: "ابدأ الآن",
          secondary: "تواصل مع الدعم",
        },
      },
    },
  },
  de: {
    dashboard: {
      billing: {
        balance: {
          creditDeductedToastTitle: "Credits verbraucht",
          creditDeductedToastMessage: {
            singular: "1 Credit wurde abgezogen",
            pluralTemplate: "{count} Credits wurden abgezogen",
          },
        },
      },
    },
    staticPages: {
      pricing: {
        meta: {
          title: "Preise | {app}",
          description:
            "Sehen Sie klar, wie viele Credits Polaris für Basis- und erweiterte Funktionen berechnet.",
        },
        hero: {
          badge: "Credit-Preise",
          title: "Klare Credit-Kosten pro Funktion",
          description:
            "Wissen Sie vorab, was für Basis- oder erweiterte KI-Workflows berechnet wird.",
        },
        summary: {
          title: "Credit-Wert",
          pricePerCreditTemplate: "1 Credit = {price}",
          advancedRunTemplate: "{credits} Credits (erweiterter Lauf) = {price}",
          bullets: {
            cached: "Das Anzeigen gecachter Ergebnisse ist immer kostenlos",
            refund: "Volle Rückerstattung bei fehlgeschlagener Analyse",
            neverExpire: "Gekaufte Credits verfallen nie",
          },
        },
        labels: {
          credits: {
            singular: "1 Credit",
            pluralTemplate: "{count} Credits",
          },
          estimatedCostTemplate: "Geschätzte Kosten: {price} ({unit})",
        },
        tiers: {
          basic: {
            title: "Basisfunktionen",
            description:
              "Kern-Workflows zur Erfassung und Strukturierung Ihrer Unterlagen.",
            items: {
              documentUpload: {
                title: "Dokument-Upload und -Verarbeitung",
                description:
                  "Wird einmal pro hochgeladenem Dokument mit KI-Extraktion berechnet.",
                unit: "pro Dokument",
              },
            },
          },
          advanced: {
            title: "Erweiterte Funktionen",
            description:
              "KI-Services mit mehr Kontext für Versorgung und Recherche.",
            items: {
              guidelineAnalysis: {
                title: "Leitlinienanalyse",
                description:
                  "Führt eine Leitlinieninterpretation Ihrer aktuellen Daten aus.",
                unit: "pro Ausführung",
              },
              guidelineSuggestions: {
                title: "Leitlinienvorschläge",
                description:
                  "Erzeugt KI-gestützte nächste Schritte für Ihr Profil.",
                unit: "pro Ausführung",
              },
              secondOpinion: {
                title: "Zweitmeinung",
                description:
                  "Erstellt einen Zweitmeinungsbericht für Ihren aktuellen Behandlungsplan.",
                unit: "pro Bericht",
              },
              trialMatching: {
                title: "Studien-Matching oder Bewertung",
                description:
                  "Findet passende Studien und bewertet einzelne Studien.",
                unit: "pro Ausführung",
              },
              deepSearch: {
                title: "Deep Search",
                description:
                  "Mehrstufige medizinische Recherche über Unterlagen und Evidenz.",
                unit: "pro Bericht",
              },
              molecularTumorBoard: {
                title: "Molekulares Tumorboard",
                description:
                  "Erstellt einen molekularpathologischen Interpretationsbericht.",
                unit: "pro Bericht",
              },
            },
          },
        },
        cta: {
          title: "Bereit für den Start?",
          description:
            "Erstellen Sie ein Konto, nutzen Sie zuerst Test-Credits und laden Sie später jederzeit nach.",
          primary: "Jetzt starten",
          secondary: "Support kontaktieren",
        },
      },
    },
  },
  es: {
    dashboard: {
      billing: {
        balance: {
          creditDeductedToastTitle: "Créditos usados",
          creditDeductedToastMessage: {
            singular: "Se descontó 1 crédito",
            pluralTemplate: "Se descontaron {count} créditos",
          },
        },
      },
    },
    staticPages: {
      pricing: {
        meta: {
          title: "Precios | {app}",
          description:
            "Consulta con claridad cuántos créditos cobra Polaris por funciones básicas y avanzadas.",
        },
        hero: {
          badge: "Precios por créditos",
          title: "Costos claros por función",
          description:
            "Sabrás lo que se cobrará antes de ejecutar flujos básicos o avanzados.",
        },
        summary: {
          title: "Valor del crédito",
          pricePerCreditTemplate: "1 crédito = {price}",
          advancedRunTemplate:
            "{credits} créditos (ejecución avanzada) = {price}",
          bullets: {
            cached: "Ver resultados en caché siempre es gratis",
            refund: "Reembolso completo si el análisis falla",
            neverExpire: "Los créditos comprados no vencen",
          },
        },
        labels: {
          credits: {
            singular: "1 crédito",
            pluralTemplate: "{count} créditos",
          },
          estimatedCostTemplate: "Costo estimado: {price} ({unit})",
        },
        tiers: {
          basic: {
            title: "Funciones básicas",
            description:
              "Flujos de ingestión principales para organizar tus registros.",
            items: {
              documentUpload: {
                title: "Carga y procesamiento de documentos",
                description:
                  "Se cobra una vez por cada documento que entra a extracción con IA.",
                unit: "por documento",
              },
            },
          },
          advanced: {
            title: "Funciones avanzadas",
            description:
              "Servicios de IA de mayor contexto para planificación y búsqueda clínica.",
            items: {
              guidelineAnalysis: {
                title: "Análisis de guías",
                description:
                  "Ejecuta una interpretación de guías con tus registros más recientes.",
                unit: "por ejecución",
              },
              guidelineSuggestions: {
                title: "Sugerencias de guías",
                description: "Genera siguientes pasos con IA según tu perfil.",
                unit: "por ejecución",
              },
              secondOpinion: {
                title: "Segunda opinión",
                description:
                  "Crea un informe de segunda opinión para tu plan actual.",
                unit: "por informe",
              },
              trialMatching: {
                title: "Emparejamiento o evaluación de ensayos",
                description:
                  "Busca ensayos compatibles y evalúa el ajuste de un ensayo elegido.",
                unit: "por ejecución",
              },
              deepSearch: {
                title: "Búsqueda profunda",
                description:
                  "Realiza investigación médica en varios pasos sobre registros y evidencia.",
                unit: "por informe",
              },
              molecularTumorBoard: {
                title: "Comité molecular de tumores",
                description:
                  "Genera un informe de interpretación molecular/patológica.",
                unit: "por informe",
              },
            },
          },
        },
        cta: {
          title: "¿Listo para empezar?",
          description:
            "Crea una cuenta, usa primero los créditos de prueba y agrega más cuando quieras.",
          primary: "Comenzar",
          secondary: "Contactar soporte",
        },
      },
    },
  },
  fr: {
    dashboard: {
      billing: {
        balance: {
          creditDeductedToastTitle: "Crédits utilisés",
          creditDeductedToastMessage: {
            singular: "1 crédit a été déduit",
            pluralTemplate: "{count} crédits ont été déduits",
          },
        },
      },
    },
    staticPages: {
      pricing: {
        meta: {
          title: "Tarifs | {app}",
          description:
            "Consultez clairement le nombre de crédits facturés par Polaris pour les fonctions de base et avancées.",
        },
        hero: {
          badge: "Tarification en crédits",
          title: "Des coûts clairs pour chaque fonctionnalité",
          description:
            "Sachez ce qui sera facturé avant d’exécuter des workflows IA de base ou avancés.",
        },
        summary: {
          title: "Valeur du crédit",
          pricePerCreditTemplate: "1 crédit = {price}",
          advancedRunTemplate:
            "{credits} crédits (exécution avancée) = {price}",
          bullets: {
            cached:
              "La consultation des résultats en cache est toujours gratuite",
            refund: "Remboursement intégral si l’analyse échoue",
            neverExpire: "Les crédits achetés n’expirent jamais",
          },
        },
        labels: {
          credits: {
            singular: "1 crédit",
            pluralTemplate: "{count} crédits",
          },
          estimatedCostTemplate: "Coût estimé : {price} ({unit})",
        },
        tiers: {
          basic: {
            title: "Fonctionnalités de base",
            description:
              "Workflows essentiels d’ingestion pour organiser vos dossiers.",
            items: {
              documentUpload: {
                title: "Import et traitement des documents",
                description:
                  "Facturé une fois par document envoyé en extraction IA.",
                unit: "par document",
              },
            },
          },
          advanced: {
            title: "Fonctionnalités avancées",
            description:
              "Services IA à fort contexte pour la décision clinique et la recherche.",
            items: {
              guidelineAnalysis: {
                title: "Analyse des recommandations",
                description:
                  "Lance une interprétation des recommandations à partir de vos dossiers récents.",
                unit: "par exécution",
              },
              guidelineSuggestions: {
                title: "Suggestions de recommandations",
                description:
                  "Génère des prochaines étapes par IA selon votre profil.",
                unit: "par exécution",
              },
              secondOpinion: {
                title: "Second avis",
                description:
                  "Crée un résumé de second avis pour votre plan de soins actuel.",
                unit: "par rapport",
              },
              trialMatching: {
                title: "Appariement ou évaluation d’essais",
                description:
                  "Trouve des essais pertinents et évalue l’adéquation d’un essai sélectionné.",
                unit: "par exécution",
              },
              deepSearch: {
                title: "Recherche approfondie",
                description:
                  "Exécute une recherche médicale multi-étapes sur vos dossiers et la littérature.",
                unit: "par rapport",
              },
              molecularTumorBoard: {
                title: "Molecular Tumor Board",
                description:
                  "Génère un rapport d’interprétation moléculaire/pathologique.",
                unit: "par rapport",
              },
            },
          },
        },
        cta: {
          title: "Prêt à commencer ?",
          description:
            "Créez un compte, utilisez d’abord vos crédits d’essai puis rechargez à tout moment.",
          primary: "Commencer",
          secondary: "Contacter le support",
        },
      },
    },
  },
  id: {
    dashboard: {
      billing: {
        balance: {
          creditDeductedToastTitle: "Kredit digunakan",
          creditDeductedToastMessage: {
            singular: "1 kredit telah dipotong",
            pluralTemplate: "{count} kredit telah dipotong",
          },
        },
      },
    },
    staticPages: {
      pricing: {
        meta: {
          title: "Harga | {app}",
          description:
            "Lihat dengan jelas berapa kredit yang dikenakan Polaris untuk fitur dasar dan lanjutan.",
        },
        hero: {
          badge: "Harga Kredit",
          title: "Biaya kredit yang jelas untuk setiap fitur",
          description:
            "Ketahui biaya sebelum menjalankan alur AI dasar maupun lanjutan.",
        },
        summary: {
          title: "Nilai kredit",
          pricePerCreditTemplate: "1 kredit = {price}",
          advancedRunTemplate: "{credits} kredit (proses lanjutan) = {price}",
          bullets: {
            cached: "Melihat hasil cache selalu gratis",
            refund: "Refund penuh jika analisis gagal",
            neverExpire: "Kredit yang dibeli tidak kedaluwarsa",
          },
        },
        labels: {
          credits: {
            singular: "1 kredit",
            pluralTemplate: "{count} kredit",
          },
          estimatedCostTemplate: "Perkiraan biaya: {price} ({unit})",
        },
        tiers: {
          basic: {
            title: "Fitur dasar",
            description:
              "Alur inti untuk mengunggah dan merapikan rekam medis Anda.",
            items: {
              documentUpload: {
                title: "Unggah dan pemrosesan dokumen",
                description:
                  "Dikenakan satu kali untuk setiap dokumen yang masuk ekstraksi AI.",
                unit: "per dokumen",
              },
            },
          },
          advanced: {
            title: "Fitur lanjutan",
            description:
              "Layanan AI dengan konteks lebih dalam untuk perencanaan perawatan dan riset.",
            items: {
              guidelineAnalysis: {
                title: "Analisis panduan",
                description:
                  "Menjalankan interpretasi panduan dari rekam medis terbaru Anda.",
                unit: "per proses",
              },
              guidelineSuggestions: {
                title: "Saran panduan",
                description:
                  "Membuat rekomendasi langkah berikutnya berbasis AI untuk profil Anda.",
                unit: "per proses",
              },
              secondOpinion: {
                title: "Second opinion",
                description:
                  "Membuat ringkasan second opinion untuk rencana perawatan saat ini.",
                unit: "per laporan",
              },
              trialMatching: {
                title: "Pencocokan atau penilaian uji klinis",
                description:
                  "Mencocokkan uji klinis dan menilai kecocokan uji terpilih.",
                unit: "per proses",
              },
              deepSearch: {
                title: "Deep Search",
                description:
                  "Menjalankan riset medis multi-tahap di dokumen dan referensi.",
                unit: "per laporan",
              },
              molecularTumorBoard: {
                title: "Molecular Tumor Board",
                description: "Membuat laporan interpretasi molekuler/patologi.",
                unit: "per laporan",
              },
            },
          },
        },
        cta: {
          title: "Siap mulai?",
          description:
            "Buat akun, gunakan kredit percobaan dulu, lalu tambah kredit kapan saja.",
          primary: "Mulai",
          secondary: "Hubungi dukungan",
        },
      },
    },
  },
  ja: {
    dashboard: {
      billing: {
        balance: {
          creditDeductedToastTitle: "クレジットを使用しました",
          creditDeductedToastMessage: {
            singular: "1クレジットを差し引きました",
            pluralTemplate: "{count}クレジットを差し引きました",
          },
        },
      },
    },
    staticPages: {
      pricing: {
        meta: {
          title: "料金 | {app}",
          description:
            "Polaris の基本機能・高度機能で必要なクレジット数を明確に確認できます。",
        },
        hero: {
          badge: "クレジット料金",
          title: "機能ごとの料金をわかりやすく",
          description:
            "基本・高度いずれの AI ワークフローでも、実行前に請求額を確認できます。",
        },
        summary: {
          title: "クレジット価値",
          pricePerCreditTemplate: "1クレジット = {price}",
          advancedRunTemplate: "{credits}クレジット（高度実行）= {price}",
          bullets: {
            cached: "キャッシュ済み結果の閲覧は常に無料です",
            refund: "分析に失敗した場合は全額返金します",
            neverExpire: "購入したクレジットに有効期限はありません",
          },
        },
        labels: {
          credits: {
            singular: "1クレジット",
            pluralTemplate: "{count}クレジット",
          },
          estimatedCostTemplate: "想定費用: {price}（{unit}）",
        },
        tiers: {
          basic: {
            title: "基本機能",
            description:
              "記録を整理するための基本的な取り込みワークフローです。",
            items: {
              documentUpload: {
                title: "文書アップロードと処理",
                description:
                  "AI 抽出に入るアップロード文書ごとに1回課金されます。",
                unit: "1文書ごと",
              },
            },
          },
          advanced: {
            title: "高度機能",
            description:
              "治療方針と調査に役立つ、より高コンテキストな AI サービスです。",
            items: {
              guidelineAnalysis: {
                title: "ガイドライン分析",
                description: "最新記録に基づくガイドライン解釈を実行します。",
                unit: "1回あたり",
              },
              guidelineSuggestions: {
                title: "ガイドライン提案",
                description:
                  "あなたのプロフィールに基づく次のステップを AI が提案します。",
                unit: "1回あたり",
              },
              secondOpinion: {
                title: "セカンドオピニオン",
                description:
                  "現在の治療計画向けにセカンドオピニオン要約を作成します。",
                unit: "1レポートあたり",
              },
              trialMatching: {
                title: "治験マッチング／評価",
                description:
                  "候補治験の抽出と、選択した治験への適合評価を行います。",
                unit: "1回あたり",
              },
              deepSearch: {
                title: "Deep Search",
                description:
                  "記録と根拠資料を横断した多段階の医療リサーチを実行します。",
                unit: "1レポートあたり",
              },
              molecularTumorBoard: {
                title: "Molecular Tumor Board",
                description: "分子病理の解釈レポートを生成します。",
                unit: "1レポートあたり",
              },
            },
          },
        },
        cta: {
          title: "始める準備はできましたか？",
          description:
            "まずは試用クレジットから開始し、必要に応じていつでも追加できます。",
          primary: "はじめる",
          secondary: "サポートに連絡",
        },
      },
    },
  },
  ko: {
    dashboard: {
      billing: {
        balance: {
          creditDeductedToastTitle: "크레딧 사용됨",
          creditDeductedToastMessage: {
            singular: "크레딧 1개가 차감되었습니다",
            pluralTemplate: "크레딧 {count}개가 차감되었습니다",
          },
        },
      },
    },
    staticPages: {
      pricing: {
        meta: {
          title: "요금 | {app}",
          description:
            "Polaris의 기본/고급 기능에 필요한 크레딧을 명확하게 확인하세요.",
        },
        hero: {
          badge: "크레딧 요금",
          title: "기능별 크레딧 비용을 명확하게",
          description:
            "기본 및 고급 AI 워크플로우 실행 전에 차감량을 미리 확인할 수 있습니다.",
        },
        summary: {
          title: "크레딧 가치",
          pricePerCreditTemplate: "크레딧 1개 = {price}",
          advancedRunTemplate: "{credits}크레딧(고급 실행) = {price}",
          bullets: {
            cached: "캐시된 결과 조회는 항상 무료입니다",
            refund: "분석 실패 시 전액 환불됩니다",
            neverExpire: "구매한 크레딧은 만료되지 않습니다",
          },
        },
        labels: {
          credits: {
            singular: "크레딧 1개",
            pluralTemplate: "크레딧 {count}개",
          },
          estimatedCostTemplate: "예상 비용: {price} ({unit})",
        },
        tiers: {
          basic: {
            title: "기본 기능",
            description: "의료 기록을 정리하는 핵심 수집 워크플로우입니다.",
            items: {
              documentUpload: {
                title: "문서 업로드 및 처리",
                description:
                  "AI 추출 단계로 들어가는 업로드 문서당 1회 차감됩니다.",
                unit: "문서당",
              },
            },
          },
          advanced: {
            title: "고급 기능",
            description:
              "진료 계획과 리서치를 위한 고컨텍스트 AI 서비스입니다.",
            items: {
              guidelineAnalysis: {
                title: "가이드라인 분석",
                description:
                  "최신 기록을 기반으로 가이드라인 해석을 실행합니다.",
                unit: "실행당",
              },
              guidelineSuggestions: {
                title: "가이드라인 제안",
                description: "프로필 기반으로 AI가 다음 단계를 제안합니다.",
                unit: "실행당",
              },
              secondOpinion: {
                title: "세컨드 오피니언",
                description:
                  "현재 치료 계획에 대한 세컨드 오피니언 요약을 생성합니다.",
                unit: "보고서당",
              },
              trialMatching: {
                title: "임상시험 매칭/평가",
                description:
                  "임상시험 매칭과 선택 시험의 적합성 평가를 수행합니다.",
                unit: "실행당",
              },
              deepSearch: {
                title: "딥 서치",
                description:
                  "기록과 근거를 기반으로 다단계 의료 리서치를 수행합니다.",
                unit: "보고서당",
              },
              molecularTumorBoard: {
                title: "분자 종양 보드",
                description: "분자 병리 해석 보고서를 생성합니다.",
                unit: "보고서당",
              },
            },
          },
        },
        cta: {
          title: "시작할 준비가 되셨나요?",
          description:
            "먼저 체험 크레딧을 사용하고, 필요할 때 언제든 추가하세요.",
          primary: "시작하기",
          secondary: "지원팀 문의",
        },
      },
    },
  },
  ms: {
    dashboard: {
      billing: {
        balance: {
          creditDeductedToastTitle: "Kredit digunakan",
          creditDeductedToastMessage: {
            singular: "1 kredit telah ditolak",
            pluralTemplate: "{count} kredit telah ditolak",
          },
        },
      },
    },
    staticPages: {
      pricing: {
        meta: {
          title: "Harga | {app}",
          description:
            "Lihat dengan jelas berapa kredit yang dikenakan Polaris untuk ciri asas dan lanjutan.",
        },
        hero: {
          badge: "Harga Kredit",
          title: "Kos kredit yang jelas untuk setiap ciri",
          description:
            "Ketahui caj sebelum menjalankan aliran AI asas atau lanjutan.",
        },
        summary: {
          title: "Nilai kredit",
          pricePerCreditTemplate: "1 kredit = {price}",
          advancedRunTemplate: "{credits} kredit (larian lanjutan) = {price}",
          bullets: {
            cached: "Paparan hasil cache sentiasa percuma",
            refund: "Bayaran balik penuh jika analisis gagal",
            neverExpire: "Kredit yang dibeli tidak luput",
          },
        },
        labels: {
          credits: {
            singular: "1 kredit",
            pluralTemplate: "{count} kredit",
          },
          estimatedCostTemplate: "Anggaran kos: {price} ({unit})",
        },
        tiers: {
          basic: {
            title: "Ciri asas",
            description: "Aliran pengingesan teras untuk menyusun rekod anda.",
            items: {
              documentUpload: {
                title: "Muat naik dan pemprosesan dokumen",
                description:
                  "Dicaj sekali bagi setiap dokumen yang masuk pengekstrakan AI.",
                unit: "setiap dokumen",
              },
            },
          },
          advanced: {
            title: "Ciri lanjutan",
            description:
              "Perkhidmatan AI berkonteks tinggi untuk perancangan rawatan dan penyelidikan.",
            items: {
              guidelineAnalysis: {
                title: "Analisis garis panduan",
                description:
                  "Menjalankan tafsiran garis panduan daripada rekod terkini anda.",
                unit: "setiap larian",
              },
              guidelineSuggestions: {
                title: "Cadangan garis panduan",
                description:
                  "Menjana cadangan langkah seterusnya berasaskan AI untuk profil anda.",
                unit: "setiap larian",
              },
              secondOpinion: {
                title: "Pendapat kedua",
                description:
                  "Mewujudkan ringkasan pendapat kedua untuk pelan rawatan semasa.",
                unit: "setiap laporan",
              },
              trialMatching: {
                title: "Padanan atau penilaian percubaan klinikal",
                description:
                  "Memadankan percubaan dan menilai kesesuaian untuk percubaan terpilih.",
                unit: "setiap larian",
              },
              deepSearch: {
                title: "Carian Mendalam",
                description:
                  "Menjalankan penyelidikan perubatan berbilang langkah merentas rekod dan bukti.",
                unit: "setiap laporan",
              },
              molecularTumorBoard: {
                title: "Molecular Tumor Board",
                description: "Menjana laporan tafsiran molekul/patologi.",
                unit: "setiap laporan",
              },
            },
          },
        },
        cta: {
          title: "Sedia untuk bermula?",
          description:
            "Cipta akaun, gunakan kredit percubaan dahulu, kemudian tambah kredit bila-bila masa.",
          primary: "Mulakan",
          secondary: "Hubungi sokongan",
        },
      },
    },
  },
  sw: {
    dashboard: {
      billing: {
        balance: {
          creditDeductedToastTitle: "Krediti zimetumika",
          creditDeductedToastMessage: {
            singular: "Krediti 1 imekatwa",
            pluralTemplate: "Krediti {count} zimekatwa",
          },
        },
      },
    },
    staticPages: {
      pricing: {
        meta: {
          title: "Bei | {app}",
          description:
            "Ona wazi ni krediti ngapi Polaris inatoza kwa vipengele vya msingi na vya juu.",
        },
        hero: {
          badge: "Bei ya Krediti",
          title: "Gharama wazi ya krediti kwa kila kipengele",
          description:
            "Jua gharama kabla ya kuendesha kazi za AI za msingi au za juu.",
        },
        summary: {
          title: "Thamani ya krediti",
          pricePerCreditTemplate: "Krediti 1 = {price}",
          advancedRunTemplate:
            "{credits} krediti (uendeshaji wa juu) = {price}",
          bullets: {
            cached: "Kuona matokeo yaliyohifadhiwa ni bure kila wakati",
            refund: "Rejesho kamili ikiwa uchambuzi utashindwa",
            neverExpire: "Krediti ulizonunua haziishi muda wake",
          },
        },
        labels: {
          credits: {
            singular: "krediti 1",
            pluralTemplate: "krediti {count}",
          },
          estimatedCostTemplate: "Gharama inayokadiriwa: {price} ({unit})",
        },
        tiers: {
          basic: {
            title: "Vipengele vya msingi",
            description:
              "Mtiririko wa msingi wa kuingiza data ili kupanga rekodi zako.",
            items: {
              documentUpload: {
                title: "Kupakia na kuchakata hati",
                description:
                  "Hutozwa mara moja kwa kila hati inayoingia kwenye uchimbaji wa AI.",
                unit: "kwa kila hati",
              },
            },
          },
          advanced: {
            title: "Vipengele vya juu",
            description:
              "Huduma za AI zenye muktadha wa kina kwa upangaji wa matibabu na utafiti.",
            items: {
              guidelineAnalysis: {
                title: "Uchambuzi wa miongozo",
                description:
                  "Huendesha tafsiri ya mwongozo kulingana na rekodi zako za hivi karibuni.",
                unit: "kwa kila uendeshaji",
              },
              guidelineSuggestions: {
                title: "Mapendekezo ya miongozo",
                description:
                  "Hutengeneza mapendekezo ya hatua zinazofuata kwa kutumia AI.",
                unit: "kwa kila uendeshaji",
              },
              secondOpinion: {
                title: "Maoni ya pili",
                description:
                  "Hutengeneza muhtasari wa maoni ya pili kwa mpango wako wa sasa.",
                unit: "kwa kila ripoti",
              },
              trialMatching: {
                title: "Ulinganishaji au tathmini ya majaribio",
                description:
                  "Hulinganisha majaribio na kutathmini ufaafu wa jaribio ulilochagua.",
                unit: "kwa kila uendeshaji",
              },
              deepSearch: {
                title: "Utafutaji wa kina",
                description:
                  "Huendesha utafiti wa kitabibu wa hatua nyingi kwenye rekodi na ushahidi.",
                unit: "kwa kila ripoti",
              },
              molecularTumorBoard: {
                title: "Molecular Tumor Board",
                description:
                  "Hutengeneza ripoti ya tafsiri ya molekuli/patholojia.",
                unit: "kwa kila ripoti",
              },
            },
          },
        },
        cta: {
          title: "Uko tayari kuanza?",
          description:
            "Fungua akaunti, tumia kwanza krediti za majaribio, kisha ongeza zaidi wakati wowote.",
          primary: "Anza",
          secondary: "Wasiliana na usaidizi",
        },
      },
    },
  },
  th: {
    dashboard: {
      billing: {
        balance: {
          creditDeductedToastTitle: "ใช้เครดิตแล้ว",
          creditDeductedToastMessage: {
            singular: "หักเครดิต 1 เครดิตแล้ว",
            pluralTemplate: "หักเครดิต {count} เครดิตแล้ว",
          },
        },
      },
    },
    staticPages: {
      pricing: {
        meta: {
          title: "ราคา | {app}",
          description:
            "ดูอย่างชัดเจนว่า Polaris คิดเครดิตเท่าไรสำหรับฟีเจอร์พื้นฐานและฟีเจอร์ขั้นสูง",
        },
        hero: {
          badge: "ราคาตามเครดิต",
          title: "ค่าใช้จ่ายต่อฟีเจอร์ที่ชัดเจน",
          description: "รู้ค่าใช้จ่ายก่อนใช้งานเวิร์กโฟลว์ AI ทั้งแบบพื้นฐานและขั้นสูง",
        },
        summary: {
          title: "มูลค่าเครดิต",
          pricePerCreditTemplate: "1 เครดิต = {price}",
          advancedRunTemplate: "{credits} เครดิต (รันขั้นสูง) = {price}",
          bullets: {
            cached: "การดูผลลัพธ์ที่แคชไว้ฟรีเสมอ",
            refund: "คืนเงินเต็มจำนวนหากการวิเคราะห์ล้มเหลว",
            neverExpire: "เครดิตที่ซื้อแล้วไม่มีวันหมดอายุ",
          },
        },
        labels: {
          credits: {
            singular: "1 เครดิต",
            pluralTemplate: "{count} เครดิต",
          },
          estimatedCostTemplate: "ค่าใช้จ่ายโดยประมาณ: {price} ({unit})",
        },
        tiers: {
          basic: {
            title: "ฟีเจอร์พื้นฐาน",
            description: "เวิร์กโฟลว์หลักสำหรับนำเข้าและจัดระเบียบข้อมูลของคุณ",
            items: {
              documentUpload: {
                title: "อัปโหลดและประมวลผลเอกสาร",
                description: "คิดค่าบริการครั้งเดียวต่อเอกสารที่เข้าสู่การสกัดด้วย AI",
                unit: "ต่อเอกสาร",
              },
            },
          },
          advanced: {
            title: "ฟีเจอร์ขั้นสูง",
            description: "บริการ AI เชิงลึกสำหรับการวางแผนการดูแลและการค้นคว้า",
            items: {
              guidelineAnalysis: {
                title: "วิเคราะห์แนวทางการรักษา",
                description: "รันวิเคราะห์แนวทางจากเวชระเบียนล่าสุดของคุณ",
                unit: "ต่อการรัน",
              },
              guidelineSuggestions: {
                title: "คำแนะนำจากแนวทาง",
                description: "สร้างข้อเสนอแนะขั้นตอนถัดไปด้วย AI ตามโปรไฟล์ของคุณ",
                unit: "ต่อการรัน",
              },
              secondOpinion: {
                title: "ความเห็นที่สอง",
                description: "สร้างสรุปความเห็นที่สองสำหรับแผนการรักษาปัจจุบัน",
                unit: "ต่อรายงาน",
              },
              trialMatching: {
                title: "จับคู่/ประเมินการทดลองทางคลินิก",
                description: "จับคู่การทดลองและประเมินความเหมาะสมของการทดลองที่เลือก",
                unit: "ต่อการรัน",
              },
              deepSearch: {
                title: "Deep Search",
                description: "รันการค้นคว้าทางการแพทย์หลายขั้นตอนจากข้อมูลและหลักฐาน",
                unit: "ต่อรายงาน",
              },
              molecularTumorBoard: {
                title: "Molecular Tumor Board",
                description: "สร้างรายงานตีความพยาธิวิทยาเชิงโมเลกุล",
                unit: "ต่อรายงาน",
              },
            },
          },
        },
        cta: {
          title: "พร้อมเริ่มหรือยัง?",
          description: "สร้างบัญชี ใช้เครดิตทดลองใช้ฟรีก่อน แล้วค่อยเติมเพิ่มได้ทุกเมื่อ",
          primary: "เริ่มใช้งาน",
          secondary: "ติดต่อฝ่ายสนับสนุน",
        },
      },
    },
  },
  vi: {
    dashboard: {
      billing: {
        balance: {
          creditDeductedToastTitle: "Đã sử dụng tín dụng",
          creditDeductedToastMessage: {
            singular: "Đã trừ 1 tín dụng",
            pluralTemplate: "Đã trừ {count} tín dụng",
          },
        },
      },
    },
    staticPages: {
      pricing: {
        meta: {
          title: "Bảng giá | {app}",
          description:
            "Xem rõ Polaris tính bao nhiêu tín dụng cho các tính năng cơ bản và nâng cao.",
        },
        hero: {
          badge: "Giá theo tín dụng",
          title: "Chi phí tín dụng rõ ràng cho từng tính năng",
          description:
            "Biết trước mức phí trước khi chạy các luồng AI cơ bản hoặc nâng cao.",
        },
        summary: {
          title: "Giá trị tín dụng",
          pricePerCreditTemplate: "1 tín dụng = {price}",
          advancedRunTemplate: "{credits} tín dụng (chạy nâng cao) = {price}",
          bullets: {
            cached: "Xem kết quả đã lưu luôn miễn phí",
            refund: "Hoàn tiền 100% nếu phân tích thất bại",
            neverExpire: "Tín dụng đã mua không hết hạn",
          },
        },
        labels: {
          credits: {
            singular: "1 tín dụng",
            pluralTemplate: "{count} tín dụng",
          },
          estimatedCostTemplate: "Chi phí ước tính: {price} ({unit})",
        },
        tiers: {
          basic: {
            title: "Tính năng cơ bản",
            description:
              "Các luồng nhập liệu cốt lõi để sắp xếp hồ sơ của bạn.",
            items: {
              documentUpload: {
                title: "Tải lên và xử lý tài liệu",
                description:
                  "Tính phí một lần cho mỗi tài liệu đi vào bước trích xuất AI.",
                unit: "mỗi tài liệu",
              },
            },
          },
          advanced: {
            title: "Tính năng nâng cao",
            description:
              "Dịch vụ AI ngữ cảnh sâu cho lập kế hoạch điều trị và nghiên cứu.",
            items: {
              guidelineAnalysis: {
                title: "Phân tích hướng dẫn",
                description:
                  "Chạy diễn giải hướng dẫn từ hồ sơ mới nhất của bạn.",
                unit: "mỗi lượt chạy",
              },
              guidelineSuggestions: {
                title: "Gợi ý theo hướng dẫn",
                description:
                  "Tạo gợi ý bước tiếp theo bằng AI theo hồ sơ của bạn.",
                unit: "mỗi lượt chạy",
              },
              secondOpinion: {
                title: "Ý kiến thứ hai",
                description:
                  "Tạo bản tóm tắt ý kiến thứ hai cho kế hoạch điều trị hiện tại.",
                unit: "mỗi báo cáo",
              },
              trialMatching: {
                title: "Ghép cặp/đánh giá thử nghiệm lâm sàng",
                description:
                  "Ghép thử nghiệm phù hợp và đánh giá mức phù hợp của thử nghiệm đã chọn.",
                unit: "mỗi lượt chạy",
              },
              deepSearch: {
                title: "Deep Search",
                description:
                  "Chạy nghiên cứu y khoa nhiều bước trên hồ sơ và bằng chứng.",
                unit: "mỗi báo cáo",
              },
              molecularTumorBoard: {
                title: "Molecular Tumor Board",
                description: "Tạo báo cáo diễn giải bệnh học/phân tử.",
                unit: "mỗi báo cáo",
              },
            },
          },
        },
        cta: {
          title: "Sẵn sàng bắt đầu?",
          description:
            "Tạo tài khoản, dùng trước tín dụng dùng thử, rồi nạp thêm bất cứ lúc nào.",
          primary: "Bắt đầu",
          secondary: "Liên hệ hỗ trợ",
        },
      },
    },
  },
  zh: {
    dashboard: {
      billing: {
        balance: {
          creditDeductedToastTitle: "已使用积分",
          creditDeductedToastMessage: {
            singular: "已扣除 1 点积分",
            pluralTemplate: "已扣除 {count} 点积分",
          },
        },
      },
    },
    staticPages: {
      pricing: {
        meta: {
          title: "价格 | {app}",
          description:
            "清晰查看 Polaris 在基础功能和高级功能中的积分收费标准。",
        },
        hero: {
          badge: "积分定价",
          title: "每项功能的积分成本一目了然",
          description: "在运行基础或高级 AI 功能前，先知道会扣除多少积分。",
        },
        summary: {
          title: "积分价值",
          pricePerCreditTemplate: "1 点积分 = {price}",
          advancedRunTemplate: "{credits} 点积分（高级运行）= {price}",
          bullets: {
            cached: "查看缓存结果始终免费",
            refund: "分析失败可全额返还积分",
            neverExpire: "购买积分不过期",
          },
        },
        labels: {
          credits: {
            singular: "1 点积分",
            pluralTemplate: "{count} 点积分",
          },
          estimatedCostTemplate: "预计费用：{price}（{unit}）",
        },
        tiers: {
          basic: {
            title: "基础功能",
            description: "用于整理病历的核心数据摄取流程。",
            items: {
              documentUpload: {
                title: "文档上传与处理",
                description: "每份进入 AI 提取流程的文档收取一次积分。",
                unit: "每份文档",
              },
            },
          },
          advanced: {
            title: "高级功能",
            description: "用于治疗规划与医学研究的高上下文 AI 服务。",
            items: {
              guidelineAnalysis: {
                title: "指南分析",
                description: "基于你最新病历运行指南解读。",
                unit: "每次运行",
              },
              guidelineSuggestions: {
                title: "指南建议",
                description: "基于你的资料生成 AI 下一步建议。",
                unit: "每次运行",
              },
              secondOpinion: {
                title: "第二意见",
                description: "为当前治疗方案生成第二意见摘要。",
                unit: "每份报告",
              },
              trialMatching: {
                title: "临床试验匹配/评估",
                description: "匹配试验并评估所选试验的适配度。",
                unit: "每次运行",
              },
              deepSearch: {
                title: "深度搜索",
                description: "基于病历与证据执行多阶段医学研究。",
                unit: "每份报告",
              },
              molecularTumorBoard: {
                title: "分子肿瘤委员会",
                description: "生成分子/病理解读报告。",
                unit: "每份报告",
              },
            },
          },
        },
        cta: {
          title: "准备开始了吗？",
          description: "先使用试用积分，之后可随时充值。",
          primary: "立即开始",
          secondary: "联系支持",
        },
      },
    },
  },
  "zh-Hant": {
    dashboard: {
      billing: {
        balance: {
          creditDeductedToastTitle: "已使用點數",
          creditDeductedToastMessage: {
            singular: "已扣除 1 點",
            pluralTemplate: "已扣除 {count} 點",
          },
        },
      },
    },
    staticPages: {
      pricing: {
        meta: {
          title: "價格 | {app}",
          description: "清楚查看 Polaris 在基礎與進階功能中的點數收費方式。",
        },
        hero: {
          badge: "點數定價",
          title: "每項功能的點數成本一目了然",
          description: "在執行基礎或進階 AI 流程前，先知道會扣除多少點數。",
        },
        summary: {
          title: "點數價值",
          pricePerCreditTemplate: "1 點 = {price}",
          advancedRunTemplate: "{credits} 點（進階執行）= {price}",
          bullets: {
            cached: "檢視快取結果永遠免費",
            refund: "分析失敗可全額退還",
            neverExpire: "購買的點數不會過期",
          },
        },
        labels: {
          credits: {
            singular: "1 點",
            pluralTemplate: "{count} 點",
          },
          estimatedCostTemplate: "預估費用：{price}（{unit}）",
        },
        tiers: {
          basic: {
            title: "基礎功能",
            description: "用於整理病歷的核心資料匯入流程。",
            items: {
              documentUpload: {
                title: "文件上傳與處理",
                description: "每份進入 AI 擷取流程的文件收取一次點數。",
                unit: "每份文件",
              },
            },
          },
          advanced: {
            title: "進階功能",
            description: "用於照護規劃與醫學研究的高上下文 AI 服務。",
            items: {
              guidelineAnalysis: {
                title: "指引分析",
                description: "根據最新病歷執行指引解讀。",
                unit: "每次執行",
              },
              guidelineSuggestions: {
                title: "指引建議",
                description: "依照你的資料生成 AI 下一步建議。",
                unit: "每次執行",
              },
              secondOpinion: {
                title: "第二意見",
                description: "為目前治療計畫產生第二意見摘要。",
                unit: "每份報告",
              },
              trialMatching: {
                title: "臨床試驗配對／評估",
                description: "配對試驗並評估所選試驗的適配性。",
                unit: "每次執行",
              },
              deepSearch: {
                title: "深度搜尋",
                description: "根據病歷與證據執行多階段醫學研究。",
                unit: "每份報告",
              },
              molecularTumorBoard: {
                title: "分子腫瘤委員會",
                description: "產生分子／病理解析報告。",
                unit: "每份報告",
              },
            },
          },
        },
        cta: {
          title: "準備開始了嗎？",
          description: "先使用試用點數，之後可隨時加值。",
          primary: "立即開始",
          secondary: "聯絡支援",
        },
      },
    },
  },
  lo: {},
  my: {},
};

localePricingOverrides.id.staticPages!.pricing!.tiers!.advanced!.items!
  .secondOpinion!.title = "Opini kedua";
localePricingOverrides.id.staticPages!.pricing!.tiers!.advanced!.items!
  .deepSearch!.title = "Pencarian mendalam";
localePricingOverrides.id.staticPages!.pricing!.tiers!.advanced!.items!
  .molecularTumorBoard!.title = "Dewan Tumor Molekuler";

localePricingOverrides.ja.staticPages!.pricing!.tiers!.advanced!.items!
  .deepSearch!.title = "ディープサーチ";
localePricingOverrides.ja.staticPages!.pricing!.tiers!.advanced!.items!
  .molecularTumorBoard!.title = "分子腫瘍ボード";

localePricingOverrides.ms.staticPages!.pricing!.tiers!.advanced!.items!
  .molecularTumorBoard!.title = "Lembaga Tumor Molekul";

localePricingOverrides.th.staticPages!.pricing!.tiers!.advanced!.items!
  .deepSearch!.title = "การค้นหาเชิงลึก";
localePricingOverrides.th.staticPages!.pricing!.tiers!.advanced!.items!
  .molecularTumorBoard!.title = "คณะกรรมการเนื้องอกระดับโมเลกุล";

localePricingOverrides.vi.staticPages!.pricing!.tiers!.advanced!.items!
  .deepSearch!.title = "Tìm kiếm chuyên sâu";
localePricingOverrides.vi.staticPages!.pricing!.tiers!.advanced!.items!
  .molecularTumorBoard!.title = "Hội đồng Khối u Phân tử";
