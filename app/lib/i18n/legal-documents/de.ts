import type { LegalDocumentsContent } from "../legal-documents";

export const legalDocuments = {
  terms: {
    title: "Nutzungsbedingungen",
    description:
      "Diese Bedingungen regeln Ihren Zugriff auf die Polaris-Plattform und deren Nutzung, einschließlich unserer Webanwendung, mobiler Oberflächen und KI-gestützter Dienste.",
    sections: [
      {
        heading: "Annahme der Bedingungen",
        content: [
          "Durch den Zugriff auf oder die Nutzung von Polaris stimmen Sie diesen Nutzungsbedingungen sowie unserer Datenschutzrichtlinie zu. Polaris ist ein Produkt von DPATH PTE. LTD., einem Unternehmen aus Singapur. Polaris ist eine Plattform zur Versorgungskoordination und Verwaltung von Gesundheitsunterlagen, die Patienten und ihre autorisierten Betreuungspersonen dabei unterstützt, Informationen zu organisieren und mit klinischen sowie Support-Teams zusammenzuarbeiten. Wenn Sie nicht zustimmen, nutzen Sie den Service bitte nicht.",
        ],
      },
      {
        heading: "Teilnahmeberechtigung und Einhaltung lokaler Gesetze",
        content: [
          "Sie müssen mindestens 18 Jahre alt sein (oder die Volljährigkeit in Ihrem Wohnsitzland erreicht haben), um ein Konto zu erstellen. Wenn Sie minderjährig sind, muss ein Elternteil oder gesetzlicher Vertreter das Konto erstellen und beaufsichtigen.",
          "Sie dürfen Polaris nur in Rechtsordnungen nutzen, in denen dies rechtmäßig ist, und müssen alle anwendbaren lokalen Gesetze und Vorschriften einhalten, insbesondere solche zum Schutz von Gesundheitsdaten und zum Datenexport.",
        ],
      },
      {
        heading: "Nutzung der Dienste",
        content: [
          "Sie verpflichten sich, Polaris nur zu rechtmäßigen Zwecken und im Einklang mit diesen Bedingungen zu nutzen. Laden Sie keine Gesundheitsinformationen über andere Personen hoch oder teilen Sie sie, sofern Sie keine ausdrückliche Genehmigung haben. Sie sind dafür verantwortlich, die Privatsphäre geschützter Gesundheitsinformationen (PHI) zu wahren und die Rechte Ihres Betreuungsteams zu respektieren.",
          "Die Plattform nutzt fortschrittliche Technologien, einschließlich der Google-Gemini-KI (bereitgestellt von Google), um Dokumente zu verarbeiten und Erkenntnisse bereitzustellen. KI‑generierte Inhalte dienen ausschließlich Informationszwecken, können unvollständig oder ungenau sein und müssen von Ihnen und Ihren medizinischen Fachkräften geprüft und verifiziert werden.",
          "Sie dürfen den Service nicht missbrauchen, insbesondere nicht durch den Versuch, auf nicht autorisierte Daten zuzugreifen, die Plattform zu stören oder die Software zu reverse‑engineeren oder automatisiert auszulesen, außer soweit gesetzlich erlaubt.",
        ],
      },
      {
        heading: "Benutzerkonten & Sicherheit",
        content: [
          "Sie sind dafür verantwortlich, Ihre Zugangsdaten vertraulich zu behandeln und alle Aktivitäten zu überwachen, die über Ihr Konto erfolgen. Wir setzen strenge Sicherheitsmaßnahmen ein, einschließlich expliziter headerbasierter Authentifizierung und Verschlüsselung, um Ihr Konto zu schützen.",
          "Sie müssen den Polaris-Support umgehend über jede unbefugte Nutzung oder vermutete Sicherheitsverletzung informieren. Wir behalten uns das Recht vor, Konten zu suspendieren, die verdächtige Aktivitäten aufweisen oder unsere Sicherheitsrichtlinien verletzen.",
        ],
      },
      {
        heading: "Zusammenarbeit mit dem Supportteam",
        content: [
          "Polaris ermöglicht Ihnen, Familienmitglieder, Freunde oder Fachpersonen in Ihr „Supportteam“ einzuladen. Sie bestimmen die jeweiligen Berechtigungen, wie Zugriff auf Dokumente, Biomarker oder Nachrichten.",
          "Alle Aktionen von Supportteam-Mitgliedern im Support-Workspace werden in einem unveränderlichen Audit-Log für Compliance- und Sicherheitszwecke aufgezeichnet. Sie sind dafür verantwortlich, wer auf Ihre Gesundheitsdaten zugreifen darf.",
        ],
      },
      {
        heading: "Zahlungen & Prämien",
        content: [
          "Bestimmte Premium‑Funktionen oder Dienste können über unseren Zahlungsdienstleister Stripe abgerechnet werden. Gebühren, Steuern und Abrechnungsbedingungen werden beim Kauf offengelegt. Alle Gebühren sind nicht erstattungsfähig, sofern gesetzlich nichts anderes vorgeschrieben ist.",
          "Polaris kann Prämienprogramme anbieten, die Anreize wie Amazon-Geschenkkarten für Engagement vergeben. Diese Prämien werden über APIs externer Anbieter verarbeitet und unterliegen den Geschäftsbedingungen der jeweiligen Herausgeber.",
        ],
      },
      {
        heading: "Dateneigentum & Lizenz",
        content: [
          "Sie behalten das volle Eigentum an den medizinischen Dokumenten und persönlichen Gesundheitsinformationen, die Sie bei Polaris hochladen. Durch das Hochladen erteilen Sie uns eine eingeschränkte, nicht exklusive Lizenz, diese Informationen ausschließlich zur Bereitstellung der Polaris-Dienste für Sie und Ihr Betreuungsteam zu hosten, zu verarbeiten, zu verschlüsseln und anzuzeigen.",
        ],
      },
      {
        heading: "Dienstverfügbarkeit und Änderungen",
        content: [
          "Unsere Plattform basiert auf einer verteilten Edge‑Architektur (Cloudflare Workers) für hohe Verfügbarkeit. Wir garantieren jedoch keinen unterbrechungs‑ oder fehlerfreien Betrieb; der Service kann vorübergehend wegen Wartung, Updates oder Umständen außerhalb unserer Kontrolle ausfallen.",
          "Wir können Teile des Service von Zeit zu Zeit ändern, aussetzen oder einstellen oder diese Bedingungen aktualisieren. Wenn eine Änderung Ihre Rechte wesentlich beeinträchtigt, werden wir Sie wie gesetzlich erforderlich angemessen informieren.",
        ],
      },
      {
        heading: "Beendigung",
        content: [
          "Wir können Ihren Zugriff auf Polaris jederzeit aussetzen oder beenden, wenn Sie diese Bedingungen verletzen, die Plattform missbrauchen oder gesetzliche Anforderungen dies verlangen. Sie können Ihr Konto jederzeit in den Einstellungen schließen.",
          "Nach der Beendigung endet Ihr Zugriff. Wir bewahren Daten auf und löschen sie gemäß unserer Datenschutzrichtlinie und dem anwendbaren Recht.",
        ],
      },
      {
        heading: "Gewährleistungsausschluss und Haftungsbeschränkung",
        content: [
          "Polaris wird „wie besehen“ und „wie verfügbar“ bereitgestellt. Soweit nach anwendbarem Recht zulässig, schließen wir alle ausdrücklichen oder stillschweigenden Gewährleistungen aus, einschließlich der Gewährleistung der Marktgängigkeit, Eignung für einen bestimmten Zweck und Nichtverletzung von Rechten Dritter.",
          "Soweit nach anwendbarem Recht zulässig, haften Polaris und seine verbundenen Unternehmen nicht für indirekte, zufällige, besondere, Folge‑ oder Strafschäden oder für den Verlust von Daten, Gewinnen oder Umsätzen. Unsere Gesamthaftung für Ansprüche im Zusammenhang mit dem Service übersteigt nicht die Beträge, die Sie in den 12 Monaten vor dem schadensauslösenden Ereignis an Polaris gezahlt haben, es sei denn, das Gesetz verlangt eine höhere Haftung.",
        ],
      },
      {
        heading: "Anwendbares Recht und Gerichtsstand",
        content: [
          "Diese Nutzungsbedingungen und alle daraus entstehenden oder damit zusammenhängenden Streitigkeiten unterliegen dem Recht der Republik Singapur und werden nach diesem ausgelegt, ohne Berücksichtigung der Kollisionsnormen.",
          "Sie stimmen zu, dass die Gerichte der Republik Singapur die ausschließliche Zuständigkeit für die Beilegung von Streitigkeiten oder Ansprüchen aus oder im Zusammenhang mit diesen Bedingungen haben.",
        ],
      },
      {
        heading: "Kontakt",
        content: [
          "Wenn du Fragen zu diesen Nutzungsbedingungen hast, kontaktiere uns unter support@polaris.dpath.ai.",
        ],
      },
    ],
  },
  privacy: {
    title: "Datenschutzerklärung",
    description:
      "Deine Privatsphäre hat höchste Priorität. Diese Richtlinie beschreibt, wie Polaris deine sensiblen Gesundheitsdaten sammelt, schützt, nutzt und weitergibt.",
    sections: [
      {
        heading: "Welche Informationen wir sammeln",
        content: [
          "Wir erheben nur die Informationen, die für die Bereitstellung unserer Dienste erforderlich sind, darunter:",
          "• Kontoinformationen: Name, E-Mail-Adresse und Authentifizierungsdaten.",
          "• Gesundheitsdaten: medizinische Dokumente, Biomarkerwerte, Ereignisse auf der Zeitachse sowie selbst gemeldete Symptome.",
          "• Nutzungsdaten: Interaktionen mit der Plattform, Anfragen an den KI-Assistenten und Aktivitäten des Supportteams (zum Zwecke der Auditierung protokolliert).",
          "• Gerätedaten: technische Informationen wie Browsertyp und Gerätekennungen für Sicherheit und Analysen.",
        ],
      },
      {
        heading: "Wie wir deine Informationen nutzen",
        content: [
          "Wir verwenden deine Daten, um:",
          "• Kerndienste bereitzustellen: Dokumente zu speichern, Gesundheitstimeline zu erstellen und die Kommunikation des Betreuungsteams zu unterstützen.",
          "• KI-Verarbeitung durchzuführen: Wir nutzen die Google-Gemini-KI (bereitgestellt von Google), um strukturierte Daten aus deinen Dokumenten zu extrahieren und klinische Erkenntnisse zu liefern. An diese Modelle gesendete Daten werden sicher verarbeitet.",
          "• Dienste zu verbessern: Aggregierte und anonymisierte Daten helfen uns, die Leistung der Plattform und das Nutzererlebnis zu optimieren.",
          "• Vorschriften einzuhalten: die Erfüllung regulatorischer Anforderungen, einschließlich HIPAA-Audit-Logs.",
        ],
      },
      {
        heading: "Rechtsgrundlage und Einwilligung",
        content: [
          "Wir verarbeiten deine personenbezogenen Daten, um den Service bereitzustellen, gesetzlichen Pflichten nachzukommen und, soweit erforderlich, auf Grundlage deiner Einwilligung. Gesundheitsdaten werden nur mit deiner ausdrücklichen Einwilligung oder soweit nach anwendbarem Recht zulässig verarbeitet.",
          "Du kannst deine Einwilligung jederzeit über die Kontoeinstellungen oder durch Kontaktaufnahme widerrufen; dies kann jedoch die Nutzung bestimmter Funktionen einschränken.",
          "Unsere Verarbeitung personenbezogener Daten unterliegt zudem der Datenschutz-Grundverordnung (DSGVO) der EU sowie dem Bundesdatenschutzgesetz (BDSG), die die Erhebung, Nutzung und Offenlegung personenbezogener Daten regeln.",
        ],
      },
      {
        heading: "Datenteilung und Offenlegung",
        content: [
          "Wir beschränken die Weitergabe von Daten strikt auf:",
          "• Dein Betreuungsteam: Informationen werden nur mit den Supportteam-Mitgliedern und Kliniker*innen geteilt, die du ausdrücklich einlädst und autorisierst.",
          "• Dienstleister: Wir setzen vertrauenswürdige Drittanbieter (z. B. Cloudflare, Google, Stripe) ein, die als Business Associates vertraglich verpflichtet sind, deine PHI zu schützen.",
          "• Gesetzliche Anforderungen: Wir können Informationen offenlegen, wenn dies gesetzlich vorgeschrieben ist oder die Sicherheit unserer Nutzer*innen geschützt werden muss.",
          "• De‑identifizierte/aggregierte Daten: Wir können de‑identifizierte oder aggregierte Informationen teilen oder veröffentlichen, die dich nicht vernünftigerweise identifizieren.",
          "Wir verkaufen deine persönlichen Gesundheitsdaten nicht und geben sie auch nicht zu Marketingzwecken weiter.",
        ],
      },
      {
        heading: "Datenaufbewahrung und Löschung",
        content: [
          "Wir bewahren deine personenbezogenen Daten und Gesundheitsdaten so lange auf, wie es für die Bereitstellung des Service und zur Erfüllung gesetzlicher und regulatorischer Anforderungen erforderlich ist. Aufbewahrungsfristen variieren je nach Datentyp und deiner Rechtsordnung.",
          "Wenn du dein Konto löschst, werden wir deine Daten innerhalb angemessener Frist löschen oder de‑identifizieren, außer soweit wir sie aus rechtlichen, Sicherheits‑ oder Audit‑Gründen aufbewahren müssen.",
        ],
      },
      {
        heading: "Internationale Übermittlungen",
        content: [
          "Polaris wird auf globaler Infrastruktur betrieben. Wenn du den Service außerhalb des Landes nutzt, in dem sich unsere Server befinden, können deine Daten in andere Länder übertragen und dort verarbeitet werden.",
          "Wir verwenden für solche Übermittlungen geeignete Schutzmaßnahmen, wie es das anwendbare Recht verlangt (z. B. Standardvertragsklauseln für Nutzer im EWR/Vereinigten Königreich).",
        ],
      },
      {
        heading: "Datensicherheit",
        content: [
          "Polaris setzt branchenführende Sicherheitsmaßnahmen ein:",
          "• Verschlüsselung: Daten werden während der Übertragung (TLS) und im Ruhezustand (AES-GCM) verschlüsselt, einschließlich zwischengespeicherter KI-Antworten.",
          "• Zugriffskontrolle: Rollenbasierte Zugriffskontrollen stellen sicher, dass nur autorisierte Benutzer*innen auf bestimmte Daten zugreifen können.",
          "• Infrastruktur: Unsere Plattform läuft auf einer sicheren, HIPAA-konformen Edge-Infrastruktur mit strikter Isolation.",
        ],
      },
      {
        heading: "Datenschutz von Kindern",
        content: [
          "Polaris richtet sich nicht an Kinder unter 16 (oder dem von Ihrem EU-Mitgliedstaat festgelegten Alter, das bis zu 13 Jahre betragen kann) Jahren und wir erheben deren personenbezogene Daten nicht wissentlich ohne elterliche Einwilligung.",
          "Wenn du glaubst, dass ein Kind uns Daten ohne entsprechende Einwilligung bereitgestellt hat, kontaktiere uns, damit wir geeignete Maßnahmen ergreifen können.",
        ],
      },
      {
        heading: "Deine Rechte und Wahlmöglichkeiten",
        content: [
          "Du hast das Recht:",
          "• auf deine Gesundheitsdaten zuzugreifen und sie zu exportieren,",
          "• deine persönlichen Informationen zu aktualisieren oder zu korrigieren,",
          "• den Zugriff für Supportteam-Mitglieder jederzeit zu widerrufen,",
          "• dein Konto und zugehörige Daten zu löschen, vorbehaltlich gesetzlicher Aufbewahrungspflichten.",
          "• soweit nach lokalem Recht vorgesehen, Einschränkung oder Widerspruch gegen bestimmte Verarbeitungen sowie Datenübertragbarkeit zu verlangen,",
          "• gegebenenfalls eine Beschwerde bei deiner zuständigen Datenschutzbehörde einzureichen.",
          "Gemäß der DSGVO der EU haben Sie möglicherweise auch das Recht auf: Löschung Ihrer Daten (Recht auf Vergessenwerden), Datenübertragbarkeit, Einschränkung der Verarbeitung und Widerspruch gegen automatisierte Entscheidungen, einschließlich Profiling.",
        ],
      },
      {
        heading: "Änderungen dieser Richtlinie",
        content: [
          "Wir können diese Datenschutzrichtlinie von Zeit zu Zeit aktualisieren. Wir veröffentlichen die aktualisierte Version in Polaris und passen gegebenenfalls das „Datum des Inkrafttretens“ an. Wenn eine Änderung deine Rechte wesentlich beeinträchtigt, werden wir dich wie gesetzlich erforderlich informieren.",
        ],
      },
      {
        heading: "Kontakt",
        content: [
          "Für Fragen zum Datenschutz oder zur Ausübung deiner Rechte kontaktiere unseren Privacy Officer unter support@polaris.dpath.ai.",
        ],
      },
    ],
  },
  medical: {
    title: "Medizinischer Haftungsausschluss",
    description:
      "Wichtige Einschränkungen hinsichtlich der medizinischen Informationen und KI-generierten Erkenntnisse, die Polaris bereitstellt.",
    sections: [
      {
        heading: "Keine medizinische Beratung",
        content: [
          "Polaris ist ein Gesundheitsmanagement-Tool und kein medizinischer Dienstleister. Die Inhalte, einschließlich KI-generierter Zusammenfassungen, NCCN-Leitlinienabgleiche, klinischer Studienempfehlungen und Timeline-Extraktionen, dienen ausschließlich Informations- und Bildungszwecken.",
          "Die Nutzung von Polaris begründet keine Arzt-Patienten-Beziehung. Die bereitgestellten Informationen ersetzen keine professionelle medizinische Beratung, Diagnose oder Behandlung.",
        ],
      },
      {
        heading: "Grenzen und Genauigkeit der KI",
        content: [
          "Unsere Plattform verwendet fortschrittliche künstliche Intelligenz (KI), um medizinische Dokumente zu verarbeiten. Trotz größter Sorgfalt können KI-Modelle Fehler („Halluzinationen“) machen oder komplexe klinische Daten falsch interpretieren.",
          "Du musst alle KI-Erkenntnisse, extrahierten Biomarker und Timeline-Ereignisse anhand deiner Originalunterlagen überprüfen und vor Entscheidungen unbedingt deine medizinische Fachperson konsultieren.",
        ],
      },
      {
        heading: "Klinische Leitlinien und Studien",
        content: [
          "Informationen zu NCCN-Leitlinien und klinischen Studien stammen aus komplexen Datenquellen. Die von der Plattform vorgeschlagenen Übereinstimmungen basieren auf verfügbaren Daten und spiegeln möglicherweise nicht die aktuellsten Protokolle oder deine vollständige klinische Situation wider. Besprich diese Optionen stets mit einer qualifizierten Onkologin oder einem qualifizierten Onkologen.",
        ],
      },
      {
        heading: "Notfälle",
        content: [
          "Polaris ist nicht für Notfälle ausgelegt und wir überwachen die Plattform nicht auf dringende medizinische Probleme. Bei einem medizinischen Notfall rufe deine lokale Notrufnummer (z. B. 112 in der EU oder 911 in den USA) an oder begib dich sofort in die nächstgelegene Notaufnahme.",
        ],
      },
      {
        heading: "Sprich mit deinem Arzt",
        content: [
          "Wende dich bei Fragen zu einem medizinischen Zustand immer an deinen Arzt oder eine andere qualifizierte medizinische Fachperson. Ignoriere niemals professionelle medizinische Ratschläge oder verzögere sie nicht aufgrund von Informationen auf Polaris.",
        ],
      },
    ],
  },
  security: {
    title: "Sicherheit",
    description:
      "Wie Polaris Ihre sensiblen Gesundheitsinformationen durch branchenführende Sicherheitspraktiken und Infrastruktur schützt.",
    sections: [
      {
        heading: "Datenverschlüsselung",
        content: [
          "Alle Daten, die zu und von Polaris übertragen werden, sind mit TLS (Transport Layer Security) verschlüsselt. Ihre Gesundheitsakten und persönlichen Informationen werden im Ruhezustand mit AES-GCM-Verschlüsselung verschlüsselt, einschließlich zwischengespeicherter KI-Antworten.",
          "Verschlüsselungsschlüssel werden sicher verwaltet und regelmäßig rotiert, um das höchste Schutzniveau für Ihre sensiblen Daten zu gewährleisten.",
        ],
      },
      {
        heading: "Authentifizierung und Zugriffskontrolle",
        content: [
          "Polaris verwendet explizite Header-basierte Authentifizierung, um jede Anfrage zu verifizieren. Wir unterstützen sichere Anmeldemethoden, einschließlich E-Mail/Passwort und Google OAuth.",
          "Rollenbasierte Zugriffskontrollen stellen sicher, dass nur autorisierte Benutzer auf bestimmte Daten zugreifen können. Sie kontrollieren, wer Ihre Gesundheitsinformationen einsehen oder verwalten kann, durch detaillierte Berechtigungseinstellungen.",
        ],
      },
      {
        heading: "Infrastruktursicherheit",
        content: [
          "Unsere Plattform läuft auf dem globalen Edge-Netzwerk von Cloudflare und bietet Sicherheit auf Unternehmensniveau, DDoS-Schutz und hohe Verfügbarkeit. Daten werden in sicheren, isolierten Umgebungen verarbeitet.",
          "Wir setzen strenge Netzwerksicherheitsrichtlinien, regelmäßige Sicherheitsaudits und kontinuierliche Überwachung ein, um potenzielle Bedrohungen zu erkennen und darauf zu reagieren.",
        ],
      },
      {
        heading: "Audit-Protokollierung",
        content: [
          "Alle Zugriffe auf Patientendaten werden in einem unveränderlichen Audit-Trail protokolliert. Dies umfasst, wer auf welche Daten zugegriffen hat, wann und welche Aktionen durchgeführt wurden.",
          "Audit-Protokolle helfen, Verantwortlichkeit sicherzustellen, und ermöglichen es Ihnen, die Aktivitäten auf Ihrem Konto jederzeit zu überprüfen.",
        ],
      },
      {
        heading: "Compliance und Standards",
        content: [
          "Polaris wurde unter Berücksichtigung der Compliance im Gesundheitswesen entwickelt. Wir implementieren Sicherheitskontrollen, die auf die HIPAA-Anforderungen zum Schutz geschützter Gesundheitsinformationen (PHI) abgestimmt sind.",
          "Unsere Sicherheitspraktiken folgen Branchenstandards und Best Practices für den Schutz von Gesundheitsdaten.",
          "Darüber hinaus erfüllt Polaris die Anforderungen der Datenschutz-Grundverordnung (DSGVO) der EU und des Bundesdatenschutzgesetzes (BDSG), die die Erhebung, Nutzung, Offenlegung und den Schutz personenbezogener Daten regeln.",
        ],
      },
      {
        heading: "Sichere Entwicklung",
        content: [
          "Unser Entwicklungsteam folgt sicheren Programmierpraktiken, einschließlich regelmäßiger Code-Reviews, automatisierter Sicherheitstests und Schwachstellenscans.",
          "Wir verwenden zeitkonstante Vergleiche für sensible Operationen und implementieren Schutzmaßnahmen gegen häufige Web-Schwachstellen (OWASP Top 10).",
        ],
      },
      {
        heading: "Reaktion auf Sicherheitsvorfälle",
        content: [
          "Wir unterhalten einen Incident-Response-Plan, um schnell auf Sicherheitsereignisse reagieren zu können. Im unwahrscheinlichen Fall einer Datenschutzverletzung werden wir betroffene Benutzer gemäß geltendem Recht benachrichtigen.",
          "Wenn Sie eine Sicherheitslücke entdecken, melden Sie diese bitte an security@polaris.dpath.ai.",
        ],
      },
    ],
  },
} satisfies LegalDocumentsContent;
