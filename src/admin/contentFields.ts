// The website texts the owner can change under "Teksten". Each key is
// a translation key from src/i18n/translations.ts; a saved value overrides
// the built-in text. Only texts that show on the page named here belong in
// this list: tests/admin-texts.test.ts checks that. "list" fields are stored one item per "|" internally
// but edited as separate rows; "lines" fields hold exactly two lines.
export type ContentFieldKind = 'text' | 'textarea' | 'list' | 'lines';

export interface ContentField {
  key: string;
  label: string;
  help?: string;
  kind: ContentFieldKind;
}

export interface ContentSection {
  id: string;
  title: string;
  description: string;
  page: string;
  fields: ContentField[];
}

export const contentSections: ContentSection[] = [
  {
    id: 'home',
    title: 'Homepage',
    description: 'De teksten op de homepage, van boven naar beneden.',
    page: '/',
    fields: [
      { key: 'studio.heroKicker', label: 'Kleine regel boven de titel', kind: 'text' },
      { key: 'studio.heroTitle', label: 'Titel', kind: 'text' },
      { key: 'studio.heroText', label: 'Tekst onder de titel', kind: 'textarea' },
      { key: 'studio.introStatement', label: 'Over Denra: grote zin', kind: 'textarea' },
      { key: 'studio.introText', label: 'Over Denra: tekst', kind: 'textarea' },
      { key: 'aboutPage.experienceValue', label: 'Cijfer "ervaring" (leeg laten om te verbergen)', kind: 'text', help: 'Alleen invullen als het klopt. Begin met het getal, bijvoorbeeld "10+ jaar": de homepage en Over ons laten alleen zien wat voor de eerste spatie staat.' },
      { key: 'aboutPage.customersValue', label: 'Cijfer "tevreden klanten" (leeg laten om te verbergen)', kind: 'text', help: 'Alleen invullen als het klopt. Staat ook op de pagina Over ons.' },
      { key: 'studio.projectsTitle', label: 'Projecten: titel', kind: 'text' },
      { key: 'studio.processTitle', label: 'Werkwijze: titel', kind: 'text' },
      { key: 'studio.processText', label: 'Werkwijze: introductie', kind: 'textarea' },
      { key: 'studio.processStages', label: 'Werkwijze: namen van de stappen', kind: 'list', help: 'Zes korte namen, het liefst van een of twee woorden, in de volgorde van de beelden. De uitleg hieronder hoort in dezelfde volgorde.' },
      { key: 'studio.processTexts', label: 'Werkwijze: uitleg per stap', kind: 'list' },
      { key: 'studio.calcTitle', label: 'Prijscalculator: titel', kind: 'text' },
      { key: 'studio.calcText', label: 'Prijscalculator: tekst', kind: 'textarea' },
      { key: 'studio.servicesTitle', label: 'Diensten: titel', kind: 'text' },
      { key: 'marketing.bathroomServiceDesc', label: 'Diensten: badkamerrenovatie', kind: 'text' },
      { key: 'marketing.toiletServiceDesc', label: 'Diensten: toiletrenovatie', kind: 'text' },
      { key: 'marketing.floorServiceDesc', label: 'Diensten: vloeren', kind: 'text' },
      { key: 'marketing.ceilingServiceDesc', label: 'Diensten: verlaagde plafonds en spots', kind: 'text' },
      { key: 'marketing.plasterServiceDesc', label: 'Diensten: stucwerk', kind: 'text' },
      { key: 'marketing.paintingServiceDesc', label: 'Diensten: schilderwerk', kind: 'text' },
      { key: 'studio.areasTitle', label: 'Werkgebied: titel', kind: 'text', help: 'Staat ook op de contactpagina. De plaatsen zelf past u aan bij Bedrijfsgegevens.' },
      { key: 'studio.areasText', label: 'Werkgebied: tekst', kind: 'textarea', help: 'Staat ook op de contactpagina, de dienstenpagina’s en de kostenpagina.' },
      { key: 'studio.contactTitle', label: 'Onderaan: titel', kind: 'text', help: 'Staat ook onderaan de dienstenpagina’s, de kostenpagina en Over ons.' },
      { key: 'studio.contactText', label: 'Onderaan: tekst', kind: 'textarea', help: 'Staat ook onderaan de dienstenpagina’s, de kostenpagina en Over ons.' },
    ],
  },
  {
    id: 'badkamer',
    title: 'Badkamerrenovatie',
    description: 'De pagina over badkamerrenovaties.',
    page: '/badkamerrenovatie',
    fields: [
      { key: 'bathroomPage.title', label: 'Titel', kind: 'text' },
      { key: 'halfRoom.lead', label: 'Korte zin onder de titel', kind: 'text', help: 'Ook gebruikt op de pagina’s WC-renovatie en Binnenrenovatie.' },
      { key: 'bathroomPage.closing', label: 'Zin als de badkamer in beeld af is', kind: 'text' },
      { key: 'bathroomPage.description', label: 'Introductietekst', kind: 'textarea' },
      { key: 'bathroomPage.featuresTitle', label: 'Werkzaamheden: titel (twee regels)', kind: 'lines' },
      { key: 'bathroomPage.featuresDescription', label: 'Werkzaamheden: introductie', kind: 'textarea' },
      { key: 'bathroomPage.features', label: 'Werkzaamheden: lijst', kind: 'list' },
      { key: 'bathroomPage.see', label: 'Foto’s van dichtbij: namen', kind: 'list', help: 'Vijf namen, in de volgorde van de foto’s. De uitleg hieronder hoort in dezelfde volgorde.' },
      { key: 'bathroomPage.seeDescriptions', label: 'Foto’s van dichtbij: uitleg per foto', kind: 'list' },
      { key: 'bathroomPage.guidanceTitle', label: 'Sanitair en tegels: titel', kind: 'text' },
      { key: 'bathroomPage.guidanceFirst', label: 'Sanitair en tegels: eerste alinea', kind: 'textarea' },
      { key: 'bathroomPage.guidanceSecond', label: 'Sanitair en tegels: tweede alinea', kind: 'textarea' },
      { key: 'bathroomPage.guidanceConclusion', label: 'Sanitair en tegels: slotzin', kind: 'textarea' },
      { key: 'bathroomPage.processTitle', label: 'Werkwijze: titel', kind: 'text' },
      { key: 'bathroomPage.processSteps', label: 'Werkwijze: stappen', kind: 'list', help: 'De uitleg hieronder hoort in dezelfde volgorde.' },
      { key: 'bathroomPage.processDescriptions', label: 'Werkwijze: uitleg per stap', kind: 'list' },
      { key: 'bathroomPage.processDuration', label: 'Werkwijze: hoe lang het duurt', kind: 'textarea' },
      { key: 'bathroomPage.remodelTitle', label: 'Verbouwen: titel', kind: 'text' },
      { key: 'bathroomPage.remodelText', label: 'Verbouwen: tekst', kind: 'textarea' },
      { key: 'bathroomPage.showerText', label: 'Verbouwen: tekst over de inloopdouche', kind: 'textarea' },
      { key: 'bathroomPage.costTitle', label: 'Kosten: titel', kind: 'text' },
      { key: 'bathroomPage.costText', label: 'Kosten: tekst', kind: 'textarea', help: 'Laat {price} en {area} staan: daar komen de basisprijs en de oppervlakte uit de calculator.' },
      { key: 'bathroomPage.costLink', label: 'Kosten: tekst op de knop', kind: 'text' },
    ],
  },
  {
    id: 'kosten',
    title: 'Kosten badkamerrenovatie',
    description: 'De pagina die uitlegt wat een badkamerrenovatie kost. De bedragen komen automatisch uit de calculator.',
    page: '/badkamer-renovatie-kosten',
    fields: [
      { key: 'costPage.title', label: 'Titel', kind: 'text' },
      { key: 'costPage.intro', label: 'Introductietekst', kind: 'textarea', help: 'Laat {price} en {area} staan: daar komen de basisprijs en de oppervlakte uit de calculator.' },
      { key: 'costPage.estimatorTitle', label: 'Rekenhulp: titel', kind: 'text' },
      { key: 'costPage.estimatorIntro', label: 'Rekenhulp: uitleg', kind: 'textarea' },
      { key: 'costPage.factorsTitle', label: 'Wat bepaalt de prijs: titel', kind: 'text' },
      { key: 'costPage.factorsIntro', label: 'Wat bepaalt de prijs: introductie', kind: 'textarea' },
      { key: 'costPage.factorTitles', label: 'Wat bepaalt de prijs: onderwerpen', kind: 'list', help: 'De uitleg hieronder hoort in dezelfde volgorde.' },
      { key: 'costPage.factorTexts', label: 'Wat bepaalt de prijs: uitleg per onderwerp', kind: 'list', help: 'Laat {area} staan waar het staat.' },
      { key: 'costPage.includedTitle', label: 'Wel en niet in de prijs: titel', kind: 'text' },
      { key: 'costPage.excludedIntro', label: 'Wel en niet in de prijs: introductie', kind: 'textarea' },
      { key: 'costPage.included', label: 'Wel inbegrepen', kind: 'list' },
      { key: 'costPage.excluded', label: 'Niet inbegrepen', kind: 'list' },
      { key: 'costPage.excludedNote', label: 'Opmerking onder de lijsten', kind: 'text' },
      { key: 'costPage.savingTitle', label: 'Besparen: titel', kind: 'text' },
      { key: 'costPage.savingTips', label: 'Besparen: tips', kind: 'list', help: 'De uitleg hieronder hoort in dezelfde volgorde.' },
      { key: 'costPage.savingTexts', label: 'Besparen: uitleg per tip', kind: 'list' },
      { key: 'costPage.stepsTitle', label: 'Van indicatie naar vaste prijs: titel', kind: 'text' },
      { key: 'costPage.steps', label: 'Van indicatie naar vaste prijs: stappen', kind: 'list' },
      { key: 'costPage.stepTexts', label: 'Van indicatie naar vaste prijs: uitleg per stap', kind: 'list' },
    ],
  },
  {
    id: 'wc',
    title: 'WC-renovatie',
    description: 'De pagina over toiletrenovaties.',
    page: '/wc-renovatie',
    fields: [
      { key: 'wcPage.title', label: 'Titel', kind: 'text' },
      { key: 'wcPage.closing', label: 'Zin als het toilet in beeld af is', kind: 'text' },
      { key: 'wcPage.description', label: 'Introductietekst', kind: 'textarea' },
      { key: 'wcPage.featuresTitle', label: 'Werkzaamheden: titel', kind: 'text' },
      { key: 'wcPage.featuresDescription', label: 'Werkzaamheden: introductie', kind: 'textarea' },
      { key: 'wcPage.features', label: 'Werkzaamheden: lijst', kind: 'list' },
      { key: 'wcPage.see', label: 'Foto’s van dichtbij: namen', kind: 'list', help: 'Vier namen, in de volgorde van de foto’s. De uitleg hieronder hoort in dezelfde volgorde.' },
      { key: 'wcPage.seeDescriptions', label: 'Foto’s van dichtbij: uitleg per foto', kind: 'list' },
      { key: 'wcPage.guidanceTitle', label: 'Sanitair en tegels: titel', kind: 'text' },
      { key: 'wcPage.guidanceFirst', label: 'Sanitair en tegels: eerste alinea', kind: 'textarea' },
      { key: 'wcPage.guidanceSecond', label: 'Sanitair en tegels: tweede alinea', kind: 'textarea' },
      { key: 'wcPage.guidanceConclusion', label: 'Sanitair en tegels: slotzin', kind: 'textarea' },
    ],
  },
  {
    id: 'binnen',
    title: 'Binnenrenovatie',
    description: 'De pagina over stucwerk, schilderwerk, vloeren en plafonds.',
    page: '/binnenrenovatie',
    fields: [
      { key: 'interiorPage.title', label: 'Titel', kind: 'text' },
      { key: 'interiorPage.closing', label: 'Zin als de woonkamer in beeld af is', kind: 'text' },
      { key: 'interiorPage.description', label: 'Introductietekst', kind: 'textarea' },
      { key: 'interiorPage.servicesTitle', label: 'Diensten: titel', kind: 'text' },
      { key: 'interiorPage.services', label: 'Diensten: namen', kind: 'list', help: 'Vier namen, in de volgorde van de foto’s. De beschrijvingen hieronder horen in dezelfde volgorde.' },
      { key: 'interiorPage.serviceDescriptions', label: 'Diensten: beschrijving per dienst', kind: 'list' },
    ],
  },
  {
    id: 'over-ons',
    title: 'Over ons',
    description: 'Het verhaal van Denra.',
    page: '/over-ons',
    fields: [
      { key: 'aboutPage.description', label: 'Introductie', kind: 'textarea', help: 'Alleen te zien op een groter scherm, niet op een telefoon of in een smal of laag venster.' },
      { key: 'aboutPage.intro', label: 'Tweede alinea', kind: 'textarea' },
      { key: 'aboutPage.customersValue', label: 'Cijfer "tevreden klanten" (leeg laten om te verbergen)', kind: 'text', help: 'Alleen invullen als het klopt. Staat ook op de homepage.' },
      { key: 'aboutPage.experienceValue', label: 'Cijfer "ervaring" (leeg laten om te verbergen)', kind: 'text', help: 'Alleen invullen als het klopt. Begin met het getal, bijvoorbeeld "10+ jaar": de homepage en Over ons laten alleen zien wat voor de eerste spatie staat.' },
      { key: 'aboutPage.quote', label: 'Citaat', kind: 'textarea' },
      { key: 'aboutPage.whyTitle', label: 'Waarom Denra: titel', kind: 'text' },
      { key: 'aboutPage.whyDescription', label: 'Waarom Denra: tekst', kind: 'textarea' },
      { key: 'aboutPage.values', label: 'Waarom Denra: drie punten', kind: 'list' },
      { key: 'aboutPage.valueDescriptions', label: 'Waarom Denra: uitleg per punt', kind: 'list' },
      { key: 'aboutPage.promiseTitle', label: 'Belofte: titel', kind: 'text' },
      { key: 'aboutPage.promises', label: 'Belofte: punten', kind: 'list' },
    ],
  },
  {
    id: 'contact',
    title: 'Contact',
    description: 'De teksten op de contactpagina.',
    page: '/contact',
    fields: [
      { key: 'home.getAcquainted', label: 'Titel', kind: 'text' },
      { key: 'home.contactDescription', label: 'Introductie', kind: 'textarea' },
      { key: 'home.contactWithin24', label: 'Tekst bij de verzendknop', kind: 'text' },
    ],
  },
  {
    id: 'calculator',
    title: 'Calculator',
    description: 'De teksten bij de prijscalculator. De prijzen zelf past u aan bij Calculator en prijzen.',
    page: '/configurator',
    fields: [
      { key: 'configuratorPage.title', label: 'Titel', kind: 'text' },
      { key: 'marketing.estimateLabel', label: 'Kleine regel bij de titel', kind: 'text', help: 'Alleen te zien op een breed scherm, niet op een telefoon of in een klein venster.' },
      { key: 'configurator.includingVat', label: 'Btw-vermelding naast de prijs', kind: 'text', help: 'Bijvoorbeeld "incl. btw". Pas dit alleen aan als de prijzen anders berekend worden. Staat ook op de kostenpagina en bij de berekening in het contactformulier. In de e-mails van een aanvraag staat altijd "incl. btw".' },
      { key: 'configurator.disclaimer', label: 'Laatste stap: wat wel en niet is inbegrepen', kind: 'textarea', help: 'Wordt getoond bij de prijsindicatie. Houd dit gelijk aan uw werkelijke voorwaarden.' },
      { key: 'configurator.materialsIncluded', label: 'Laatste stap: materialen', kind: 'text' },
      { key: 'studio.cfgTitle', label: 'Uitleg onder de calculator: titel', kind: 'text' },
      { key: 'configuratorPage.description', label: 'Uitleg onder de calculator: tekst', kind: 'textarea' },
    ],
  },
  {
    id: 'localBadkamerAlmere',
    title: 'Badkamer renovatie Almere',
    description: 'De pagina voor klanten uit deze plaats. Schrijf hier wat echt voor deze plaats geldt.',
    page: '/badkamer-renovatie-almere',
    fields: [
      { key: 'localBadkamerAlmere.title', label: 'Titel', kind: 'text' },
      { key: 'localBadkamerAlmere.intro', label: 'Introductietekst', kind: 'textarea' },
      { key: 'localBadkamerAlmere.bullets', label: 'Punten', kind: 'list' },
      { key: 'localBadkamerAlmere.faqQuestions', label: 'Veelgestelde vragen: vragen', kind: 'list', help: 'De antwoorden hieronder horen in dezelfde volgorde.' },
      { key: 'localBadkamerAlmere.faqAnswers', label: 'Veelgestelde vragen: antwoorden', kind: 'list' },
    ],
  },
  {
    id: 'localBadkamerAmsterdam',
    title: 'Badkamer renovatie Amsterdam',
    description: 'De pagina voor klanten uit deze plaats. Schrijf hier wat echt voor deze plaats geldt.',
    page: '/badkamer-renovatie-amsterdam',
    fields: [
      { key: 'localBadkamerAmsterdam.title', label: 'Titel', kind: 'text' },
      { key: 'localBadkamerAmsterdam.intro', label: 'Introductietekst', kind: 'textarea' },
      { key: 'localBadkamerAmsterdam.bullets', label: 'Punten', kind: 'list' },
      { key: 'localBadkamerAmsterdam.faqQuestions', label: 'Veelgestelde vragen: vragen', kind: 'list', help: 'De antwoorden hieronder horen in dezelfde volgorde.' },
      { key: 'localBadkamerAmsterdam.faqAnswers', label: 'Veelgestelde vragen: antwoorden', kind: 'list' },
    ],
  },
  {
    id: 'localWcAlmere',
    title: 'WC-renovatie Almere',
    description: 'De pagina voor klanten uit deze plaats. Schrijf hier wat echt voor deze plaats geldt.',
    page: '/wc-renovatie-almere',
    fields: [
      { key: 'localWcAlmere.title', label: 'Titel', kind: 'text' },
      { key: 'localWcAlmere.intro', label: 'Introductietekst', kind: 'textarea' },
      { key: 'localWcAlmere.bullets', label: 'Punten', kind: 'list' },
      { key: 'localWcAlmere.faqQuestions', label: 'Veelgestelde vragen: vragen', kind: 'list', help: 'De antwoorden hieronder horen in dezelfde volgorde.' },
      { key: 'localWcAlmere.faqAnswers', label: 'Veelgestelde vragen: antwoorden', kind: 'list' },
    ],
  },
  {
    id: 'localWcAmsterdam',
    title: 'WC-renovatie Amsterdam',
    description: 'De pagina voor klanten uit deze plaats. Schrijf hier wat echt voor deze plaats geldt.',
    page: '/wc-renovatie-amsterdam',
    fields: [
      { key: 'localWcAmsterdam.title', label: 'Titel', kind: 'text' },
      { key: 'localWcAmsterdam.intro', label: 'Introductietekst', kind: 'textarea' },
      { key: 'localWcAmsterdam.bullets', label: 'Punten', kind: 'list' },
      { key: 'localWcAmsterdam.faqQuestions', label: 'Veelgestelde vragen: vragen', kind: 'list', help: 'De antwoorden hieronder horen in dezelfde volgorde.' },
      { key: 'localWcAmsterdam.faqAnswers', label: 'Veelgestelde vragen: antwoorden', kind: 'list' },
    ],
  },
];

/** Every text once. Some stand on two tabs, and one save may not hold the same key twice. */
export const contentFields = [...new Map(contentSections.flatMap((section) => section.fields).map((field) => [field.key, field])).values()];
