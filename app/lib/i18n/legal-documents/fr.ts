import type { LegalDocumentsContent } from "../legal-documents";

export const legalDocuments = {
  terms: {
    title: "Conditions d’utilisation",
    description:
      "Ces conditions régissent votre accès à la plateforme Polaris et son utilisation, y compris notre application web, nos interfaces mobiles et nos services alimentés par l’IA.",
    sections: [
      {
        heading: "Acceptation des conditions",
        content: [
          "En accédant à Polaris ou en l’utilisant, vous acceptez d’être lié par les présentes Conditions d’utilisation et notre Politique de confidentialité. Polaris est un produit de DPATH PTE. LTD., une entreprise singapourienne. Polaris est une plateforme de coordination des soins et de gestion des dossiers de santé destinée à aider les patients et leurs aidants autorisés à organiser les informations et à collaborer avec les équipes cliniques et les aidants. Si vous n’acceptez pas ces conditions, il vous est strictement interdit d’utiliser le Service.",
        ],
      },
      {
        heading: "Éligibilité et respect des lois locales",
        content: [
          "En créant un compte, vous déclarez et garantissez que vous êtes âgé d’au moins 18 ans (ou l’âge de la majorité dans votre juridiction). Si vous êtes mineur, un parent ou un tuteur légal doit créer et superviser le compte.",
          "Vous ne pouvez utiliser Polaris que dans les juridictions où cela est légal et conformément à toutes les lois et réglementations locales applicables, notamment celles relatives à la confidentialité des données de santé et à l’exportation des données.",
        ],
      },
      {
        heading: "Utilisation des services",
        content: [
          "Vous vous engagez à utiliser Polaris uniquement à des fins légales et conformément aux présentes conditions. N’importez ni ne partagez d’informations de santé concernant une autre personne sans son autorisation explicite. Il vous incombe de protéger la confidentialité des Informations de santé protégées (PHI) et de respecter les droits des membres de votre équipe de soins.",
          "La plateforme utilise des technologies avancées, notamment les modèles d’IA Google fournis par Google, pour traiter les documents et faire ressortir des informations. Le contenu généré par l’IA est fourni uniquement à titre informatif, peut être incomplet ou inexact et doit être examiné et vérifié par vous et vos professionnels de santé.",
          "Vous ne devez pas détourner l’utilisation du Service, notamment en tentant d’accéder à des données sans autorisation, en perturbant la plateforme ou en procédant à de l’ingénierie inverse ou au scraping automatisé du logiciel, sauf autorisation légale.",
        ],
      },
      {
        heading: "Comptes et sécurité",
        content: [
          "Vous êtes responsable de la confidentialité de vos identifiants et de toutes les activités effectuées via votre compte. Nous appliquons des mesures de sécurité strictes, incluant une authentification explicite basée sur les en-têtes et le chiffrement, afin de protéger votre compte.",
          "Vous devez avertir immédiatement l’équipe d’assistance Polaris en cas d’utilisation non autorisée ou de suspicion de violation de sécurité. Nous nous réservons le droit de suspendre les comptes présentant une activité suspecte ou enfreignant nos politiques de sécurité.",
        ],
      },
      {
        heading: "Collaboration avec l’équipe de soutien",
        content: [
          "Polaris vous permet d’inviter des proches, des amis ou des professionnels à rejoindre votre « équipe de soutien ». Vous contrôlez les autorisations accordées à chaque membre, comme l’accès aux documents, aux biomarqueurs ou à la messagerie.",
          "Les actions des aidants sensibles pour la sécurité et prises en charge dans l’espace de travail d’assistance sont enregistrées pour l’audit et la surveillance de la sécurité. La couverture d’audit doit être validée pour chaque flux de travail. Vous êtes responsable de la gestion des personnes ayant accès à vos données de santé.",
        ],
      },
      {
        heading: "Paiements et récompenses",
        content: [
          "Certaines fonctionnalités premium ou certains services peuvent être facturés via notre prestataire de paiement Stripe. Les frais, taxes et conditions de facturation seront indiqués au moment de l’achat. Tous les frais sont non remboursables, sauf obligation légale contraire.",
          "Polaris peut proposer des programmes de récompenses qui distribuent des incitations, comme des cartes cadeaux Amazon, en échange de votre engagement. Ces récompenses sont traitées via des API de fournisseurs externes et sont soumises aux conditions des émetteurs concernés.",
        ],
      },
      {
        heading: "Propriété des données et licence",
        content: [
          "Vous conservez l’entière propriété des documents médicaux et des informations de santé personnelles que vous téléversez sur Polaris. En téléversant du contenu, vous nous accordez une licence limitée, non exclusive et mondiale pour héberger, traiter, chiffrer et afficher ces informations uniquement dans le but de vous fournir les services Polaris ainsi qu’à votre équipe de soins désignée.",
        ],
      },
      {
        heading: "Disponibilité du service et modifications",
        content: [
          "Notre plateforme repose sur une architecture distribuée en périphérie (Cloudflare Workers) conçue pour assurer une haute disponibilité. Toutefois, nous ne garantissons pas un fonctionnement ininterrompu ou exempt d’erreurs, et le service peut être temporairement interrompu pour maintenance, mises à jour ou circonstances indépendantes de notre volonté.",
          "Nous pouvons modifier, suspendre ou arrêter certaines parties du Service, ou mettre à jour les présentes conditions, de temps à autre. Si une modification affecte de manière significative vos droits, nous vous fournirons un préavis raisonnable comme l’exige la loi.",
        ],
      },
      {
        heading: "Résiliation",
        content: [
          "Nous pouvons suspendre ou mettre fin à votre accès à Polaris à tout moment en cas de violation des présentes conditions, de mauvaise utilisation de la plateforme ou d’obligation légale. Vous pouvez supprimer votre compte à tout moment depuis vos paramètres.",
          "En cas de résiliation, votre accès cessera. Nous conserverons et supprimerons les données conformément à notre Politique de confidentialité et au droit applicable.",
        ],
      },
      {
        heading: "Exclusion de garanties et limitation de responsabilité",
        content: [
          "Polaris est fourni « en l’état » et « selon disponibilité ». Dans la mesure maximale permise par la loi applicable, nous excluons toute garantie, expresse ou implicite, y compris les garanties de qualité marchande, d’adéquation à un usage particulier et de non‑contrefaçon.",
          "Dans toute la mesure permise par la loi applicable, Polaris et ses sociétés affiliées ne pourront être tenues responsables des dommages indirects, accessoires, spéciaux, consécutifs ou punitifs, ni de la perte de données, de profits ou de revenus. Notre responsabilité totale au titre de toute réclamation liée au Service ne dépassera pas les montants que vous nous avez payés au cours des 12 mois précédant l'événement donnant lieu à la réclamation, sauf si la loi applicable exige une responsabilité supérieure.",
        ],
      },
      {
        heading: "Loi applicable et juridiction",
        content: [
          "Les présentes Conditions d'utilisation et tout litige en découlant ou s'y rapportant sont régis et interprétés conformément aux lois de la République de Singapour, sans tenir compte de ses dispositions relatives aux conflits de lois.",
          "Vous acceptez que les tribunaux de la République de Singapour aient compétence exclusive pour régler tout litige ou réclamation découlant des présentes Conditions ou s'y rapportant.",
        ],
      },
      {
        heading: "Contactez-nous",
        content: [
          "Pour toute question concernant ces Conditions d'utilisation, contactez-nous à l'adresse support@polaris.dpath.ai.",
        ],
      },
    ],
  },
  privacy: {
    title: "Politique de confidentialité",
    description:
      "Votre vie privée est primordiale. Cette politique détaille la manière dont Polaris collecte, protège, utilise et partage vos données de santé sensibles.",
    sections: [
      {
        heading: "Informations que nous collectons",
        content: [
          "Nous collectons les informations nécessaires pour fournir nos services, notamment :",
          "• Informations de compte : nom, adresse e-mail et identifiants d’authentification.",
          "• Données de santé : documents médicaux, relevés de biomarqueurs, événements de la chronologie et symptômes auto-déclarés.",
          "• Données d’utilisation : interactions avec la plateforme, requêtes adressées à l’assistant IA et activités de l’équipe de soutien (journalisées à des fins d’audit).",
          "• Données d’appareil : informations techniques telles que le type de navigateur et les identifiants d’appareil pour la sécurité et l’analyse.",
        ],
      },
      {
        heading: "Comment nous utilisons vos informations",
        content: [
          "Nous utilisons vos données pour :",
          "• Fournir les services essentiels : stockage des documents, génération de chronologies de santé et facilitation de la messagerie avec l’équipe de soins.",
          "• Traitement par IA optionnel : lorsqu’une fonctionnalité et ses contrôles de déploiement sont activés, les données peuvent être envoyées aux sous-traitants identifiés dans la notice applicable. Veuillez consulter la notice de la fonctionnalité avant toute utilisation.",
          "• Améliorer les services : nous utilisons une télémétrie opérationnelle conçue pour exclure le contenu des dossiers de santé. Les dossiers de santé ne sont pas autorisés pour la recherche ou l’amélioration des modèles sans un consentement explicite distinct (opt-in).",
          "• Opérations juridiques et de sécurité : respecter les obligations applicables et tenir à jour les registres d’audit de sécurité pris en charge.",
        ],
      },
      {
        heading: "Base légale et consentement",
        content: [
          "Nous traitons vos informations personnelles afin de fournir le Service, de respecter nos obligations légales et, lorsque cela est requis, sur la base de votre consentement. Les données de santé ne sont traitées qu’avec votre consentement explicite ou lorsque la loi applicable le permet.",
          "Vous pouvez retirer votre consentement à tout moment via les paramètres de votre compte ou en nous contactant, mais cela peut limiter certaines fonctionnalités.",
          "Notre traitement des données personnelles est également soumis à la loi singapourienne de 2012 sur la protection des données personnelles (Personal Data Protection Act 2012 - PDPA), qui définit les obligations relatives à la collecte, à l’utilisation et à la divulgation des données personnelles.",
        ],
      },
      {
        heading: "Partage et divulgation des données",
        content: [
          "Nous limitons strictement le partage de données à :",
          "• Votre équipe de soins : les informations ne sont partagées qu’avec les membres de l’équipe de soutien et les cliniciens que vous invitez et autorisez explicitement.",
          "• Prestataires de services : nous faisons appel à des sous-traitants tiers tels que Cloudflare, Google et Stripe pour les finalités divulguées. L’opérateur de chaque déploiement doit vérifier les contrats applicables, les régions, les paramètres de conservation et tout accord d’associé commercial (BAA) requis avant de traiter des données de santé réglementées.",
          "• Obligations légales : nous pouvons divulguer des informations si la loi l’exige ou pour protéger la sécurité de nos utilisateurs.",
          "• Données de recherche optionnelles : la communication de données à des fins de recherche nécessite un consentement (opt-in) distinct propre à la campagne et un processus de diffusion approuvé. La désidentification réduit mais n’élimine pas les risques pour la vie privée.",
          "Nous ne vendons jamais vos informations de santé personnelles et ne les partageons pas à des fins marketing.",
        ],
      },
      {
        heading: "Conservation et suppression des données",
        content: [
          "Nous conservons vos données personnelles et de santé aussi longtemps que nécessaire pour fournir le Service et satisfaire aux obligations légales et réglementaires. Les durées de conservation varient selon le type de données et votre juridiction.",
          "Lorsque vous supprimez votre compte, nous supprimerons ou désidentifierons vos données dans un délai raisonnable, sauf si nous devons les conserver pour des raisons légales, de sécurité ou d’audit.",
        ],
      },
      {
        heading: "Transferts internationaux",
        content: [
          "Polaris est hébergé sur une infrastructure mondiale. Si vous utilisez le Service depuis un pays différent de celui où se trouvent nos serveurs, vos données peuvent être transférées et traitées dans d’autres pays.",
          "Nous mettons en place des garanties appropriées pour ces transferts, conformément au droit applicable (par exemple, des clauses contractuelles types pour les utilisateurs de l’EEE/Royaume‑Uni).",
        ],
      },
      {
        heading: "Sécurité des données",
        content: [
          "Polaris comprend des contrôles de sécurité multicouches qui doivent être validés pour chaque déploiement :",
          "• Chiffrement : TLS protège les données en transit. Le chiffrement AES-GCM au niveau de l’application protège actuellement certains caches et secrets sélectionnés ; les autres données stockées reposent sur les protections d’infrastructure configurées.",
          "• Contrôle d’accès : des contrôles basés sur les rôles garantissent que seules les personnes autorisées accèdent à des données spécifiques.",
          "• Infrastructure : la plateforme utilise une infrastructure de périphérie (edge) et des contrôles d’isolation logique. La capacité de l’infrastructure ne suffit pas à elle seule à établir la conformité réglementaire.",
        ],
      },
      {
        heading: "Vie privée des enfants",
        content: [
          "Polaris ne s’adresse pas aux enfants de moins de 13 ans (ou d’un autre seuil d’âge prévu par la législation locale) et nous ne collectons pas sciemment leurs données personnelles sans consentement parental.",
          "Si vous pensez qu’un enfant nous a fourni des données sans le consentement requis, contactez‑nous afin que nous puissions prendre les mesures appropriées.",
        ],
      },
      {
        heading: "Vos droits et choix",
        content: [
          "Vous avez le droit de :",
          "• Accéder à vos données de santé et les exporter.",
          "• Mettre à jour ou corriger vos informations personnelles.",
          "• Révoquer l’accès des membres de l’équipe de soutien à tout moment.",
          "• Supprimer votre compte et les données associées, sous réserve des obligations légales de conservation.",
          "• Demander la limitation ou l’opposition à certains traitements et la portabilité des données lorsque la loi locale le prévoit.",
          "• Déposer une plainte auprès de votre autorité locale de protection des données, le cas échéant.",
          "Selon votre juridiction, vous pouvez disposer de droits supplémentaires en vertu des lois locales sur la protection des données, tels que le droit à l’effacement, à la portabilité des données, à la limitation du traitement ou à l’opposition à la prise de décision automatisée.",
        ],
      },
      {
        heading: "Modifications de cette politique",
        content: [
          "Nous pouvons mettre à jour cette Politique de confidentialité de temps à autre. Nous publierons la version mise à jour dans Polaris et, le cas échéant, actualiserons la date d’entrée en vigueur. Si une modification affecte de manière significative vos droits, nous vous en informerons comme l’exige la loi.",
        ],
      },
      {
        heading: "Contactez-nous",
        content: [
          "Pour toute question relative à la confidentialité ou pour exercer vos droits, contactez notre Responsable de la confidentialité à support@polaris.dpath.ai.",
        ],
      },
    ],
  },
  medical: {
    title: "Avertissement médical",
    description:
      "Limitations importantes concernant les informations médicales et les aperçus générés par l’IA fournis par Polaris.",
    sections: [
      {
        heading: "Ne constitue pas un avis médical",
        content: [
          "Polaris est un outil de gestion de la santé, pas un prestataire de soins. Les contenus, y compris les résumés générés par l’IA, les correspondances avec les lignes directrices NCCN, les suggestions d’essais cliniques et les extractions de la chronologie, sont fournis uniquement à titre informatif et éducatif.",
          "L’utilisation de Polaris ne crée pas de relation médecin-patient. Les informations fournies ne remplacent pas l’avis, le diagnostic ou le traitement d’un professionnel de santé.",
        ],
      },
      {
        heading: "Limites et précision de l’IA",
        content: [
          "Notre plateforme utilise une intelligence artificielle avancée (IA) pour traiter les documents médicaux. Malgré tous nos efforts, les modèles d’IA peuvent commettre des erreurs (« hallucinations ») ou mal interpréter des données cliniques complexes.",
          "Vous devez vérifier toutes les informations générées par l’IA, les biomarqueurs extraits et les événements de la chronologie avec vos dossiers médicaux originaux et consulter votre professionnel de santé avant de prendre toute décision fondée sur ces données.",
        ],
      },
      {
        heading: "Lignes directrices cliniques et essais",
        content: [
          "Les informations relatives aux lignes directrices NCCN et aux essais cliniques proviennent de sources de données complexes. Les correspondances proposées sont des suggestions basées sur les données disponibles et peuvent ne pas refléter les protocoles les plus récents ni votre situation clinique complète. Discutez toujours de ces options avec un oncologue qualifié.",
        ],
      },
      {
        heading: "Situations d’urgence",
        content: [
          "Polaris n’est pas conçu pour une utilisation en situation d’urgence et nous ne surveillons pas la plateforme pour des problèmes médicaux urgents. En cas d’urgence médicale, appelez votre numéro d’urgence local (par exemple, le 15 ou le 112 en Europe, ou le 911 aux États‑Unis) ou rendez‑vous immédiatement au service d’urgences le plus proche.",
        ],
      },
      {
        heading: "Consultez votre médecin",
        content: [
          "Adressez-vous toujours à votre médecin ou à un autre professionnel de santé qualifié pour toute question concernant un problème médical. Ne négligez jamais un avis médical professionnel et ne tardez jamais à en solliciter un en raison de ce que vous avez lu sur Polaris.",
        ],
      },
    ],
  },
  security: {
    title: "Sécurité",
    description:
      "Comment Polaris protège vos informations de santé sensibles grâce à des pratiques de sécurité et une infrastructure de pointe.",
    sections: [
      {
        heading: "Chiffrement des données",
        content: [
          "Polaris est conçu pour utiliser TLS pour le transport réseau. Le chiffrement AES-GCM au niveau de l’application protège certains caches et secrets sélectionnés ; les dossiers de santé et autres données stockées reposent sur les protections du fournisseur de stockage configuré, à moins qu’un déploiement n’ajoute un chiffrement enveloppe au niveau de l’application.",
          "Les opérateurs de déploiement doivent valider la gestion des clés, le chiffrement du stockage, la politique d’accès, la sauvegarde, la conservation et les paramètres de renouvellement avant de traiter des données sensibles.",
        ],
      },
      {
        heading: "Authentification et contrôle d'accès",
        content: [
          "Polaris utilise une authentification explicite basée sur les en-têtes pour vérifier chaque requête. Nous prenons en charge des méthodes de connexion sécurisées, notamment e-mail/mot de passe et Google OAuth.",
          "Les contrôles d'accès basés sur les rôles garantissent que seuls les utilisateurs autorisés peuvent accéder à des données spécifiques. Vous contrôlez qui peut consulter ou gérer vos informations de santé grâce à des paramètres de permissions détaillés.",
        ],
      },
      {
        heading: "Sécurité de l'infrastructure",
        content: [
          "Notre plateforme fonctionne sur le réseau mondial de périphérie de Cloudflare, offrant une sécurité de niveau entreprise, une protection contre les DDoS et une haute disponibilité. Les données sont traitées dans des environnements sécurisés et isolés.",
          "Nous appliquons des politiques de sécurité réseau strictes, des audits de sécurité réguliers et une surveillance continue pour détecter les menaces potentielles et y répondre.",
        ],
      },
      {
        heading: "Journalisation d'audit",
        content: [
          "Polaris enregistre les événements d’audit pour les actions cliniques et sensibles pour la sécurité prises en charge. La couverture varie selon le flux de travail et doit être validée ; nous ne prétendons pas que chaque lecture est actuellement capturée.",
          "L’historique d’audit disponible facilite les enquêtes et la responsabilisation, sous réserve des contrôles d’accès et de conservation configurés.",
        ],
      },
      {
        heading: "Conformité et normes",
        content: [
          "Polaris comprend des contrôles pouvant prendre en charge des déploiements réglementés, mais le logiciel et l’infrastructure n’établissent pas à eux seuls la conformité HIPAA, GDPR ou PDPA.",
          "Chaque opérateur doit effectuer un examen juridique, contractuel, de sécurité et de configuration propre à sa juridiction avant de traiter des données de santé réglementées.",
          "Les lois applicables relatives à la protection de la vie privée peuvent inclure la HIPAA, le GDPR et la PDPA de Singapour, selon l’opérateur, les utilisateurs, la finalité et le lieu.",
        ],
      },
      {
        heading: "Développement sécurisé",
        content: [
          "Notre équipe de développement suit des pratiques de codage sécurisé, notamment des revues de code régulières, des tests de sécurité automatisés et des analyses de vulnérabilités.",
          "Nous utilisons des comparaisons à temps constant pour les opérations sensibles et mettons en œuvre des protections contre les vulnérabilités web courantes (OWASP Top 10).",
        ],
      },
      {
        heading: "Réponse aux incidents",
        content: [
          "Nous maintenons un plan de réponse aux incidents pour traiter rapidement tout événement de sécurité. Dans le cas improbable d'une violation de données, nous informerons les utilisateurs concernés conformément à la loi applicable.",
          "Si vous découvrez une vulnérabilité de sécurité, veuillez la signaler à security@polaris.dpath.ai.",
        ],
      },
    ],
  },
} satisfies LegalDocumentsContent;
