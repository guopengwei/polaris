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
          "Durch den Zugriff auf oder die Nutzung von Polaris erklären Sie sich mit diesen Nutzungsbedingungen und unserer Datenschutzrichtlinie einverstanden. Polaris ist ein Produkt von DPATH PTE. LTD., einem Unternehmen aus Singapur. Polaris ist eine Plattform zur Versorgungskoordination und Verwaltung von Gesundheitsakten, die Patienten und ihren autorisierten Betreuungspersonen dabei helfen soll, Informationen zu organisieren und mit medizinischem Personal sowie Betreuungspersonen zusammenzuarbeiten. Wenn Sie diesen Bedingungen nicht zustimmen, ist Ihnen die Nutzung des Dienstes strengstens untersagt.",
        ],
      },
      {
        heading: "Teilnahmeberechtigung und Einhaltung lokaler Gesetze",
        content: [
          "Mit der Erstellung eines Kontos sichern Sie zu und gewährleisten, dass Sie mindestens 18 Jahre alt sind (oder die Volljährigkeit in Ihrer Rechtsordnung erreicht haben). Wenn Sie minderjährig sind, muss ein Elternteil oder gesetzlicher Vormund das Konto erstellen und beaufsichtigen.",
          "Sie dürfen Polaris nur in Rechtsordnungen nutzen, in denen dies rechtmäßig ist, und müssen alle anwendbaren lokalen Gesetze und Vorschriften einhalten, insbesondere solche zum Schutz von Gesundheitsdaten und zum Datenexport.",
        ],
      },
      {
        heading: "Nutzung der Dienste",
        content: [
          "Sie verpflichten sich, Polaris nur zu rechtmäßigen Zwecken und im Einklang mit diesen Bedingungen zu nutzen. Laden Sie keine Gesundheitsinformationen über eine andere Person hoch und teilen Sie diese nicht, es sei denn, Sie verfügen über deren ausdrückliche Genehmigung. Sie sind dafür verantwortlich, die Privatsphäre geschützter Gesundheitsinformationen (PHI) zu wahren und die Rechte Ihres Betreuungsteams zu respektieren.",
          "Die Plattform nutzt fortschrittliche Technologien, einschließlich von Google bereitgestellter Google-KI-Modelle, um Dokumente zu verarbeiten und Erkenntnisse bereitzustellen. KI‑generierte Inhalte dienen ausschließlich Informationszwecken, können unvollständig oder ungenau sein und müssen von Ihnen und Ihren medizinischen Fachkräften geprüft und verifiziert werden.",
          "Sie dürfen den Service nicht missbrauchen, insbesondere nicht durch den Versuch, auf nicht autorisierte Daten zuzugreifen, die Plattform zu stören oder die Software durch Reverse Engineering zurückzuentwickeln oder automatisiert auszulesen (Scraping), außer soweit gesetzlich erlaubt.",
        ],
      },
      {
        heading: "Benutzerkonten & Sicherheit",
        content: [
          "Sie sind dafür verantwortlich, die Vertraulichkeit Ihrer Zugangsdaten zu wahren, und sind für alle Aktivitäten verantwortlich, die unter Ihrem Konto erfolgen. Wir setzen strenge Sicherheitsmaßnahmen ein, einschließlich expliziter headerbasierter Authentifizierung und Verschlüsselung, um Ihr Konto zu schützen.",
          "Sie müssen den Polaris-Support umgehend über jede unbefugte Nutzung oder vermutete Sicherheitsverletzung informieren. Wir behalten uns das Recht vor, Konten zu suspendieren, die verdächtige Aktivitäten aufweisen oder unsere Sicherheitsrichtlinien verletzen.",
        ],
      },
      {
        heading: "Zusammenarbeit mit Betreuungspersonen",
        content: [
          "Polaris ermöglicht Ihnen, Familienmitglieder, Freunde oder Fachpersonen zu Ihren „Caregivers“ (Betreuungspersonen) einzuladen. Sie bestimmen die spezifischen Berechtigungen, die jedem Mitglied gewährt werden, wie etwa den Zugriff auf Dokumente, Biomarker oder Nachrichten.",
          "Unterstützte sicherheitsrelevante Aktionen von Betreuungspersonen im Support-Workspace werden zu Prüf- und Sicherheitsüberwachungszwecken aufgezeichnet. Der Audit-Umfang muss für jeden Workflow validiert werden. Sie sind dafür verantwortlich zu verwalten, wer Zugriff auf Ihre Gesundheitsdaten hat.",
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
          "Sie behalten das volle Eigentum an den medizinischen Dokumenten und persönlichen Gesundheitsinformationen, die Sie auf Polaris hochladen. Durch das Hochladen von Inhalten gewähren Sie uns eine beschränkte, nicht-exklusive, weltweite Lizenz, diese Informationen ausschließlich zum Zweck der Bereitstellung der Polaris-Dienste für Sie und Ihr benanntes Betreuungsteam zu hosten, zu verarbeiten, zu verschlüsseln und anzuzeigen.",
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
          "Soweit nach geltendem Recht maximal zulässig, haften Polaris und seine verbundenen Unternehmen nicht für indirekte, zufällige, besondere Schäden, Folgeschäden oder Strafschadensersatz oder für den Verlust von Daten, Gewinnen oder Einnahmen. Unsere Gesamthaftung für jegliche Ansprüche im Zusammenhang mit dem Dienst übersteigt nicht die Beträge, die Sie in den 12 Monaten vor dem anspruchsbegründenden Ereignis an uns gezahlt haben, es sei denn, das anwendbare Recht schreibt eine weitergehende Haftung vor.",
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
          "Wenn Sie Fragen zu diesen Nutzungsbedingungen haben, kontaktieren Sie uns bitte unter support@polaris.dpath.ai.",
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
          "• Nutzungsdaten: Interaktionen mit der Plattform, Anfragen an den KI-Assistenten und Aktivitäten von Betreuungspersonen (zu Prüfzwecken protokolliert).",
          "• Gerätedaten: technische Informationen wie Browsertyp und Gerätekennungen für Sicherheit und Analysen.",
        ],
      },
      {
        heading: "Wie wir deine Informationen nutzen",
        content: [
          "Wir verwenden deine Daten, um:",
          "• Kerndienste bereitzustellen: Dokumente zu speichern, Gesundheits-Timelines zu erstellen und die Kommunikation des Betreuungsteams zu unterstützen.",
          "• Optionale KI-Verarbeitung: Wenn eine Funktion und ihre Bereitstellungssteuerungen aktiviert sind, können Daten an die im jeweiligen Hinweis genannten Auftragsverarbeiter übermittelt werden. Bitte prüfe den Funktionshinweis vor der Nutzung.",
          "• Dienste verbessern: Wir verwenden betriebliche Telemetriedaten, die so ausgelegt sind, dass Inhalte von Gesundheitsakten ausgeschlossen sind. Gesundheitsakten sind ohne gesondertes Opt-in nicht für Forschung oder Modellverbesserungen freigegeben.",
          "• Rechts- und Sicherheitsbetrieb: Erfüllung geltender Pflichten und Führung unterstützter Sicherheitsüberwachungsprotokolle.",
        ],
      },
      {
        heading: "Rechtsgrundlage und Einwilligung",
        content: [
          "Wir verarbeiten deine personenbezogenen Daten, um den Service bereitzustellen, gesetzlichen Pflichten nachzukommen und, soweit erforderlich, auf Grundlage deiner Einwilligung. Gesundheitsdaten werden nur mit deiner ausdrücklichen Einwilligung oder soweit nach anwendbarem Recht zulässig verarbeitet.",
          "Du kannst deine Einwilligung jederzeit über die Kontoeinstellungen oder durch Kontaktaufnahme widerrufen; dies kann jedoch die Nutzung bestimmter Funktionen einschränken.",
          "Unsere Verarbeitung personenbezogener Daten unterliegt zudem dem Personal Data Protection Act 2012 (PDPA) von Singapur, der Pflichten für die Erhebung, Nutzung und Offenlegung personenbezogener Daten festlegt.",
        ],
      },
      {
        heading: "Datenweitergabe und Offenlegung",
        content: [
          "Wir beschränken die Weitergabe von Daten strikt auf:",
          "• Dein Betreuungsteam: Informationen werden nur mit den jeweiligen Betreuungspersonen und medizinischen Fachkräften geteilt, die du ausdrücklich einlädst und autorisierst.",
          "• Dienstleister: Wir setzen externe Auftragsverarbeiter wie Cloudflare, Google und Stripe für die offengelegten Zwecke ein. Der Betreiber der jeweiligen Bereitstellung muss die geltenden Verträge, Regionen, Aufbewahrungseinstellungen und etwaig erforderliche Vereinbarungen zur Auftragsverarbeitung (Business Associate Agreements) prüfen, bevor regulierte Gesundheitsdaten verarbeitet werden.",
          "• Gesetzliche Anforderungen: Wir können Informationen offenlegen, wenn dies gesetzlich vorgeschrieben ist oder die Sicherheit unserer Nutzer*innen geschützt werden muss.",
          "• Optionale Forschungsdaten: Die Weitergabe zu Forschungszwecken erfordert ein gesondertes kampagnenspezifisches Opt-in und ein genehmigtes Freigabeverfahren. Eine De-Identifizierung verringert das Datenschutzrisiko, schließt es jedoch nicht vollständig aus.",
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
          "Polaris umfasst mehrschichtige Sicherheitskontrollen, die für jede Bereitstellung validiert werden müssen:",
          "• Verschlüsselung: TLS schützt Daten bei der Übertragung. AES-GCM auf Anwendungsebene schützt derzeit ausgewählte Caches und Geheimnisse; andere gespeicherte Daten stützen sich auf die konfigurierten Schutzmaßnahmen der Infrastruktur.",
          "• Zugriffskontrolle: Rollenbasierte Zugriffskontrollen stellen sicher, dass nur autorisierte Benutzer*innen auf bestimmte Daten zugreifen können.",
          "• Infrastruktur: Die Plattform nutzt Edge-Infrastruktur und logische Isolationskontrollen. Die Leistungsfähigkeit der Infrastruktur allein begründet noch keine Einhaltung gesetzlicher Vorschriften (Compliance).",
        ],
      },
      {
        heading: "Datenschutz von Kindern",
        content: [
          "Polaris richtet sich nicht an Kinder unter 13 Jahren (oder einer anderen Altersgrenze nach lokalem Recht), und wir erheben wissentlich keine personenbezogenen Daten von Kindern ohne elterliche Einwilligung.",
          "Wenn du glaubst, dass ein Kind uns Daten ohne entsprechende Einwilligung bereitgestellt hat, kontaktiere uns, damit wir geeignete Maßnahmen ergreifen können.",
        ],
      },
      {
        heading: "Deine Rechte und Wahlmöglichkeiten",
        content: [
          "Du hast das Recht:",
          "• auf deine Gesundheitsdaten zuzugreifen und sie zu exportieren,",
          "• deine persönlichen Informationen zu aktualisieren oder zu korrigieren,",
          "• den Zugriff für Betreuungspersonen jederzeit zu widerrufen,",
          "• dein Konto und zugehörige Daten zu löschen, vorbehaltlich gesetzlicher Aufbewahrungspflichten.",
          "• soweit nach lokalem Recht vorgesehen, Einschränkung oder Widerspruch gegen bestimmte Verarbeitungen sowie Datenübertragbarkeit zu verlangen,",
          "• gegebenenfalls eine Beschwerde bei deiner zuständigen Datenschutzbehörde einzureichen.",
          "Abhängig von deiner Rechtsordnung hast du nach den lokalen Datenschutzgesetzen möglicherweise zusätzliche Rechte, wie das Recht auf Löschung, Datenübertragbarkeit, Einschränkung der Verarbeitung oder Widerspruch gegen eine automatisierte Entscheidungsfindung.",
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
          "Polaris ist ein Gesundheitsmanagement-Tool und kein medizinischer Leistungserbringer. Die Inhalte, einschließlich KI-generierter Zusammenfassungen, NCCN-Leitlinienabgleiche, Abgleiche klinischer Studien und Timeline-Extraktionen, dienen ausschließlich Informations- und Bildungszwecken.",
          "Die Nutzung von Polaris begründet keine Arzt-Patienten-Beziehung. Die bereitgestellten Informationen ersetzen keine professionelle medizinische Beratung, Diagnose oder Behandlung.",
        ],
      },
      {
        heading: "Grenzen und Genauigkeit der KI",
        content: [
          "Unsere Plattform verwendet fortschrittliche künstliche Intelligenz (KI), um medizinische Dokumente zu verarbeiten. Trotz größter Sorgfalt können KI-Modelle Fehler („Halluzinationen“) machen oder komplexe klinische Daten falsch interpretieren.",
          "Du musst alle KI-generierten Erkenntnisse, extrahierten Biomarker und Timeline-Ereignisse anhand deiner Originalunterlagen überprüfen und deine medizinische Fachperson konsultieren, bevor du Entscheidungen auf Grundlage dieser Daten triffst.",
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
          "Hole bei Fragen zu einem medizinischen Zustand stets den Rat deines Arztes oder einer anderen qualifizierten medizinischen Fachperson ein. Ignoriere niemals professionellen medizinischen Rat und schiebe das Einholen von ärztlichem Rat niemals aufgrund von Informationen auf, die du auf Polaris gelesen hast.",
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
          "Polaris ist für die Verwendung von TLS für den Netzwerktransport ausgelegt. AES-GCM auf Anwendungsebene schützt derzeit ausgewählte Caches und Geheimnisse; Gesundheitsakten und andere gespeicherte Daten stützen sich auf die Schutzmaßnahmen des konfigurierten Speicheranbieters, es sei denn, eine Bereitstellung ergänzt eine Envelope-Verschlüsselung auf Anwendungsebene.",
          "Bereitstellungsbetreiber müssen Schlüsselverwaltung, Speicherverschlüsselung, Zugriffsrichtlinien, Backups, Aufbewahrungs- und Rotationseinstellungen validieren, bevor sie sensible Daten verarbeiten.",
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
          "Polaris erfasst Audit-Ereignisse für unterstützte sicherheitsrelevante und klinische Aktionen. Die Abdeckung variiert je nach Workflow und muss validiert werden; wir erheben keinen Anspruch darauf, dass derzeit jeder Lesevorgang erfasst wird.",
          "Der verfügbare Audit-Verlauf unterstützt Untersuchungen und Nachvollziehbarkeit, vorbehaltlich der konfigurierten Aufbewahrungs- und Zugriffskontrollen.",
        ],
      },
      {
        heading: "Compliance und Standards",
        content: [
          "Polaris enthält Kontrollmechanismen, die regulierte Bereitstellungen unterstützen können; die Software und die Infrastruktur begründen jedoch für sich genommen keine HIPAA-, GDPR- oder PDPA-Compliance.",
          "Jeder Betreiber muss eine für die jeweilige Rechtsordnung spezifische rechtliche, sicherheitstechnische, vertragliche und konfigurationsbezogene Prüfung durchführen, bevor regulierte Gesundheitsdaten verarbeitet werden.",
          "Zu den anwendbaren Datenschutzgesetzen können je nach Betreiber, Nutzern, Zweck und Standort HIPAA, GDPR und der PDPA von Singapur gehören.",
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
