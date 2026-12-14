// ============================================================
// Per-Turn Automatic Language Identification & Localization
// Prevents sticky language lock-in and mirrors the user's active language
// ============================================================

export interface DetectedLanguage {
  /** Normalized short code: 'en' | 'hi' | 'hinglish' | 'pa' | 'bn' | 'mr' | 'gu' | 'ta' | 'te' | 'kn' | 'ml' | 'ur' | 'or' | 'es' | 'fr' | 'de' | 'ar' | 'other' */
  code: string;
  /** Human-readable name for LLM prompt instructions */
  name: string;
  /** Script description */
  script: string;
  /** BCP-47 speech recognition code for Web Speech API */
  speechLang: string;
  /** True when the message is language-neutral (e.g. phone number, date, bare proper name) */
  isNeutral: boolean;
  /** True when user explicitly asked to switch languages */
  isExplicitSwitch: boolean;
}

const LANGUAGE_PROFILES: Record<string, { name: string; script: string; speechLang: string }> = {
  en: { name: "English", script: "Latin", speechLang: "en-IN" },
  hi: { name: "Hindi", script: "Devanagari", speechLang: "hi-IN" },
  hinglish: { name: "Hinglish (Hindi in Roman script)", script: "Latin", speechLang: "hi-IN" },
  pa: { name: "Punjabi", script: "Gurmukhi", speechLang: "pa-IN" },
  bn: { name: "Bengali", script: "Bengali", speechLang: "bn-IN" },
  mr: { name: "Marathi", script: "Devanagari", speechLang: "mr-IN" },
  gu: { name: "Gujarati", script: "Gujarati", speechLang: "gu-IN" },
  ta: { name: "Tamil", script: "Tamil", speechLang: "ta-IN" },
  te: { name: "Telugu", script: "Telugu", speechLang: "te-IN" },
  kn: { name: "Kannada", script: "Kannada", speechLang: "kn-IN" },
  ml: { name: "Malayalam", script: "Malayalam", speechLang: "ml-IN" },
  or: { name: "Odia", script: "Odia", speechLang: "or-IN" },
  ur: { name: "Urdu", script: "Perso-Arabic", speechLang: "ur-IN" },
  ar: { name: "Arabic", script: "Arabic", speechLang: "ar-SA" },
  es: { name: "Spanish", script: "Latin", speechLang: "es-ES" },
  fr: { name: "French", script: "Latin", speechLang: "fr-FR" },
  de: { name: "German", script: "Latin", speechLang: "de-DE" },
  pt: { name: "Portuguese", script: "Latin", speechLang: "pt-PT" },
  other: { name: "User's detected language", script: "Auto", speechLang: "en-IN" },
};

export function getLanguageProfile(code?: string, customName?: string): DetectedLanguage {
  const c = code || "en";
  const prof = LANGUAGE_PROFILES[c] || LANGUAGE_PROFILES.other;
  return {
    code: c,
    name: customName || prof.name,
    script: prof.script,
    speechLang: prof.speechLang,
    isNeutral: false,
    isExplicitSwitch: false,
  };
}

// Explicit language switch requests
const EXPLICIT_SWITCH_PATTERNS: Array<{ pattern: RegExp; code: string; name?: string }> = [
  {
    pattern: /\b(?:in\s+english|english\s+please|speak\s+(?:in\s+)?english|reply\s+(?:in\s+)?english|talk\s+(?:in\s+)?english|switch\s+to\s+english|english\s+me(?:in)?|angrezi\s+me(?:in)?)\b|अंग्रेजी\s*में/i,
    code: "en",
  },
  {
    pattern: /\b(?:in\s+hinglish|hinglish\s+please|hinglish\s+me(?:in)?|reply\s+(?:in\s+)?hinglish|speak\s+(?:in\s+)?hinglish|switch\s+to\s+hinglish)\b/i,
    code: "hinglish",
  },
  {
    pattern: /\b(?:in\s+hindi|hindi\s+please|speak\s+(?:in\s+)?hindi|reply\s+(?:in\s+)?hindi|talk\s+(?:in\s+)?hindi|switch\s+to\s+hindi|hindi\s+me(?:in)?)\b|हिंदी\s*में|हिन्दी\s*में/i,
    code: "hi",
  },
  {
    pattern: /\b(?:in\s+punjabi|punjabi\s+please|speak\s+(?:in\s+)?punjabi|reply\s+(?:in\s+)?punjabi|punjabi\s+me(?:in)?|punjabi\s+vich)\b|ਪੰਜਾਬੀ/i,
    code: "pa",
  },
  {
    pattern: /\b(?:in\s+marathi|marathi\s+please|speak\s+(?:in\s+)?marathi|reply\s+(?:in\s+)?marathi|marathi\s+madhe)\b|मराठी/i,
    code: "mr",
  },
  {
    pattern: /\b(?:in\s+bengali|in\s+bangla|bengali\s+please|speak\s+(?:in\s+)?bengali|reply\s+(?:in\s+)?bengali|bangla\s+te)\b|বাংলা/i,
    code: "bn",
  },
  {
    pattern: /\b(?:in\s+gujarati|gujarati\s+please|speak\s+(?:in\s+)?gujarati|reply\s+(?:in\s+)?gujarati)\b|ગુજરાતી/i,
    code: "gu",
  },
  {
    pattern: /\b(?:in\s+tamil|tamil\s+please|speak\s+(?:in\s+)?tamil|reply\s+(?:in\s+)?tamil)\b|தமிழ்/i,
    code: "ta",
  },
  {
    pattern: /\b(?:in\s+telugu|telugu\s+please|speak\s+(?:in\s+)?telugu|reply\s+(?:in\s+)?telugu)\b|తెలుగు/i,
    code: "te",
  },
  {
    pattern: /\b(?:in\s+urdu|urdu\s+please|speak\s+(?:in\s+)?urdu|reply\s+(?:in\s+)?urdu|urdu\s+me(?:in)?)\b|اردو/i,
    code: "ur",
  },
  {
    pattern: /\b(?:in\s+kannada|kannada\s+please|reply\s+(?:in\s+)?kannada)\b|ಕನ್ನಡ/i,
    code: "kn",
  },
  {
    pattern: /\b(?:in\s+malayalam|malayalam\s+please|reply\s+(?:in\s+)?malayalam)\b|മലയാളം/i,
    code: "ml",
  },
  {
    pattern: /\b(?:in\s+spanish|spanish\s+please|en\s+español|reply\s+(?:in\s+)?spanish)\b/i,
    code: "es",
  },
  {
    pattern: /\b(?:in\s+french|french\s+please|en\s+français|reply\s+(?:in\s+)?french)\b/i,
    code: "fr",
  },
  {
    pattern: /\b(?:in\s+german|german\s+please|auf\s+deutsch|reply\s+(?:in\s+)?german)\b/i,
    code: "de",
  },
  {
    pattern: /\b(?:in\s+arabic|arabic\s+please|reply\s+(?:in\s+)?arabic)\b/i,
    code: "ar",
  },
];

// Genuine Hinglish (Romanized Hindi) tokens — strictly NO English words like 'admission', 'form', 'fees', 'me', 'namaste'
const STRONG_HINGLISH_REGEX =
  /\b(?:mujhe|mujhko|mera|meri|mere|humko|hamein|hamara|hamari|hamare|aapka|aapke|aapki|tumhara|bacche|bachhe|bache|bachon|bachcho|dakhila|dakila|chahiye|chaahiye|lena|lene|hona|hai|hain|hun|hoon|kya|kaise|kaisa|kaisi|kitna|kitni|kitne|hoga|hogi|honge|batao|bataiye|bataye|bata|kahan|namaskar|shiksha|pravesh|kaagaz|kagaz|dastavez|bharna|bharein|kaksha|pata|kab|mein|karna|karwana|karwa|karenge|karo|kariye|bhejo|bhejiye|dhanyawad|shukriya|haan|nahi|nahin|teesri|doosri|dusri|pehli|pahli|chauthi|panchvi|chhati|saatvi|aathvi|nauvi|dasvi|umra|umr|patrata|doori|samay|pita|mata|rehta|rehte|jaana|jana|aana|dena|milega|milegi|lagta|lagti|lagenge|jankari|jaankari|zaroori|jaruri|karke|wala|wali|wale|bhai|behen|behan|beta|beti|naam|kuch|aur|bhi|chhota|bada|abhi|yahan|wahan|pehle|baad|sakta|sakti|sakte|kripya|krpya|btao|btaiye|chahie|chahye|konsa|kaunsa|kaunsi)\b/i;

// Weak/short Hinglish particles only counted alongside context (never alone)
const HINGLISH_PARTICLE_REGEX = /\b(?:ko|ka|ki|ke|se|ho|pe|tak|par|toh|hi)\b/gi;

// Contextual Hinglish phrase patterns (e.g. "class 3 me", "nursery me")
const HINGLISH_PHRASE_REGEX =
  /\b(?:class\s*(?:\d{1,2}(?:st|nd|rd|th)?)?|kaksha\s*\d{0,2}|nursery|lkg|ukg|\d{1,2}(?:st|nd|rd|th))\s+me\b|\b(?:admission|dakhila|form|fee|fees)\s+(?:ke\s+liye|lena|karna|karwana|kab|kitni|kitna|kya|batao|bataiye)\b/i;

// Non-English Latin language signatures
const OTHER_LATIN_PATTERNS: Array<{ code: string; regex: RegExp }> = [
  { code: "pa", regex: /\b(?:menu|mainu|sadda|tuhada|tuhade|dakhla|chahida|kiven|kinni|kinna|puchhna|kitthe|tusin|tusi|sat\s+sri\s+akal|waheguru)\b/i },
  { code: "bn", regex: /\b(?:amar|amader|chele|meye|bhorti|borti|kobe|kothay|koto|lagbe|korbo|korte|nomoshkar|apnar|apni)\b/i },
  { code: "mr", regex: /\b(?:mala|amhala|tumchya|mazhya|mulala|mulila|kasa|kashi|kiti|kuthe|pahije|aahe|aahet|shalet)\b/i },
  { code: "gu", regex: /\b(?:mane|mara|tamara|chhokro|chhokri|ketli|kyaare|kyan|joiye|chhe|kem\s+chho)\b/i },
  { code: "fr", regex: /\b(?:bonjour|bonsoir|salut|merci|voudrais|pour|inscription|école|ecole|combien|quels|quelles|mon\s+enfant|s'il\s+vous\s+plaît)\b/i },
  { code: "es", regex: /\b(?:hola|buenos\s+días|gracias|quiero|inscripción|inscripcion|cuánto|cuanto|qué|requisitos|escuela|colegio|mi\s+hijo|mi\s+hija|por\s+favor)\b/i },
  { code: "de", regex: /\b(?:hallo|guten\s+tag|danke|möchte|moechte|anmeldung|schule|welche|dokumente|wieviel|bitte|mein\s+kind)\b/i },
  { code: "pt", regex: /\b(?:olá|ola|obrigado|obrigada|quero|matrícula|matricula|escola|quais|meu\s+filho|por\s+favor)\b/i },
];

// Recognizable English words so arbitrary English queries are cleanly classified as 'en'
const ENGLISH_SIGNAL_REGEX =
  /\b(?:the|is|are|am|was|were|what|how|when|where|who|why|which|can|could|would|should|will|do|does|did|for|with|from|about|my|our|your|their|his|her|child|kid|son|daughter|student|parent|father|mother|class|grade|admission|admissions|document|documents|doc|docs|fee|fees|structure|eligibility|eligible|age|criteria|point|points|score|timing|timings|hours|address|location|campus|contact|phone|mobile|number|register|registration|apply|applying|status|track|reference|hello|hi|hey|good|morning|afternoon|evening|please|thank|thanks|help|tell|need|want|give|show|check|calculate|details|info|information|school|form|pdf|birth|transfer|certificate|aadhar|aadhaar|marksheet|sibling|distance|alumni|yes|no|sure|start|next|submit|confirm|cancel|english)\b/i;

/**
 * Checks if a message is language-neutral (digits, phone number, date, ref code, short ack)
 */
export function isLanguageNeutralMessage(text: string): boolean {
  const cleaned = text.trim();
  if (!cleaned) return true;
  if (/^[\d\s+\-/.:,()@#]+$/.test(cleaned)) return true; // phone, date, digits
  if (/^SMS-ADM-\d{4}-\d{3,6}$/i.test(cleaned)) return true; // reference id
  if (/^(?:ok|okay|hmm+|👍|🙏|✅|👋|\.+)$/i.test(cleaned)) return true;
  return false;
}

/**
 * Detects the language of a single user message.
 */
export function detectMessageLanguage(text: string): DetectedLanguage {
  const trimmed = (text || "").trim();

  // 1. Check explicit language switch directives first
  for (const rule of EXPLICIT_SWITCH_PATTERNS) {
    if (rule.pattern.test(trimmed)) {
      const prof = getLanguageProfile(rule.code, rule.name);
      return { ...prof, isExplicitSwitch: true };
    }
  }

  // Handle explicit "speak/reply in <LanguageName>" for additional world & regional languages
  const KNOWN_EXTRA_LANGUAGES =
    "odia|oriya|assamese|nepali|bhojpuri|haryanvi|rajasthani|maithili|sanskrit|kashmiri|sindhi|konkani|manipuri|dogri|italian|portuguese|russian|japanese|korean|chinese|mandarin|dutch|turkish|polish|swahili|thai|indonesian|malay|persian|farsi";
  const extraLangMatch =
    trimmed.match(
      new RegExp(
        `\\b(?:(?:speak|talk|reply|answer|respond|chat|write|switch)\\s+(?:to\\s+)?(?:in\\s+)?(${KNOWN_EXTRA_LANGUAGES})|(${KNOWN_EXTRA_LANGUAGES})\\s+(?:please|mein|me)|([A-Za-z]{3,20})\\s+language)\\b`,
        "i"
      )
    );
  if (extraLangMatch) {
    const langWord = extraLangMatch[1] || extraLangMatch[2] || extraLangMatch[3];
    if (langWord) {
      const normalized = langWord.charAt(0).toUpperCase() + langWord.slice(1).toLowerCase();
      return {
        code: "other",
        name: normalized,
        script: "Auto",
        speechLang: "en-IN",
        isNeutral: false,
        isExplicitSwitch: true,
      };
    }
  }

  // 2. Neutral input (bare numbers, dates, etc.)
  if (isLanguageNeutralMessage(trimmed)) {
    return { ...getLanguageProfile("en"), isNeutral: true };
  }

  // 3. Script-based detection (100% deterministic)
  if (/[\u0900-\u097F]/.test(trimmed)) {
    const isMarathi =
      /\u0933/.test(trimmed) ||
      /(?:आहे|आहेत|नाही|मला|तुमच्या|शाळेत|माझ्या|मुलाचे|मुलीचे|पाहिजे|काय|कसे|कुठे|किती|कृपया)/.test(trimmed);
    return getLanguageProfile(isMarathi ? "mr" : "hi");
  }
  if (/[\u0A00-\u0A7F]/.test(trimmed)) return getLanguageProfile("pa");
  if (/[\u0980-\u09FF]/.test(trimmed)) return getLanguageProfile("bn");
  if (/[\u0A80-\u0AFF]/.test(trimmed)) return getLanguageProfile("gu");
  if (/[\u0B80-\u0BFF]/.test(trimmed)) return getLanguageProfile("ta");
  if (/[\u0C00-\u0C7F]/.test(trimmed)) return getLanguageProfile("te");
  if (/[\u0C80-\u0CFF]/.test(trimmed)) return getLanguageProfile("kn");
  if (/[\u0D00-\u0D7F]/.test(trimmed)) return getLanguageProfile("ml");
  if (/[\u0B00-\u0B7F]/.test(trimmed)) return getLanguageProfile("or");
  if (/[\u0600-\u06FF]/.test(trimmed)) {
    const isUrdu = /(?:میں|ہے|ہیں|کیا|کلاس|داخلہ|فیس|بچے|اسکول|معلومات|شکریہ)/.test(trimmed);
    return getLanguageProfile(isUrdu ? "ur" : "ar");
  }
  if (/[\u0400-\u04FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/.test(trimmed)) {
    return getLanguageProfile("other", "Non-Latin language from user's message");
  }

  // 4. Hinglish (Romanized Hindi) detection
  if (STRONG_HINGLISH_REGEX.test(trimmed) || HINGLISH_PHRASE_REGEX.test(trimmed)) {
    return getLanguageProfile("hinglish");
  }
  const particleMatches = trimmed.match(HINGLISH_PARTICLE_REGEX) || [];
  if (particleMatches.length >= 2 && !ENGLISH_SIGNAL_REGEX.test(trimmed)) {
    return getLanguageProfile("hinglish");
  }

  // 5. Other Romanized / European languages
  for (const item of OTHER_LATIN_PATTERNS) {
    if (item.regex.test(trimmed)) {
      return getLanguageProfile(item.code);
    }
  }

  // 6. English check
  if (ENGLISH_SIGNAL_REGEX.test(trimmed)) {
    return getLanguageProfile("en");
  }

  // 7. Short proper-name or single-word fallback -> treat as neutral so active language continues
  const words = trimmed.split(/\s+/).filter(Boolean);
  if (words.length <= 2) {
    return { ...getLanguageProfile("en"), isNeutral: true };
  }

  // 8. Multi-word text with NO English words and NO recognized Hinglish -> likely another language!
  return getLanguageProfile("other", "Same language as the user's latest message");
}

/**
 * Resolves the active language for the current turn:
 * - Current message's detected language ALWAYS takes precedence when non-neutral.
 * - ONLY if the current message is language-neutral (e.g. a phone number, date, or bare name),
 *   inherit from the most recent non-neutral USER message in history (never assistant messages!),
 *   or fall back to sessionContext.language.
 */
export function resolveTurnLanguage(
  currentMessage: string,
  history: Array<{ role?: string; content?: string }> = [],
  prevCtxLanguage?: string,
  prevCtxLanguageName?: string
): DetectedLanguage {
  const current = detectMessageLanguage(currentMessage);

  if (!current.isNeutral) {
    return current;
  }

  // Check previous USER messages in reverse order (ignore assistant messages!)
  for (let i = history.length - 1; i >= 0; i--) {
    const item = history[i];
    if (item?.role === "user" && item?.content) {
      const prev = detectMessageLanguage(item.content);
      if (!prev.isNeutral) {
        return prev;
      }
    }
  }

  if (prevCtxLanguage) {
    return getLanguageProfile(prevCtxLanguage, prevCtxLanguageName);
  }

  return getLanguageProfile("en");
}

/**
 * Localized suggested quick-action chips matching current language and journey stage.
 */
export function getLocalizedSuggestedActions(langCode: string, stage: string, grade?: string): string[] {
  if (langCode === "hi") {
    switch (stage) {
      case "ELIGIBILITY_EVALUATED":
        return [grade ? `${grade} के दस्तावेज` : "आवश्यक दस्तावेज", "एडमिशन फॉर्म भरें", "100-पॉइंट क्राइटेरिया"];
      case "DOCUMENTS_REVIEWED":
        return ["एडमिशन रजिस्ट्रेशन शुरू करें", "स्कूल का समय व पता", "हेल्पलाइन पर कॉल करें"];
      case "COLLECTING_DETAILS":
        return ["आवश्यक दस्तावेज", "स्कूल का समय व पता"];
      case "REGISTERED":
        return ["एडमिशन फॉर्म डाउनलोड करें (PDF)", "आवेदन स्थिति जांचें", "स्कूल का समय व पता"];
      default:
        return ["उम्र पात्रता जांचें", "आवश्यक दस्तावेज", "स्कूल का समय व पता"];
    }
  }

  if (langCode === "hinglish") {
    switch (stage) {
      case "ELIGIBILITY_EVALUATED":
        return [grade ? `${grade} ke documents` : "Required documents", "Admission register karein", "100-Point criteria"];
      case "DOCUMENTS_REVIEWED":
        return ["Admission form bharein", "School timing & address", "Admission desk call"];
      case "COLLECTING_DETAILS":
        return ["Documents checklist", "School timing & address"];
      case "REGISTERED":
        return ["Admission Form (PDF)", "Application status check", "School location"];
      default:
        return ["Age eligibility check karein", "Kya documents chahiye?", "School timing aur pata"];
    }
  }

  const localizedPresets: Record<string, string[]> = {
    pa: ["ਉਮਰ ਯੋਗਤਾ ਜਾਂਚੋ", "ਲੋੜੀਂਦੇ ਦਸਤਾਵੇਜ਼", "ਦਾਖਲਾ ਰਜਿਸਟ੍ਰੇਸ਼ਨ"],
    mr: ["वय पात्रता तपासा", "आवश्यक कागदपत्रे", "प्रवेश नोंदणी करा"],
    bn: ["বয়সের যোগ্যতা যাচাই", "প্রয়োজনীয় কাগজপত্র", "ভর্তি নিবন্ধন"],
    gu: ["ઉંમર પાત્રતા તપાસો", "જરૂરી દસ્તાવેજો", "પ્રવેશ નોંધણી"],
    ta: ["வயது தகுதி சரிபார்", "தேவையான ஆவணங்கள்", "சேர்க்கை பதிவு"],
    te: ["వయస్సు అర్హత తనిఖీ", "అవసరమైన పత్రాలు", "ప్రవేశ నమోదు"],
    ur: ["عمر کی اہلیت چیک کریں", "ضروری دستاویزات", "داخلہ رجسٹریشن"],
    es: ["Verificar edad", "Documentos requeridos", "Registrar consulta"],
    fr: ["Vérifier l'âge", "Documents requis", "Inscrire une demande"],
    de: ["Alter prüfen", "Erforderliche Unterlagen", "Anfrage registrieren"],
  };

  if (localizedPresets[langCode]) {
    return localizedPresets[langCode];
  }

  switch (stage) {
    case "ELIGIBILITY_EVALUATED":
      return [
        grade ? `Required Docs for ${grade}` : "Required Documents",
        "Register Admission Inquiry",
        "Calculate 100-Point Score",
      ];
    case "DOCUMENTS_REVIEWED":
      return ["Start Admission Registration", "School Timings & Address", "Call School Desk"];
    case "COLLECTING_DETAILS":
      return ["Required Documents", "2027-28 Age Criteria", "School Timings & Address"];
    case "REGISTERED":
      return ["Download Admission Form (PDF)", "Track Application Status", "Office Location & Timings"];
    default:
      return ["Check Age Eligibility", "What documents are required?", "School Timings & Location"];
  }
}
