(() => {
  if (!["text/html", "application/xhtml+xml"].includes(document.contentType)) return;
  // --- CONSTANTS & CONFIGURATION ---
  const BTN_ID = "quickvint-gen-btn";
  const PHONE_BTN_ID = "quickvint-phone-btn";
  const BATCH_BTN_ID = "quickvint-batch-btn";
  const REPORT_BTN_ID = "quickvint-report-btn";
  const REPORT_MODAL_ID = "quickvint-report-modal";
  const DESCRIPTION_FOOTER_MODAL_ID = "quickvint-description-footer-modal";
  const EMOJI_TOGGLE_ID = "quickvint-emoji-toggle";
  const HASHTAGS_TOGGLE_ID = "quickvint-hashtags-toggle";
  const DESCRIPTION_FOOTER_BTN_ID = "quickvint-description-footer-btn";
  const DESCRIPTION_FOOTER_EDIT_BTN_ID = "quickvint-description-footer-edit-btn";
  const DESCRIPTION_FOOTER_STORAGE_KEY = "descriptionFooterText";
  const DESCRIPTION_FOOTER_MAX_LENGTH = 240;
  const DESCRIPTION_FOOTER_INCLUDE_DEFAULT = true;
  const DESCRIPTION_LENGTH_TOGGLE_ID = "quickvint-description-length-toggle";
  const DESCRIPTION_LENGTH_STORAGE_KEY = "descriptionLength";
  const LISTING_TOOLS_COLLAPSED_KEY = "quickvintListingToolsCollapsed";
  const RELEASE_UPDATE_WIDGET_ID = "quickvint-release-update-widget";
  const RELEASE_UPDATE_SEEN_KEY = "quickvintReleaseUpdateSeen:2026-08-06";
  const OUTPUT_SHAPE_TOGGLE_ID = "quickvint-output-shape-toggle";
  const OUTPUT_SHAPE_STORAGE_KEY = "useBulletPoints";
  const HASHTAGS_STORAGE_KEY = "useHashtags";
  const SIGN_IN_BTN_ID = "quickvint-signin-btn";
  const WARDROBE_REWRITE_WIDGET_ID = "quickvint-wardrobe-rewrite-widget";
  const WARDROBE_REWRITE_COLLAPSED_KEY =
    "quickvintWardrobeRewriteCollapsed";
  const WARDROBE_REWRITE_RESULT_ID = "quickvint-wardrobe-rewrite-result";
  const WARDROBE_REWRITE_STATUS_ID = "quickvint-wardrobe-rewrite-status";
  const WARDROBE_REWRITE_REVIEW_PREFIX = "quickvint-wardrobe-review-";
  const WARDROBE_REWRITE_RESULT_TTL_MS = 5 * 60 * 1000;
  const WARDROBE_REWRITE_APPLY_ATTEMPTS = 3;
  const WARDROBE_REWRITE_FIELD_SETTLE_MS = 300;
  const TAB_JOB_HEARTBEAT_MS = 20 * 1000;
  let wardrobeRewriteScheduled = false;
  let wardrobeRewriteCapacity = null;
  let wardrobeRewriteCapacityLoading = false;
  let wardrobeRewriteCapacityPrefetch = null;
  let wardrobeRewriteCapacityRequestId = 0;
  let wardrobeRewriteApplyMode = null;
  let wardrobeRewriteWidget = null;
  let wardrobeRewriteSelectedItems = new Map();
  let wardrobeSelectionGrid = null;
  let wardrobeSelectionController = null;
  let wardrobeSelectionObserver = null;
  let wardrobeSelectionPagehide = null;
  let wardrobeSelectionOwnershipTimer = null;
  let wardrobeSelectionPathname = null;
  let wardrobeSelectionShell = null;
  let wardrobeSelectionCapacity = 0;
  let wardrobeSelectionJobStatus = "idle";
  let wardrobeRewriteOutputCleanup = null;
  let activeTabJobHeartbeat = null;
  let releaseUpdateCheckStarted = false;
  const DESCRIPTION_APPLY_PROMPT_ID = "quickvint-description-apply-prompt";
  const LIMIT_FOLLOWUP_MODAL_ID = "quickvint-limit-followup-modal";
  const BATCH_RECOVERY_NUDGE_ID = "quickvint-batch-recovery-nudge";
  const TITLE_LANGUAGE_SELECT_ID = "quickvint-title-language-select";
  const DESCRIPTION_LANGUAGE_SELECT_ID = "quickvint-description-language-select";
  const MODAL_ID = "quickvint-phone-modal";
  const BATCH_MODAL_ID = "quickvint-batch-modal";
  const API_BASE = "https://autolister.app";
  const PHONE_API_BASE = "https://autolister.app";
  const PHONE_UPLOAD_PAGE = `${PHONE_API_BASE}/phone-upload`;
  const PHONE_UPLOAD_API = `${PHONE_API_BASE}/api/phone-upload`;
  const DOM_CANARY_CONFIG = globalThis.QUICKVINT_DOM_CANARY || {};
  const DOM_CANARY_CHECK = "vinted_listing_field_injection";
  const MAX_GENERATE_REQUEST_BODY_BYTES = 3_800_000;
  const MANUAL_STORAGE_UPLOAD_WAIT_MS = 12000;
  const MAX_PHONE_UPLOAD_PREVIEWS = 7;
  const BATCH_POLL_INTERVAL_MS = 3000;
  const BATCH_UPLOAD_STALE_MS = 15000;
  const BATCH_SIGNED_URL_TTL_MS = 60 * 60 * 1000;
  const BATCH_SIGNED_URL_REFRESH_SAFETY_MS = 15 * 60 * 1000;
  const BATCH_ESTIMATED_ITEM_DURATION_MS = 2 * 60 * 1000;
  const BATCH_UPLOAD_WAIT_TIMEOUT_MS = 60000;

  const INLINE_LANGUAGE_HINT_DONE_KEY = "quickvintInlineLanguageHintDone";
  const LANGUAGE_PREFERENCE_TOUCHED_KEY = "quickvintLanguagePreferenceTouched";
  const OFFER_DISMISSED_KEY_PREFIX = "quickvintOfferDismissed";
  const OFFER_LAST_SHOWN_KEY_PREFIX = "quickvintOfferLastShown";
  const LIMIT_PAYWALL_SEEN_KEY_PREFIX = "quickvintLimitPaywallSeen";
  const OFFER_SHOW_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;
  const FREE_LIMIT_OFFER_COPY_KEY = "free_limit";
  const STARTER_DAILY_LIMIT_OFFER_COPY_KEY = "starter_daily_limit";
  const STARTER_DAILY_PRO_CAMPAIGN_KEY = "starter_daily_pro_offer_v1";
  const FREE_LIFETIME_LIMIT = 1;
  const LIMIT_FOLLOWUP_COUPON_CODE = "LISTFASTER20";
  const LIMIT_FOLLOWUP_CLOSE_DELAY_MS = 10 * 1000;
  const STARTER_DAILY_LIMIT_CLOSE_DELAY_MS = 650;
  const LIMIT_FOLLOWUP_RETURN_DELAY_MS = 250;
  const STARTER_DAILY_LIMIT_RETURN_DELAY_MS = 250;
  const PAYWALL_ALLOWED_CODES = new Set([
    "paid_batch_required",
    "free_lifetime_limit",
    "daily_limit",
    "monthly_limit",
    "account_paused",
  ]);
  const USER_USAGE_SNAPSHOT_STORAGE_KEY = "quickvintUserUsageSnapshot";
  const OPEN_SETTINGS_ON_NEXT_POPUP_KEY = "quickvintOpenSettingsOnNextPopup";
  const SELECTORS = {
    title: 'input[data-testid="title--input"]',
    description: 'textarea[data-testid="description--input"]',
    mediaGrid: '[data-testid="media-upload-grid"], [data-testid="media-select-grid"]',
    mediaPhotoBox: '.photo-box, [class*="_photo-box"]:not([class*="_photo-box__"])',
    mediaImageWrapper: '[data-testid^="image-wrapper-"]',
    mediaImage:
      '[data-testid^="image-wrapper-"] img.web_ui__Image__content, .photo-box__image-container img.web_ui__Image__content, img[alt^="Uploaded photo"]',
    mediaAddPhotosButton:
      '[data-testid="add-photos-icon-button"], button[aria-label="Add photos"]',
    fileInput:
      '[data-testid="media-upload"] input[data-testid="add-photos-input"][type="file"], input[data-testid="add-photos-input"][type="file"], input[type="file"][name="photos"]',
  };
  const LANGUAGE_OPTIONS = [
    { code: "en", name: "English", shortName: "EN", flag: "gb", flagAlt: "UK Flag", flagEmoji: "🇬🇧" },
    { code: "fr", name: "Français", shortName: "FR", flag: "fr", flagAlt: "French Flag", flagEmoji: "🇫🇷" },
    { code: "cz", name: "Čeština", shortName: "CZ", flag: "cz", flagAlt: "Czech Flag", flagEmoji: "🇨🇿" },
    { code: "da", name: "Dansk", shortName: "DA", flag: "dk", flagAlt: "Danish Flag", flagEmoji: "🇩🇰" },
    { code: "nl", name: "Nederlands", shortName: "NL", flag: "nl", flagAlt: "Dutch Flag", flagEmoji: "🇳🇱" },
    { code: "de", name: "Deutsch", shortName: "DE", flag: "de", flagAlt: "German Flag", flagEmoji: "🇩🇪" },
    { code: "el", name: "Ελληνικά", shortName: "EL", flag: "gr", flagAlt: "Greek Flag", flagEmoji: "🇬🇷" },
    { code: "hr", name: "Hrvatski", shortName: "HR", flag: "hr", flagAlt: "Croatian Flag", flagEmoji: "🇭🇷" },
    { code: "fi", name: "Suomeksi", shortName: "FI", flag: "fi", flagAlt: "Finnish Flag", flagEmoji: "🇫🇮" },
    { code: "hu", name: "Magyar", shortName: "HU", flag: "hu", flagAlt: "Hungarian Flag", flagEmoji: "🇭🇺" },
    { code: "it", name: "Italiano", shortName: "IT", flag: "it", flagAlt: "Italian Flag", flagEmoji: "🇮🇹" },
    { code: "lt", name: "Lietuvių", shortName: "LT", flag: "lt", flagAlt: "Lithuanian Flag", flagEmoji: "🇱🇹" },
    { code: "pl", name: "Polski", shortName: "PL", flag: "pl", flagAlt: "Polish Flag", flagEmoji: "🇵🇱" },
    { code: "pt", name: "Português", shortName: "PT", flag: "pt", flagAlt: "Portuguese Flag", flagEmoji: "🇵🇹" },
    { code: "ro", name: "Română", shortName: "RO", flag: "ro", flagAlt: "Romanian Flag", flagEmoji: "🇷🇴" },
    { code: "es", name: "Español", shortName: "ES", flag: "es", flagAlt: "Spanish Flag", flagEmoji: "🇪🇸" },
    { code: "sk", name: "Slovenčina", shortName: "SK", flag: "sk", flagAlt: "Slovak Flag", flagEmoji: "🇸🇰" },
    { code: "sv", name: "Svenska", shortName: "SV", flag: "se", flagAlt: "Swedish Flag", flagEmoji: "🇸🇪" },
  ];
  const LIMIT_FOLLOWUP_COPY = {
    en: {
      brandSub: "AI listing assistant",
      kicker: "5 free listings used",
      title: "Keep listing without waiting",
      body: "You used your 5 free listings. This offer keeps your next listings moving today.",
      discount: "20% off your first month",
      offerSub: "Use at checkout",
      noAccount: "No marketplace account connection needed",
      stripe: "Secure Stripe checkout. Cancel anytime.",
      primary: "View plans & use offer",
      secondary: "Maybe later",
      feedback: "🎁 Share feedback for free listings",
      close: "Close offer",
      copyCoupon: "Copy coupon code",
      copied: "Copied",
      feedbackPlaceholder: "What would make AutoLister worth upgrading for you?",
    },
    fr: {
      brandSub: "Assistant d'annonces IA",
      kicker: "5 annonces gratuites utilisées",
      title: "Continuez à publier sans attendre",
      body: "Vous avez utilisé vos 5 annonces gratuites. Cette offre vous aide à continuer aujourd'hui.",
      discount: "-20 % sur votre premier mois",
      offerSub: "À utiliser au paiement",
      noAccount: "Aucune connexion à votre compte marketplace",
      stripe: "Paiement sécurisé avec Stripe. Annulable à tout moment.",
      primary: "Voir les abonnements",
      secondary: "Plus tard",
      feedback: "🎁 Donner un avis pour des annonces gratuites",
      close: "Fermer l'offre",
      copyCoupon: "Copier le code promo",
      copied: "Copié",
      feedbackPlaceholder: "Qu'est-ce qui rendrait AutoLister utile pour vous ?",
    },
    cz: {
      brandSub: "AI asistent pro inzeráty",
      kicker: "5 bezplatných inzerátů využito",
      title: "Pokračujte bez čekání",
      body: "Využili jste svých 5 bezplatných inzerátů. Tato nabídka vám pomůže pokračovat ještě dnes.",
      discount: "20 % sleva na první měsíc",
      offerSub: "Použijte u platby",
      noAccount: "Bez připojení účtu marketplace",
      stripe: "Bezpečná platba přes Stripe. Zrušení kdykoliv.",
      primary: "Zobrazit plány",
      secondary: "Později",
      feedback: "🎁 Sdílet zpětnou vazbu za bezplatné inzeráty",
      close: "Zavřít nabídku",
      copyCoupon: "Zkopírovat slevový kód",
      copied: "Zkopírováno",
      feedbackPlaceholder: "Co by pro vás udělalo AutoLister užitečnějším?",
    },
    da: {
      brandSub: "AI-assistent til annoncer",
      kicker: "5 gratis annoncer brugt",
      title: "Fortsæt uden at vente",
      body: "Du har brugt dine 5 gratis annoncer. Dette tilbud hjælper dig videre i dag.",
      discount: "20 % rabat på din første måned",
      offerSub: "Brug ved betaling",
      noAccount: "Ingen forbindelse til din marketplace-konto",
      stripe: "Sikker betaling med Stripe. Opsig når som helst.",
      primary: "Se planer",
      secondary: "Måske senere",
      feedback: "🎁 Del feedback for gratis annoncer",
      close: "Luk tilbud",
      copyCoupon: "Kopiér rabatkode",
      copied: "Kopieret",
      feedbackPlaceholder: "Hvad ville gøre AutoLister værd at opgradere til?",
    },
    nl: {
      brandSub: "AI-assistent voor advertenties",
      kicker: "5 gratis advertenties gebruikt",
      title: "Blijf plaatsen zonder wachten",
      body: "Je hebt je 5 gratis advertenties gebruikt. Deze aanbieding helpt je vandaag verder.",
      discount: "20% korting op je eerste maand",
      offerSub: "Gebruik bij het afrekenen",
      noAccount: "Geen koppeling met je marketplace-account nodig",
      stripe: "Veilig afrekenen via Stripe. Altijd opzegbaar.",
      primary: "Bekijk plannen",
      secondary: "Misschien later",
      feedback: "🎁 Deel feedback voor gratis advertenties",
      close: "Aanbieding sluiten",
      copyCoupon: "Kortingscode kopiëren",
      copied: "Gekopieerd",
      feedbackPlaceholder: "Wat zou AutoLister voor jou de upgrade waard maken?",
    },
    de: {
      brandSub: "KI-Assistent für Listings",
      kicker: "5 kostenlose Angebote genutzt",
      title: "Weiter einstellen ohne Warten",
      body: "Du hast deine 5 kostenlosen Angebote genutzt. Dieses Angebot hilft dir, heute weiterzumachen.",
      discount: "20 % Rabatt auf den ersten Monat",
      offerSub: "Beim Checkout verwenden",
      noAccount: "Keine Verbindung zu deinem Marketplace-Konto nötig",
      stripe: "Sichere Zahlung über Stripe. Jederzeit kündbar.",
      primary: "Tarife ansehen",
      secondary: "Vielleicht später",
      feedback: "🎁 Feedback teilen für kostenlose Angebote",
      close: "Angebot schließen",
      copyCoupon: "Gutscheincode kopieren",
      copied: "Kopiert",
      feedbackPlaceholder: "Was würde AutoLister für dich upgrade-würdig machen?",
    },
    el: {
      brandSub: "Βοηθός αγγελιών AI",
      kicker: "Χρησιμοποιήθηκαν 5 δωρεάν αγγελίες",
      title: "Συνέχισε χωρίς αναμονή",
      body: "Χρησιμοποίησες τις 5 δωρεάν αγγελίες σου. Αυτή η προσφορά σε βοηθά να συνεχίσεις σήμερα.",
      discount: "20% έκπτωση στον πρώτο μήνα",
      offerSub: "Χρήση στο checkout",
      noAccount: "Δεν χρειάζεται σύνδεση λογαριασμού marketplace",
      stripe: "Ασφαλής πληρωμή με Stripe. Ακύρωση όποτε θέλεις.",
      primary: "Δες τα πλάνα",
      secondary: "Ίσως αργότερα",
      feedback: "🎁 Στείλε σχόλια για δωρεάν αγγελίες",
      close: "Κλείσιμο προσφοράς",
      copyCoupon: "Αντιγραφή κωδικού",
      copied: "Αντιγράφηκε",
      feedbackPlaceholder: "Τι θα έκανε το AutoLister πιο χρήσιμο για εσένα;",
    },
    hr: {
      brandSub: "AI asistent za oglase",
      kicker: "5 besplatnih oglasa iskorišteno",
      title: "Nastavi objavljivati bez čekanja",
      body: "Iskoristili ste svojih 5 besplatnih oglasa. Ova ponuda vam pomaže nastaviti danas.",
      discount: "20% popusta na prvi mjesec",
      offerSub: "Upotrijebi pri plaćanju",
      noAccount: "Nije potrebno povezivanje marketplace računa",
      stripe: "Sigurno plaćanje putem Stripea. Otkažite bilo kada.",
      primary: "Pogledaj planove",
      secondary: "Možda kasnije",
      feedback: "🎁 Pošalji povratnu informaciju za besplatne oglase",
      close: "Zatvori ponudu",
      copyCoupon: "Kopiraj kupon",
      copied: "Kopirano",
      feedbackPlaceholder: "Što bi AutoLister učinilo vrijednim nadogradnje?",
    },
    fi: {
      brandSub: "AI-ilmoitusapuri",
      kicker: "5 ilmaista ilmoitusta käytetty",
      title: "Jatka ilman odottamista",
      body: "Olet käyttänyt 5 ilmaista ilmoitustasi. Tämä tarjous auttaa jatkamaan tänään.",
      discount: "20 % alennus ensimmäisestä kuukaudesta",
      offerSub: "Käytä kassalla",
      noAccount: "Marketplace-tiliä ei tarvitse yhdistää",
      stripe: "Turvallinen Stripe-maksu. Peru milloin tahansa.",
      primary: "Katso paketit",
      secondary: "Ehkä myöhemmin",
      feedback: "🎁 Jaa palaute ja saa ilmaisia ilmoituksia",
      close: "Sulje tarjous",
      copyCoupon: "Kopioi kuponkikoodi",
      copied: "Kopioitu",
      feedbackPlaceholder: "Mikä tekisi AutoListerista sinulle päivittämisen arvoisen?",
    },
    hu: {
      brandSub: "AI hirdetéssegéd",
      kicker: "5 ingyenes hirdetés felhasználva",
      title: "Folytasd várakozás nélkül",
      body: "Felhasználtad az 5 ingyenes hirdetésedet. Ez az ajánlat segít ma tovább haladni.",
      discount: "20% kedvezmény az első hónapra",
      offerSub: "Használd fizetéskor",
      noAccount: "Nem kell marketplace-fiókot csatlakoztatni",
      stripe: "Biztonságos Stripe fizetés. Bármikor lemondható.",
      primary: "Csomagok megtekintése",
      secondary: "Talán később",
      feedback: "🎁 Visszajelzés ingyenes hirdetésekért",
      close: "Ajánlat bezárása",
      copyCoupon: "Kuponkód másolása",
      copied: "Másolva",
      feedbackPlaceholder: "Mitől érné meg számodra az AutoLister frissítése?",
    },
    it: {
      brandSub: "Assistente AI per annunci",
      kicker: "5 annunci gratis usati",
      title: "Continua a pubblicare senza attese",
      body: "Hai usato i tuoi 5 annunci gratis. Questa offerta ti aiuta a continuare oggi.",
      discount: "20% di sconto sul primo mese",
      offerSub: "Usalo al checkout",
      noAccount: "Nessun collegamento al tuo account marketplace",
      stripe: "Pagamento sicuro con Stripe. Puoi annullare quando vuoi.",
      primary: "Vedi i piani",
      secondary: "Forse dopo",
      feedback: "🎁 Lascia un feedback per annunci gratis",
      close: "Chiudi offerta",
      copyCoupon: "Copia codice sconto",
      copied: "Copiato",
      feedbackPlaceholder: "Cosa renderebbe AutoLister utile per te?",
    },
    lt: {
      brandSub: "AI skelbimų asistentas",
      kicker: "5 nemokami skelbimai panaudoti",
      title: "Tęskite be laukimo",
      body: "Panaudojote 5 nemokamus skelbimus. Šis pasiūlymas padės tęsti šiandien.",
      discount: "20 % nuolaida pirmajam mėnesiui",
      offerSub: "Naudokite atsiskaitant",
      noAccount: "Nereikia prijungti marketplace paskyros",
      stripe: "Saugus mokėjimas per Stripe. Atšaukti galite bet kada.",
      primary: "Peržiūrėti planus",
      secondary: "Gal vėliau",
      feedback: "🎁 Palikite atsiliepimą už nemokamus skelbimus",
      close: "Uždaryti pasiūlymą",
      copyCoupon: "Kopijuoti kupono kodą",
      copied: "Nukopijuota",
      feedbackPlaceholder: "Kas padarytų AutoLister vertą atnaujinimo jums?",
    },
    pl: {
      brandSub: "Asystent ogłoszeń AI",
      kicker: "Wykorzystano 5 darmowych ogłoszeń",
      title: "Dodawaj dalej bez czekania",
      body: "Wykorzystano 5 darmowych ogłoszeń. Ta oferta pomoże Ci kontynuować dzisiaj.",
      discount: "20% zniżki na pierwszy miesiąc",
      offerSub: "Użyj przy płatności",
      noAccount: "Bez łączenia konta marketplace",
      stripe: "Bezpieczna płatność Stripe. Anuluj w każdej chwili.",
      primary: "Zobacz plany",
      secondary: "Może później",
      feedback: "🎁 Podziel się opinią za darmowe ogłoszenia",
      close: "Zamknij ofertę",
      copyCoupon: "Kopiuj kod rabatowy",
      copied: "Skopiowano",
      feedbackPlaceholder: "Co sprawiłoby, że AutoLister byłby wart przejścia na plan płatny?",
    },
    pt: {
      brandSub: "Assistente de anúncios com IA",
      kicker: "5 anúncios grátis usados",
      title: "Continue sem esperar",
      body: "Usou os seus 5 anúncios grátis. Esta oferta ajuda-o a continuar hoje.",
      discount: "20% de desconto no primeiro mês",
      offerSub: "Use no checkout",
      noAccount: "Não precisa de ligar a sua conta marketplace",
      stripe: "Pagamento seguro com Stripe. Cancele quando quiser.",
      primary: "Ver planos",
      secondary: "Talvez depois",
      feedback: "🎁 Dê feedback por anúncios grátis",
      close: "Fechar oferta",
      copyCoupon: "Copiar código promocional",
      copied: "Copiado",
      feedbackPlaceholder: "O que tornaria o AutoLister útil para si?",
    },
    ro: {
      brandSub: "Asistent AI pentru anunțuri",
      kicker: "5 anunțuri gratuite folosite",
      title: "Continuă fără să aștepți",
      body: "Ai folosit cele 5 anunțuri gratuite. Această ofertă te ajută să continui azi.",
      discount: "20% reducere în prima lună",
      offerSub: "Folosește la plată",
      noAccount: "Nu trebuie conectat contul marketplace",
      stripe: "Plată sigură prin Stripe. Anulezi oricând.",
      primary: "Vezi planurile",
      secondary: "Poate mai târziu",
      feedback: "🎁 Trimite feedback pentru anunțuri gratuite",
      close: "Închide oferta",
      copyCoupon: "Copiază codul promoțional",
      copied: "Copiat",
      feedbackPlaceholder: "Ce ar face AutoLister util pentru tine?",
    },
    es: {
      brandSub: "Asistente con IA para anuncios",
      kicker: "5 anuncios gratis usados",
      title: "Sigue publicando sin esperar",
      body: "Has usado tus 5 anuncios gratis. Esta oferta te ayuda a seguir hoy.",
      discount: "20% de descuento el primer mes",
      offerSub: "Úsalo al pagar",
      noAccount: "No necesitas conectar tu cuenta del marketplace",
      stripe: "Pago seguro con Stripe. Cancela cuando quieras.",
      primary: "Ver planes",
      secondary: "Quizá luego",
      feedback: "🎁 Envía feedback por anuncios gratis",
      close: "Cerrar oferta",
      copyCoupon: "Copiar código descuento",
      copied: "Copiado",
      feedbackPlaceholder: "¿Qué haría que AutoLister merezca la pena para ti?",
    },
    sk: {
      brandSub: "AI asistent pre inzeráty",
      kicker: "5 bezplatných inzerátov použitých",
      title: "Pokračujte bez čakania",
      body: "Použili ste 5 bezplatných inzerátov. Táto ponuka vám pomôže pokračovať ešte dnes.",
      discount: "20 % zľava na prvý mesiac",
      offerSub: "Použiť pri platbe",
      noAccount: "Bez pripojenia účtu marketplace",
      stripe: "Bezpečná platba cez Stripe. Zrušenie kedykoľvek.",
      primary: "Zobraziť plány",
      secondary: "Možno neskôr",
      feedback: "🎁 Pošlite spätnú väzbu za bezplatné inzeráty",
      close: "Zavrieť ponuku",
      copyCoupon: "Kopírovať kupón",
      copied: "Skopírované",
      feedbackPlaceholder: "Čo by pre vás urobilo AutoLister užitočnejším?",
    },
    sv: {
      brandSub: "AI-assistent för annonser",
      kicker: "5 gratis annonser använda",
      title: "Fortsätt utan att vänta",
      body: "Du har använt dina 5 gratis annonser. Det här erbjudandet hjälper dig fortsätta idag.",
      discount: "20% rabatt första månaden",
      offerSub: "Använd i kassan",
      noAccount: "Ingen koppling till ditt marketplace-konto behövs",
      stripe: "Säker betalning med Stripe. Avsluta när som helst.",
      primary: "Se planer",
      secondary: "Kanske senare",
      feedback: "🎁 Dela feedback för gratis annonser",
      close: "Stäng erbjudande",
      copyCoupon: "Kopiera rabattkod",
      copied: "Kopierat",
      feedbackPlaceholder: "Vad skulle göra AutoLister värt att uppgradera för dig?",
    },
  };
  const LIMIT_FOLLOWUP_COPY_OVERRIDES = {
    [STARTER_DAILY_LIMIT_OFFER_COPY_KEY]: {
      en: {
        kicker: "Starter daily limit reached",
        title: "Need more listings today?",
        body: "You hit today's Starter limit. Use this offer for Pro if you want to keep listing with higher daily limits.",
        primary: "Upgrade to Pro & use offer",
        feedback: "Tell us what limit you need",
        feedbackPlaceholder: "What daily limit would fit the way you sell?",
      },
      fr: {
        kicker: "Limite quotidienne Starter atteinte",
        title: "Besoin de plus d'annonces aujourd'hui ?",
        body: "Vous avez atteint la limite Starter du jour. Utilisez cette offre pour passer à Pro et continuer avec des limites plus hautes.",
        primary: "Passer à Pro",
        feedback: "Dites-nous la limite voulue",
        feedbackPlaceholder: "Quelle limite quotidienne conviendrait à votre façon de vendre ?",
      },
      cz: {
        kicker: "Denní limit Starter dosažen",
        title: "Potřebujete dnes více inzerátů?",
        body: "Dosáhli jste dnešního limitu Starter. Použijte tuto nabídku na Pro, pokud chcete pokračovat s vyššími denními limity.",
        primary: "Přejít na Pro",
        feedback: "Řekněte nám, jaký limit potřebujete",
        feedbackPlaceholder: "Jaký denní limit by odpovídal vašemu prodeji?",
      },
      da: {
        kicker: "Starter-dagsgrænse nået",
        title: "Har du brug for flere annoncer i dag?",
        body: "Du har ramt dagens Starter-grænse. Brug tilbuddet på Pro, hvis du vil fortsætte med højere dagsgrænser.",
        primary: "Opgrader til Pro",
        feedback: "Fortæl os hvilken grænse du har brug for",
        feedbackPlaceholder: "Hvilken dagsgrænse passer til din måde at sælge på?",
      },
      nl: {
        kicker: "Starter-daglimiet bereikt",
        title: "Vandaag meer advertenties nodig?",
        body: "Je hebt de Starter-limiet van vandaag bereikt. Gebruik deze aanbieding voor Pro als je door wilt met hogere daglimieten.",
        primary: "Upgrade naar Pro",
        feedback: "Vertel welke limiet je nodig hebt",
        feedbackPlaceholder: "Welke daglimiet past bij hoe jij verkoopt?",
      },
      de: {
        kicker: "Starter-Tageslimit erreicht",
        title: "Heute mehr Angebote nötig?",
        body: "Du hast das heutige Starter-Limit erreicht. Nutze dieses Angebot für Pro, wenn du mit höheren Tageslimits weitermachen möchtest.",
        primary: "Auf Pro upgraden",
        feedback: "Sag uns, welches Limit du brauchst",
        feedbackPlaceholder: "Welches Tageslimit passt zu deiner Verkaufsweise?",
      },
      el: {
        kicker: "Έφτασες το ημερήσιο όριο Starter",
        title: "Χρειάζεσαι περισσότερες αγγελίες σήμερα;",
        body: "Έφτασες το σημερινό όριο Starter. Χρησιμοποίησε την προσφορά για Pro αν θέλεις να συνεχίσεις με υψηλότερα ημερήσια όρια.",
        primary: "Αναβάθμιση σε Pro",
        feedback: "Πες μας τι όριο χρειάζεσαι",
        feedbackPlaceholder: "Ποιο ημερήσιο όριο ταιριάζει στον τρόπο που πουλάς;",
      },
      hr: {
        kicker: "Dosegnut dnevni limit Startera",
        title: "Trebate više oglasa danas?",
        body: "Dosegnuli ste današnji Starter limit. Iskoristite ponudu za Pro ako želite nastaviti s višim dnevnim limitima.",
        primary: "Nadogradi na Pro",
        feedback: "Recite nam koji limit trebate",
        feedbackPlaceholder: "Koji bi dnevni limit odgovarao vašem načinu prodaje?",
      },
      fi: {
        kicker: "Starterin päivärajasi täyttyi",
        title: "Tarvitsetko lisää ilmoituksia tänään?",
        body: "Tämän päivän Starter-raja tuli täyteen. Käytä tarjous Pro-pakettiin, jos haluat jatkaa suuremmilla päivärajolla.",
        primary: "Päivitä Prohon",
        feedback: "Kerro meille tarvitsemasi raja",
        feedbackPlaceholder: "Mikä päiväraja sopisi tapaasi myydä?",
      },
      hu: {
        kicker: "Elérted a Starter napi limitet",
        title: "Ma még több hirdetés kell?",
        body: "Elérted a mai Starter limitet. Használd ezt az ajánlatot Pro csomagra, ha magasabb napi limittel folytatnád.",
        primary: "Váltás Pro csomagra",
        feedback: "Mondd el, milyen limit kell",
        feedbackPlaceholder: "Milyen napi limit illene az értékesítési szokásaidhoz?",
      },
      it: {
        kicker: "Limite giornaliero Starter raggiunto",
        title: "Ti servono altri annunci oggi?",
        body: "Hai raggiunto il limite Starter di oggi. Usa questa offerta per Pro se vuoi continuare con limiti giornalieri più alti.",
        primary: "Passa a Pro",
        feedback: "Dicci quale limite ti serve",
        feedbackPlaceholder: "Quale limite giornaliero si adatta al tuo modo di vendere?",
      },
      lt: {
        kicker: "Starter dienos limitas pasiektas",
        title: "Reikia daugiau skelbimų šiandien?",
        body: "Pasiekėte šiandienos Starter limitą. Naudokite šį Pro pasiūlymą, jei norite tęsti su didesniais dienos limitais.",
        primary: "Atnaujinti į Pro",
        feedback: "Pasakykite, kokio limito reikia",
        feedbackPlaceholder: "Koks dienos limitas tiktų jūsų pardavimo būdui?",
      },
      pl: {
        kicker: "Dzienny limit Starter osiągnięty",
        title: "Potrzebujesz dziś więcej ogłoszeń?",
        body: "Osiągnięto dzisiejszy limit Starter. Użyj tej oferty na Pro, jeśli chcesz kontynuować z wyższymi limitami dziennymi.",
        primary: "Przejdź na Pro",
        feedback: "Powiedz, jakiego limitu potrzebujesz",
        feedbackPlaceholder: "Jaki dzienny limit pasuje do Twojego sposobu sprzedaży?",
      },
      pt: {
        kicker: "Limite diário Starter atingido",
        title: "Precisa de mais anúncios hoje?",
        body: "Atingiu o limite Starter de hoje. Use esta oferta para Pro se quiser continuar com limites diários mais altos.",
        primary: "Mudar para Pro",
        feedback: "Diga-nos o limite de que precisa",
        feedbackPlaceholder: "Que limite diário combina com a forma como vende?",
      },
      ro: {
        kicker: "Limita zilnică Starter atinsă",
        title: "Ai nevoie de mai multe anunțuri azi?",
        body: "Ai atins limita Starter de azi. Folosește această ofertă pentru Pro dacă vrei să continui cu limite zilnice mai mari.",
        primary: "Treci la Pro",
        feedback: "Spune-ne ce limită ai nevoie",
        feedbackPlaceholder: "Ce limită zilnică se potrivește modului tău de vânzare?",
      },
      es: {
        kicker: "Límite diario de Starter alcanzado",
        title: "¿Necesitas más anuncios hoy?",
        body: "Has alcanzado el límite Starter de hoy. Usa esta oferta para Pro si quieres seguir con límites diarios más altos.",
        primary: "Pasar a Pro",
        feedback: "Dinos qué límite necesitas",
        feedbackPlaceholder: "¿Qué límite diario encaja con tu forma de vender?",
      },
      sk: {
        kicker: "Denný limit Starter dosiahnutý",
        title: "Potrebujete dnes viac inzerátov?",
        body: "Dosiahli ste dnešný limit Starter. Použite túto ponuku na Pro, ak chcete pokračovať s vyššími dennými limitmi.",
        primary: "Prejsť na Pro",
        feedback: "Povedzte nám, aký limit potrebujete",
        feedbackPlaceholder: "Aký denný limit by sedel vášmu predaju?",
      },
      sv: {
        kicker: "Starter-dagsgräns nådd",
        title: "Behöver du fler annonser idag?",
        body: "Du har nått dagens Starter-gräns. Använd erbjudandet för Pro om du vill fortsätta med högre dagsgränser.",
        primary: "Uppgradera till Pro",
        feedback: "Berätta vilken gräns du behöver",
        feedbackPlaceholder: "Vilken dagsgräns passar hur du säljer?",
      },
    },
  };
  const DESCRIPTION_FOOTER_COPY = {
    en: {
      title: "Saved note",
      label: "Description note",
      bullets: [
        "Appears on every future listing",
        "Added before hashtags",
        "No links or contact details",
      ],
      locked: "Available during the free trial and on Starter, Pro or Business.",
      includeLabel: "Use on this listing",
      skipped: "Saved note is off for this listing.",
      saved: "Saved note updated.",
      cleared: "Saved note cleared.",
      clear: "Clear",
      save: "Save",
      close: "Close saved note form",
    },
    fr: {
      title: "Note enregistrée",
      label: "Note de description",
      bullets: ["Ajoutée à chaque future annonce", "Placée avant les hashtags", "Pas de liens ni coordonnées"],
      locked: "Disponible avec l'essai gratuit et les offres Starter, Pro ou Business.",
      includeLabel: "Utiliser pour cette annonce",
      skipped: "La note est désactivée pour cette annonce.",
      saved: "Note enregistrée.",
      cleared: "Note supprimée.",
      clear: "Effacer",
      save: "Enregistrer",
      close: "Fermer la note enregistrée",
    },
    cz: {
      title: "Uložená poznámka",
      label: "Poznámka k popisu",
      bullets: ["Zobrazí se u každého dalšího inzerátu", "Přidá se před hashtagy", "Bez odkazů a kontaktních údajů"],
      locked: "Dostupné ve zkušební verzi zdarma a v tarifech Starter, Pro nebo Business.",
      includeLabel: "Použít u tohoto inzerátu",
      skipped: "Poznámka je pro tento inzerát vypnutá.",
      saved: "Poznámka uložena.",
      cleared: "Poznámka vymazána.",
      clear: "Vymazat",
      save: "Uložit",
      close: "Zavřít uloženou poznámku",
    },
    da: {
      title: "Gemt note",
      label: "Note til beskrivelse",
      bullets: ["Vises på alle fremtidige annoncer", "Tilføjes før hashtags", "Ingen links eller kontaktoplysninger"],
      locked: "Tilgængelig i gratis prøveperiode og på Starter, Pro eller Business.",
      includeLabel: "Brug på denne annonce",
      skipped: "Noten er slået fra for denne annonce.",
      saved: "Note gemt.",
      cleared: "Note ryddet.",
      clear: "Ryd",
      save: "Gem",
      close: "Luk gemt note",
    },
    nl: {
      title: "Opgeslagen notitie",
      label: "Notitie voor beschrijving",
      bullets: ["Verschijnt bij elke toekomstige advertentie", "Komt voor de hashtags", "Geen links of contactgegevens"],
      locked: "Beschikbaar tijdens de gratis proefperiode en met Starter, Pro of Business.",
      includeLabel: "Gebruiken voor deze advertentie",
      skipped: "Notitie staat uit voor deze advertentie.",
      saved: "Notitie opgeslagen.",
      cleared: "Notitie gewist.",
      clear: "Wissen",
      save: "Opslaan",
      close: "Opgeslagen notitie sluiten",
    },
    de: {
      title: "Gespeicherte Notiz",
      label: "Notiz für Beschreibung",
      bullets: ["Erscheint bei jedem künftigen Angebot", "Wird vor Hashtags eingefügt", "Keine Links oder Kontaktdaten"],
      locked: "Verfügbar im kostenlosen Test und mit Starter, Pro oder Business.",
      includeLabel: "Für dieses Angebot verwenden",
      skipped: "Notiz ist für dieses Angebot deaktiviert.",
      saved: "Notiz gespeichert.",
      cleared: "Notiz gelöscht.",
      clear: "Löschen",
      save: "Speichern",
      close: "Gespeicherte Notiz schließen",
    },
    el: {
      title: "Αποθηκευμένη σημείωση",
      label: "Σημείωση περιγραφής",
      bullets: ["Εμφανίζεται σε κάθε μελλοντική αγγελία", "Μπαίνει πριν από τα hashtags", "Χωρίς links ή στοιχεία επικοινωνίας"],
      locked: "Διαθέσιμο στη δωρεάν δοκιμή και στα Starter, Pro ή Business.",
      includeLabel: "Χρήση σε αυτή την αγγελία",
      skipped: "Η σημείωση είναι απενεργοποιημένη για αυτή την αγγελία.",
      saved: "Η σημείωση αποθηκεύτηκε.",
      cleared: "Η σημείωση διαγράφηκε.",
      clear: "Διαγραφή",
      save: "Αποθήκευση",
      close: "Κλείσιμο αποθηκευμένης σημείωσης",
    },
    hr: {
      title: "Spremljena napomena",
      label: "Napomena za opis",
      bullets: ["Pojavljuje se na svakoj budućoj objavi", "Dodaje se prije hashtagova", "Bez linkova ili kontakt podataka"],
      locked: "Dostupno u besplatnoj probi i na Starter, Pro ili Business planu.",
      includeLabel: "Koristi na ovoj objavi",
      skipped: "Napomena je isključena za ovu objavu.",
      saved: "Napomena spremljena.",
      cleared: "Napomena obrisana.",
      clear: "Obriši",
      save: "Spremi",
      close: "Zatvori spremljenu napomenu",
    },
    fi: {
      title: "Tallennettu huomautus",
      label: "Kuvaustekstiin lisättävä huomautus",
      bullets: ["Näkyy jokaisessa tulevassa ilmoituksessa", "Lisätään ennen hashtageja", "Ei linkkejä tai yhteystietoja"],
      locked: "Saatavilla ilmaisessa kokeilussa sekä Starter-, Pro- tai Business-tilillä.",
      includeLabel: "Käytä tässä ilmoituksessa",
      skipped: "Huomautus on pois päältä tässä ilmoituksessa.",
      saved: "Huomautus tallennettu.",
      cleared: "Huomautus tyhjennetty.",
      clear: "Tyhjennä",
      save: "Tallenna",
      close: "Sulje tallennettu huomautus",
    },
    hu: {
      title: "Mentett megjegyzés",
      label: "Leírás megjegyzése",
      bullets: ["Minden jövőbeli hirdetésben megjelenik", "A hashtagek elé kerül", "Nincsenek linkek vagy elérhetőségek"],
      locked: "Elérhető az ingyenes próba alatt, valamint Starter, Pro vagy Business csomaggal.",
      includeLabel: "Használat ennél a hirdetésnél",
      skipped: "A megjegyzés ki van kapcsolva ennél a hirdetésnél.",
      saved: "Megjegyzés mentve.",
      cleared: "Megjegyzés törölve.",
      clear: "Törlés",
      save: "Mentés",
      close: "Mentett megjegyzés bezárása",
    },
    it: {
      title: "Nota salvata",
      label: "Nota per la descrizione",
      bullets: ["Compare in ogni annuncio futuro", "Viene aggiunta prima degli hashtag", "Niente link o contatti"],
      locked: "Disponibile nella prova gratuita e con Starter, Pro o Business.",
      includeLabel: "Usa in questo annuncio",
      skipped: "La nota è disattivata per questo annuncio.",
      saved: "Nota salvata.",
      cleared: "Nota eliminata.",
      clear: "Cancella",
      save: "Salva",
      close: "Chiudi nota salvata",
    },
    lt: {
      title: "Išsaugota pastaba",
      label: "Aprašymo pastaba",
      bullets: ["Rodoma kiekviename būsimame skelbime", "Pridedama prieš grotažymes", "Be nuorodų ar kontaktų"],
      locked: "Pasiekiama nemokamos bandomosios versijos metu ir su Starter, Pro arba Business.",
      includeLabel: "Naudoti šiame skelbime",
      skipped: "Pastaba šiame skelbime išjungta.",
      saved: "Pastaba išsaugota.",
      cleared: "Pastaba išvalyta.",
      clear: "Išvalyti",
      save: "Išsaugoti",
      close: "Uždaryti išsaugotą pastabą",
    },
    pl: {
      title: "Zapisana notatka",
      label: "Notatka do opisu",
      bullets: ["Pojawia się w każdej przyszłej ofercie", "Dodawana przed hashtagami", "Bez linków i danych kontaktowych"],
      locked: "Dostępne w darmowej wersji próbnej oraz w Starter, Pro lub Business.",
      includeLabel: "Użyj w tej ofercie",
      skipped: "Notatka jest wyłączona dla tej oferty.",
      saved: "Notatka zapisana.",
      cleared: "Notatka usunięta.",
      clear: "Wyczyść",
      save: "Zapisz",
      close: "Zamknij zapisaną notatkę",
    },
    pt: {
      title: "Nota guardada",
      label: "Nota da descrição",
      bullets: ["Aparece em todos os anúncios futuros", "É adicionada antes das hashtags", "Sem links ou contactos"],
      locked: "Disponível no teste gratuito e nos planos Starter, Pro ou Business.",
      includeLabel: "Usar neste anúncio",
      skipped: "A nota está desativada neste anúncio.",
      saved: "Nota guardada.",
      cleared: "Nota apagada.",
      clear: "Limpar",
      save: "Guardar",
      close: "Fechar nota guardada",
    },
    ro: {
      title: "Notă salvată",
      label: "Notă pentru descriere",
      bullets: ["Apare la fiecare anunț viitor", "Este adăugată înainte de hashtaguri", "Fără linkuri sau date de contact"],
      locked: "Disponibil în perioada gratuită și pe Starter, Pro sau Business.",
      includeLabel: "Folosește la acest anunț",
      skipped: "Nota este dezactivată pentru acest anunț.",
      saved: "Notă salvată.",
      cleared: "Notă ștearsă.",
      clear: "Șterge",
      save: "Salvează",
      close: "Închide nota salvată",
    },
    es: {
      title: "Nota guardada",
      label: "Nota para la descripción",
      bullets: ["Aparece en todos los anuncios futuros", "Se añade antes de los hashtags", "Sin enlaces ni datos de contacto"],
      locked: "Disponible en la prueba gratuita y en Starter, Pro o Business.",
      includeLabel: "Usar en este anuncio",
      skipped: "La nota está desactivada para este anuncio.",
      saved: "Nota guardada.",
      cleared: "Nota eliminada.",
      clear: "Borrar",
      save: "Guardar",
      close: "Cerrar nota guardada",
    },
    sk: {
      title: "Uložená poznámka",
      label: "Poznámka k popisu",
      bullets: ["Zobrazí sa pri každom budúcom inzeráte", "Pridá sa pred hashtagy", "Bez odkazov a kontaktných údajov"],
      locked: "Dostupné v bezplatnej skúšobnej verzii a v Starter, Pro alebo Business.",
      includeLabel: "Použiť v tomto inzeráte",
      skipped: "Poznámka je pre tento inzerát vypnutá.",
      saved: "Poznámka uložená.",
      cleared: "Poznámka vymazaná.",
      clear: "Vymazať",
      save: "Uložiť",
      close: "Zavrieť uloženú poznámku",
    },
    sv: {
      title: "Sparad notis",
      label: "Notis till beskrivning",
      bullets: ["Visas på varje framtida annons", "Läggs till före hashtags", "Inga länkar eller kontaktuppgifter"],
      locked: "Tillgängligt under gratis testperiod och med Starter, Pro eller Business.",
      includeLabel: "Använd i denna annons",
      skipped: "Notisen är avstängd för denna annons.",
      saved: "Notis sparad.",
      cleared: "Notis rensad.",
      clear: "Rensa",
      save: "Spara",
      close: "Stäng sparad notis",
    },
  };
  const PHONE_UPLOAD_TITLE = {
    en: "From your phone",
    fr: "Depuis ton téléphone",
    cz: "Z telefonu",
    da: "Fra din telefon",
    nl: "Vanaf je telefoon",
    de: "Vom Handy",
    el: "Από το κινητό",
    hr: "S mobitela",
    fi: "Puhelimesta",
    hu: "Telefonról",
    it: "Dal telefono",
    lt: "Iš telefono",
    pl: "Z telefonu",
    pt: "Do telemóvel",
    ro: "De pe telefon",
    es: "Desde el móvil",
    sk: "Z telefónu",
    sv: "Från mobilen",
  };
  const WAND_ICON_SVG = `<svg fill="#ffffff" viewBox="0 0 512 512" version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"> <path d="M454.321,219.727l-38.766-51.947l20.815-61.385c2.046-6.032,0.489-12.704-4.015-17.208 c-4.504-4.504-11.175-6.061-17.208-4.015l-61.384,20.815l-51.951-38.766c-5.103-3.809-11.929-4.392-17.605-1.499 c-5.676,2.893-9.217,8.755-9.136,15.125l0.829,64.815l-52.923,37.426c-5.201,3.678-7.863,9.989-6.867,16.282 c0.996,6.291,5.479,11.471,11.561,13.363l43.844,13.63L14.443,483.432c-6.535,6.534-6.535,17.131,0,23.666s17.131,6.535,23.666,0 l257.073-257.072l13.629,43.843c2.172,6.986,8.638,11.768,15.984,11.768c5.375,0,10.494-2.595,13.66-7.072l37.426-52.923 l64.815,0.828c6.322,0.051,12.233-3.462,15.125-9.136S458.131,224.833,454.321,219.727z"></path> <polygon points="173.373,67.274 160.014,42.848 146.656,67.274 122.23,80.632 146.656,93.992 160.014,118.417 173.373,93.992 197.799,80.632 "></polygon> <polygon points="362.946,384.489 352.14,364.731 341.335,384.489 321.577,395.294 341.335,406.1 352.14,425.856 362.946,406.1 382.703,395.294 "></polygon> <polygon points="378.142,19.757 367.337,0 356.531,19.757 336.774,30.563 356.531,41.369 367.337,61.126 378.142,41.369 397.9,30.563 "></polygon> <polygon points="490.635,142.513 484.167,130.689 477.701,142.513 465.876,148.979 477.701,155.446 484.167,167.27 490.635,155.446 502.458,148.979 "></polygon> <polygon points="492.626,294.117 465.876,301.951 439.128,294.117 446.962,320.865 439.128,347.615 465.876,339.781 492.626,347.615 484.791,320.865 "></polygon> </svg>`;
  /*!
   * LDRS Mirage and Treadmill loaders, adapted from https://github.com/GriffinJohnston/ldrs
   * Copyright (c) 2022 Griffin Johnston. MIT License.
   * Permission is hereby granted, free of charge, to any person obtaining a copy
   * of this software and associated documentation files (the "Software"), to deal
   * in the Software without restriction, including without limitation the rights
   * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
   * copies of the Software, subject to inclusion of this notice. The Software is
   * provided "AS IS", without warranty of any kind.
   */
  function mirageLoaderSvg(filterId) {
    return `<span class="quickvint-mirage" aria-hidden="true"><svg viewBox="0 0 30 6.9" role="presentation" focusable="false" style="filter:url(#${filterId})" xmlns="http://www.w3.org/2000/svg"><circle class="dot" cx="0" cy="3.45" r="3.45"/><circle class="dot" cx="0" cy="3.45" r="3.45"/><circle class="dot" cx="0" cy="3.45" r="3.45"/><circle class="dot" cx="0" cy="3.45" r="3.45"/><circle class="dot" cx="0" cy="3.45" r="3.45"/><defs><filter id="${filterId}"><feGaussianBlur in="SourceGraphic" stdDeviation="1.5" result="blur"/><feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7" result="ooze"/><feBlend in="SourceGraphic" in2="ooze"/></filter></defs></svg></span>`;
  }
  function treadmillLoaderHtml() {
    return '<span class="quickvint-treadmill" aria-hidden="true"><span class="quickvint-treadmill-track"><span class="quickvint-treadmill-cube"></span></span></span>';
  }
  const BATCH_ICON_SVG = `<svg data-icon="upload" fill="none" viewBox="0 0 24 24" stroke="#ffffff" stroke-width="2" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5"/></svg>`;
  const BATCH_ARROW_UP_SVG = `<svg class="batch-direction-icon" aria-hidden="true" focusable="false" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.25" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" d="M4.5 10.5 12 3m0 0 7.5 7.5M12 3v18"/></svg>`;
  const BATCH_ARROW_DOWN_SVG = `<svg class="batch-direction-icon" aria-hidden="true" focusable="false" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.25" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" d="M19.5 13.5 12 21m0 0-7.5-7.5M12 21V3"/></svg>`;
  const REPORT_ICON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg"><path d="m3 11 18-5v12L3 13v-2Z"/><path d="M11.6 14.4 13 20H9.5L8.2 13.6"/></svg>`;
  const PLAN_LIMITS = {
    free: { name: "Free", daily: null, monthly: 5, price: "Free" },
    starter: { name: "Starter", daily: null, monthly: 25, price: "€3.99/mo" },
    pro: { name: "Pro", daily: null, monthly: 250, price: "€11.99/mo" },
    business: { name: "Business", daily: 60, monthly: 600, price: "€19.99/mo" },
  };
  const CREDIT_PACK = {
    name: "One-time credits",
    price: "€5.99",
    limits: "20 extra listings",
  };
  const SUPPORT_EMAIL = "support@autolister.app";
  const TAILORED_LIMITS_CONTACT_URL =
    `mailto:${SUPPORT_EMAIL}?subject=AutoLister%20AI%20tailored%20limits`;
  const ACCOUNT_REVIEW_CONTACT_URL =
    `mailto:${SUPPORT_EMAIL}?subject=AutoLister%20AI%20account%20review`;
  const GENERATION_OUTPUT_EDIT_SUMMARY_IDLE_MS = 20 * 1000;
  const GENERATION_OUTPUT_EDIT_TRACKING_TTL_MS = 5 * 60 * 1000;
  const GENERATION_OUTPUT_EDIT_MAX_SUMMARIES = 3;
  const CAPTURED_PROMPT_UPLOAD_TTL_MS = 30 * 60 * 1000;
  const MANUAL_STORAGE_COMPRESSION_RETRY_DELAYS_MS = [250];
  const MANUAL_STORAGE_UPLOAD_CONCURRENCY = 3;
  const MANUAL_STORAGE_UPLOAD_RETRY_DELAYS_MS = [700, 1500];
  const PRIMARY_BUTTON_BACKGROUND =
    "linear-gradient(135deg, var(--autolister-arch-action, #5b54f0) 0%, var(--autolister-arch-hover, #4338ca) 100%)";
  const GENERATE_BUTTON_BACKGROUND = `var(--autolister-arch-generate-background, ${PRIMARY_BUTTON_BACKGROUND})`;
  const languageDefaults = window.AutoListerLanguageDefaults;

  // --- STATE ---
  let generateBtn = null;
  let phoneBtn = null;
  let batchBtn = null;
  let reportBtn = null;
  let emojiToggleBtn = null;
  let hashtagsToggleBtn = null;
  let descriptionFooterBtn = null;
  let descriptionFooterEditBtn = null;
  let descriptionLengthToggle = null;
  let outputShapeToggleBtn = null;
  let signInBtn = null;
  let isBusy = false;
  // One uncertain request, kept only in this tab. Reuse its exact payload so
  // refreshed upload URLs cannot turn a retry into another paid generation.
  let pendingGenerationRequest = null;
  let generateBusyLabel = "Generating";
  let isAuthenticated = null;
  let pollInterval = null;
  let downloadedFiles = new Set();
  let pendingPhoneFiles = new Set();
  let isPhoneUploadPollInFlight = false;
  let activePhoneUploadSessionId = null;
  let singlePhoneUploadScope = null;
  let lastPhoneUploadState = null;
  let lastPhoneUploadBlockedTrackKey = null;
  let lastPhoneUploadReadyTrackKey = null;
  let isPhoneUploadGenerateInFlight = false;
  let isPhoneUploadLockInFlight = false;
  let phoneUploadPreviewUrls = [];
  let displayedPhoneUploadPreviewCount = 0;
  let phoneUploadPreviewTimer = null;
  let inlineLanguageListenersBound = false;
  let activeDescriptionApplyPromptCleanup = null;
  let activeLimitFollowupOfferCleanup = null;
  let activeGenerationOutputEditCleanup = null;
  let batchUploadSessionId = null;
  let batchPollInterval = null;
  let batchRemoteFiles = [];
  let batchRemoteFileKeys = new Set();
  let batchDiscardedFileKeys = new Set();
  let batchFetchedCount = 0;
  let batchMarkedGroups = [];
  let batchSelectedPhotoKeys = new Set();
  const batchLocalUrls = new Set();
  let batchPreviewRevision = null;
  // The free draft stays in its own tab. Only displayed positions include it.
  let batchDisplayOffset = 0;
  let firstBatchDraft = null;
  let batchIsComplete = false;
  let batchExpectedCount = 0;
  let batchPhotoTileByKey = new Map();
  let batchGroupRowById = new Map();
  let batchNextGroupId = 1;
  let batchLastFileCount = 0;
  let batchLastFileChangeAt = 0;
  let batchSignedUrlsListedAt = 0;
  let batchProgressGroups = [];
  let batchProgressStatus = null;
  let batchProgressContext = {};
  let batchNavigationState = null;
  let batchNavigationItem = null;
  let batchNavigationEdited = false;
  let batchItemTask = null;
  let batchIncludeBack = false;
  let batchGenerationCapacity = null;
  let batchCapacityLoading = false;
  let batchInputSource = null;
  let batchComputerUploadPromise = null;
  let batchComputerUploadAbortController = null;
  let batchRecoveryCheckStarted = false;
  let batchAuthUserId = null;
  let trackedBatchRecoveryId = null;
  let listingToolsReadyTracked = false;
  let signedOutToolsReadyTracked = false;
  let batchTabStatusTimer = null;
  let emojiToggleSyncTimer = null;
  let hashtagsToggleSyncTimer = null;
  let descriptionFooterSyncTimer = null;
  let descriptionLengthSyncTimer = null;
  let outputShapeToggleSyncTimer = null;
  let extensionContextInvalidated = false;
  let isBatchPollInFlight = false;
  let batchImagePreloadUrls = new Set();
  let batchImagePreloadCache = new Map();
  let pendingGenerationOffer = null;
  let pendingLimitFollowupOffer = null;
  let descriptionFooterListingKey = "";
  let descriptionFooterIncludeForListing = DESCRIPTION_FOOTER_INCLUDE_DEFAULT;
  const limitFollowupOfferChecked = new Set();
  let limitFollowupRescueTimer = null;
  let limitFollowupReturnTimer = null;
  let starterDailyLimitReturnTimer = null;
  let limitOfferPaywallCheckoutStarted = false;
  let activeFloatingPromptType = null;
  let activePaywallCleanup = null;
  let limitFollowupResumeListenersBound = false;
  let capturedPromptUpload = null;
  let suppressNextFileInputCapture = false;
  const boundPromptUploadFileInputs = new WeakSet();
  const capturedPromptUploadChanges = new WeakSet();
  let originalPhotoRevision=0;
  let batchPhotoAliases = null;
  try{originalPhotoRevision=Number(sessionStorage.getItem('autolisterOriginalPhotoRevision')||0);}catch{}
  const boundPromptUploadMediaGrids = new WeakSet();

  // --- HELPER FUNCTIONS ---

  function showToast(message, type = "error", action = null, autoHide = true, accountPaused = false) {
    clearPaywallPositioning();
    let toast = document.getElementById("quickvint-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "quickvint-toast";
      document.body.appendChild(toast);
    }
    resetToastPosition(toast);

    const icon = accountPaused
      ? `<img class="toast-image" src="${chrome.runtime.getURL("images/account-paused-paywall.webp")}" alt="" aria-hidden="true">`
      : type === "success" ? "✅" : type === "info" ? "ℹ️" : "⚠️";
    let messageHtml = `${accountPaused ? '<strong class="toast-title">Free trial paused</strong>' : ""}<span class="toast-message-text">${escapeHtml(message)}</span>`;

    if (action && action.text && typeof action.onClick === "function") {
      messageHtml += `
        <div class="toast-actions">
          <button type="button" class="toast-link primary toast-action-button">
            <span>${escapeHtml(action.text)}</span>
            <span aria-hidden="true">&rarr;</span>
          </button>
      `;
      if (action.secondaryText && action.secondaryUrl) {
        messageHtml += `
          <a class="toast-link secondary" href="${action.secondaryUrl}" target="_blank" rel="noopener noreferrer">
            <span>${escapeHtml(action.secondaryText)}</span>
            <span aria-hidden="true">&rarr;</span>
          </a>
        `;
      }
      messageHtml += "</div>";
    } else if (action && action.text && action.url) {
      messageHtml += `
        <div class="toast-actions">
          <a class="toast-link primary" href="${action.url}" target="_blank" rel="noopener noreferrer">
            <span>${escapeHtml(action.text)}</span>
            <span aria-hidden="true">&rarr;</span>
          </a>
      `;
      if (action.secondaryText && action.secondaryUrl) {
        messageHtml += `
          <a class="toast-link secondary" href="${action.secondaryUrl}" target="_blank" rel="noopener noreferrer">
            <span>${escapeHtml(action.secondaryText)}</span>
            <span aria-hidden="true">&rarr;</span>
          </a>
        `;
      }
      messageHtml += "</div>";
    }

    // Updated HTML structure with close button
    toast.innerHTML = `
      <span class="toast-icon">${icon}</span>
      <div class="toast-content">${messageHtml}</div>
      <button class="toast-close" aria-label="Close">×</button>
    `;

    function hideToast() {
      toast.classList.remove("visible");
      if (window.quickvintToastTimeout)
        clearTimeout(window.quickvintToastTimeout);
      if (window.quickvintToastVisibilityTimeout)
        clearTimeout(window.quickvintToastVisibilityTimeout);
      window.quickvintToastVisibilityTimeout = setTimeout(() => {
        if (!toast.classList.contains("visible")) {
          toast.style.visibility = "hidden";
        }
      }, 300);
    }

    const hasStructuredActions =
      action && action.text && (action.url || typeof action.onClick === "function");
    toast.className = `${type}${hasStructuredActions ? " has-actions" : ""}${accountPaused ? " account-paused" : ""}`;
    toast.style.visibility = "visible"; // Ensure it's visible for the transition

    // Add close handler
    const closeBtn = toast.querySelector(".toast-close");
    if (closeBtn) {
      closeBtn.onclick = hideToast;
    }

    const actionButton = toast.querySelector(".toast-action-button");
    if (actionButton && action && typeof action.onClick === "function") {
      actionButton.onclick = () => {
        hideToast();
        action.onClick();
      };
    }

    // Force reflow
    toast.offsetHeight;

    toast.classList.add("visible");

    if (window.quickvintToastTimeout)
      clearTimeout(window.quickvintToastTimeout);
    if (window.quickvintToastVisibilityTimeout)
      clearTimeout(window.quickvintToastVisibilityTimeout);

    // Only auto-hide if autoHide is true and there is NO action.
    // If there IS an action or autoHide is false, it stays until manually closed.
    if (autoHide && !action) {
      window.quickvintToastTimeout = setTimeout(hideToast, 4000);
    }
  }

  function trackGrowthEvent(event, context = {}, expectedAccountId = undefined) {
    void globalThis.AutoListerTelemetry?.track(event, context, "extension_content", false, expectedAccountId);
  }

  const authActionObserver = globalThis.AutoListerAuthActions?.createObserver({
    track: trackGrowthEvent, getOwner: () => batchAuthUserId,
  });

  function flushGrowthEvents() {
    return globalThis.AutoListerTelemetry?.flush();
  }

  async function sendImmediateGrowthEvent(event, context = {}) {
    const result = await globalThis.AutoListerTelemetry?.track(event, context, "extension_content", true);
    if (!result?.accepted) throw new Error("Report has not been received yet. Please try again.");
    return result;
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function clearLimitFollowupRescueTimer() {
    if (!limitFollowupRescueTimer) return;
    window.clearTimeout(limitFollowupRescueTimer);
    limitFollowupRescueTimer = null;
  }

  function clearLimitFollowupReturnTimer() {
    if (!limitFollowupReturnTimer) return;
    window.clearTimeout(limitFollowupReturnTimer);
    limitFollowupReturnTimer = null;
  }

  function clearStarterDailyLimitReturnTimer() {
    if (!starterDailyLimitReturnTimer) return;
    window.clearTimeout(starterDailyLimitReturnTimer);
    starterDailyLimitReturnTimer = null;
  }

  function clearPaywallPositioning() {
    if (!activePaywallCleanup) return;
    activePaywallCleanup();
    activePaywallCleanup = null;
  }

  function resetToastPosition(toast) {
    if (!toast) return;
    toast.style.left = "";
    toast.style.top = "";
    toast.style.right = "";
    toast.style.bottom = "";
    toast.style.width = "";
  }

  function getFloatingPromptAnchor(anchorInput) {
    const descriptionBox = anchorInput?.closest("label") || anchorInput;
    const titleInput = document.querySelector(SELECTORS.title);
    const titleBox = titleInput?.closest("label") || titleInput;
    return titleBox?.parentElement || descriptionBox?.parentElement || descriptionBox;
  }

  function positionAnchoredFloatingCard(element, anchorInput, preferredWidth) {
    if (!element) return;
    // Checkout stays centered even when the listing inputs are offscreen.
    if (element.matches("#quickvint-toast.two-plans")) return;
    if (window.matchMedia("(max-width: 520px)").matches) {
      element.style.width = "auto";
      element.style.left = "12px";
      element.style.right = "12px";
      element.style.top = "16px";
      element.style.bottom = "auto";
      return;
    }

    const anchor = getFloatingPromptAnchor(anchorInput);
    const anchorRect = anchor?.getBoundingClientRect();
    const margin = 12;
    const gap = 12;
    const width = Math.min(preferredWidth, window.innerWidth - margin * 2);
    const height = element.offsetHeight || 420;
    let left = window.innerWidth - width - margin;
    let top = 80;

    if (anchorRect) {
      const rightSpace = window.innerWidth - anchorRect.right;
      left =
        rightSpace >= width + gap + margin
          ? anchorRect.right + gap
          : Math.max(margin, window.innerWidth - width - margin);
      top = Math.max(
        margin,
        Math.min(anchorRect.top, window.innerHeight - height - margin),
      );
    }

    element.style.width = `${Math.round(width)}px`;
    element.style.left = `${Math.round(left)}px`;
    element.style.top = `${Math.round(top)}px`;
    element.style.right = "auto";
    element.style.bottom = "auto";
  }

  function checkPendingLimitFollowupOnResume(reason) {
    if (!pendingLimitFollowupOffer) return;
    maybeShowPendingPrompts({ reason });
  }

  function bindLimitFollowupResumeListeners() {
    if (limitFollowupResumeListenersBound) return;
    limitFollowupResumeListenersBound = true;

    window.addEventListener("focus", () => {
      checkPendingLimitFollowupOnResume("window_focus");
    });
    window.addEventListener("pageshow", () => {
      checkPendingLimitFollowupOnResume("page_show");
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        checkPendingLimitFollowupOnResume("visibility_visible");
      }
    });
  }

  function getRescueOfferCopyKey(limitCode, currentTier) {
    const tier = normalizeTier(currentTier);
    if (limitCode === "free_lifetime_limit") {
      return FREE_LIMIT_OFFER_COPY_KEY;
    }
    if (limitCode === "daily_limit" && tier === "starter") {
      return STARTER_DAILY_LIMIT_OFFER_COPY_KEY;
    }
    return null;
  }

  function getOfferCampaignKey(copyKey = FREE_LIMIT_OFFER_COPY_KEY) {
    return copyKey === STARTER_DAILY_LIMIT_OFFER_COPY_KEY
      ? STARTER_DAILY_PRO_CAMPAIGN_KEY
      : "limit_followup_offer_v1";
  }

  async function queueLocalLimitFollowupOffer(
    reason,
    copyKey = FREE_LIMIT_OFFER_COPY_KEY,
  ) {
    const campaignKey = getOfferCampaignKey(copyKey);
    const isStarterDailyOffer = copyKey === STARTER_DAILY_LIMIT_OFFER_COPY_KEY;
    const offer = {
      campaignKey,
      copyKey,
      couponCode: isStarterDailyOffer ? "" : LIMIT_FOLLOWUP_COUPON_CODE,
      discountLabel: isStarterDailyOffer
        ? "Pro: 250 credits/month"
        : LIMIT_FOLLOWUP_COPY.en.discount,
      pricingUrl: await getPricingUrl(),
      limitHitAt: new Date().toISOString(),
      ...(isStarterDailyOffer
        ? {
            tier: "pro",
            checkoutType: "subscription",
          }
        : {}),
    };

    if (await isOfferLocallyDismissed(offer)) return;
    if (await wasOfferShownRecently(offer)) return;

    pendingLimitFollowupOffer = offer;
    trackGrowthEvent("limit_followup_offer_loaded", {
      reason,
      campaignKey: offer.campaignKey,
      source:
        copyKey === STARTER_DAILY_LIMIT_OFFER_COPY_KEY
          ? "client_starter_daily_limit_paywall"
          : "client_free_limit_paywall",
    });
    maybeShowPendingPrompts({ allowDuringDraft: true, reason });
  }

  const UPGRADE_FEEDBACK_COPY = {
    en: ["What held you back?", "I only need a few more listings", "Too expensive", "The drafts need too much editing", "Maybe later", "Other", "Send", "Try again", "Close"],
    fr: ["Qu’est-ce qui vous a fait hésiter ?", "Je n’ai que quelques annonces à ajouter", "Trop cher", "Les brouillons demandent trop de corrections", "Peut-être plus tard", "Autre", "Envoyer", "Réessayer", "Fermer"],
    cz: ["Co vás odradilo?", "Potřebuji už jen pár inzerátů", "Příliš drahé", "Návrhy vyžadují příliš mnoho úprav", "Možná později", "Jiné", "Odeslat", "Zkusit znovu", "Zavřít"],
    da: ["Hvad holdt dig tilbage?", "Jeg har kun brug for et par annoncer mere", "For dyrt", "Kladderne kræver for meget redigering", "Måske senere", "Andet", "Send", "Prøv igen", "Luk"],
    nl: ["Waarom twijfel je?", "Ik heb nog maar een paar advertenties nodig", "Te duur", "Ik moet de concepten te veel aanpassen", "Misschien later", "Anders", "Versturen", "Opnieuw proberen", "Sluiten"],
    de: ["Was hat dich abgehalten?", "Ich brauche nur noch wenige Anzeigen", "Zu teuer", "Die Entwürfe brauchen zu viel Nacharbeit", "Vielleicht später", "Sonstiges", "Senden", "Erneut versuchen", "Schließen"],
    el: ["Τι σας έκανε να διστάσετε;", "Χρειάζομαι μόνο λίγες ακόμα αγγελίες", "Πολύ ακριβό", "Τα προσχέδια χρειάζονται πολλές διορθώσεις", "Ίσως αργότερα", "Άλλο", "Αποστολή", "Δοκιμάστε ξανά", "Κλείσιμο"],
    hr: ["Što vas je zaustavilo?", "Treba mi još samo nekoliko oglasa", "Preskupo", "Nacrte moram previše uređivati", "Možda kasnije", "Ostalo", "Pošalji", "Pokušaj ponovno", "Zatvori"],
    fi: ["Mikä sai sinut epäröimään?", "Tarvitsen enää muutaman ilmoituksen", "Liian kallis", "Luonnoksia pitää muokata liikaa", "Ehkä myöhemmin", "Muu syy", "Lähetä", "Yritä uudelleen", "Sulje"],
    hu: ["Mi tartott vissza?", "Már csak néhány hirdetésre van szükségem", "Túl drága", "Túl sokat kell javítani a piszkozatokon", "Talán később", "Egyéb", "Küldés", "Újra", "Bezárás"],
    it: ["Cosa ti ha fatto esitare?", "Mi servono solo pochi altri annunci", "Troppo costoso", "Devo modificare troppo le bozze", "Forse più tardi", "Altro", "Invia", "Riprova", "Chiudi"],
    lt: ["Kas jus sustabdė?", "Man reikia tik kelių papildomų skelbimų", "Per brangu", "Juodraščius reikia per daug taisyti", "Gal vėliau", "Kita", "Siųsti", "Bandyti dar kartą", "Uždaryti"],
    pl: ["Co Cię powstrzymało?", "Potrzebuję jeszcze tylko kilku ogłoszeń", "Za drogo", "Szkice wymagają zbyt wielu poprawek", "Może później", "Inny powód", "Wyślij", "Spróbuj ponownie", "Zamknij"],
    pt: ["O que te fez hesitar?", "Só preciso de mais alguns anúncios", "Demasiado caro", "Tenho de editar demasiado os rascunhos", "Talvez mais tarde", "Outro motivo", "Enviar", "Tentar novamente", "Fechar"],
    ro: ["Ce te-a făcut să eziți?", "Mai am nevoie doar de câteva anunțuri", "Prea scump", "Ciornele necesită prea multe modificări", "Poate mai târziu", "Alt motiv", "Trimite", "Încearcă din nou", "Închide"],
    es: ["¿Qué te hizo dudar?", "Solo necesito unos pocos anuncios más", "Demasiado caro", "Tengo que editar demasiado los borradores", "Quizá más adelante", "Otro motivo", "Enviar", "Volver a intentar", "Cerrar"],
    sk: ["Čo vás odradilo?", "Potrebujem už len pár inzerátov", "Príliš drahé", "Návrhy si vyžadujú priveľa úprav", "Možno neskôr", "Iné", "Odoslať", "Skúsiť znova", "Zavrieť"],
    sv: ["Vad fick dig att tveka?", "Jag behöver bara några annonser till", "För dyrt", "Utkasten kräver för mycket redigering", "Kanske senare", "Annat", "Skicka", "Försök igen", "Stäng"],
  };

  async function showUpgradeFeedback() {
    const tools = generateBtn?.closest(".quickvint-tools");
    const previousOffer = { campaignKey: getOfferCampaignKey(FREE_LIMIT_OFFER_COPY_KEY) };
    if (!tools) return;
    const owner = await getProfileUserId();
    const dismissedKey = `${OFFER_DISMISSED_KEY_PREFIX}:${owner}:${previousOffer.campaignKey}`;
    if ((await chrome.storage.local.get(dismissedKey))[dismissedKey]) return;
    const { languageCode } = await resolvePreferredUiLanguageContext(FREE_LIMIT_OFFER_COPY_KEY);
    if (!tools.isConnected || owner !== await getProfileUserId() || !isAuthenticated || document.getElementById("quickvint-upgrade-feedback")) return;
    const [question, few, cost, editing, later, other, send, retry, close] =
      UPGRADE_FEEDBACK_COPY[languageCode] || UPGRADE_FEEDBACK_COPY.en;
    const panel = document.createElement("section");
    panel.id = "quickvint-upgrade-feedback";
    panel.setAttribute("aria-labelledby", "quickvint-feedback-title");
    panel.innerHTML = `<header><img src="${escapeHtml(chrome.runtime.getURL("icons/arch48.png"))}" alt="">AutoLister AI<button class="feedback-close" type="button" aria-label="${escapeHtml(close)}">×</button></header>
      <h2 id="quickvint-feedback-title">${escapeHtml(question)}</h2><div class="feedback-reasons"></div>
      <p role="status" hidden></p>`;
    const reasons = panel.querySelector(".feedback-reasons");
    const status = panel.querySelector('[role="status"]');
    const dismiss = () => {
      const focused = panel.contains(document.activeElement);
      panel.remove();
      if (focused) generateBtn?.focus({ preventScroll: true });
    };
    panel.querySelector(".feedback-close").onclick = dismiss;
    let sending = false;
    async function submit(reason, message) {
      if (sending) return;
      sending = true;
      reasons.setAttribute("aria-busy", "true");
      try {
        if (!isAuthenticated || owner !== await getProfileUserId()) return dismiss();
        const result = await globalThis.AutoListerTelemetry?.track(
          "upgrade_feedback_submitted", { reason, ...(reason === "other" ? { message } : {}) },
          "extension_content", false, owner,
        );
        if (!result?.queued) throw new Error("Feedback could not be saved");
        dismiss();
      } catch {
        status.hidden = false;
        status.textContent = retry;
      } finally {
        sending = false;
        reasons.removeAttribute("aria-busy");
      }
    }
    for (const [reason, label] of Object.entries({ few_listings: few, price: cost, editing, later, other })) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.onclick = () => {
        if (sending) return;
        if (reason !== "other") return void submit(reason, label);
        const field = document.createElement("input");
        field.setAttribute("aria-label", other);
        field.placeholder = other;
        field.maxLength = 300;
        const form = document.createElement("form");
        const sendButton = document.createElement("button");
        sendButton.type = "submit";
        sendButton.textContent = send;
        form.append(field, sendButton);
        form.onsubmit = event => {
          event.preventDefault();
          void submit("other", field.value.trim() || other);
        };
        reasons.replaceChildren(form);
        field.focus();
      };
      reasons.append(button);
    }
    tools.after(panel);
    await chrome.storage.local.set({ [dismissedKey]: Date.now() });
  }

  function scheduleLimitFollowupRescueCheck(
    reason,
    copyKey = FREE_LIMIT_OFFER_COPY_KEY,
  ) {
    clearLimitFollowupRescueTimer();
    limitFollowupRescueTimer = window.setTimeout(() => {
      limitFollowupRescueTimer = null;
      if (limitOfferPaywallCheckoutStarted) return;
      trackGrowthEvent("limit_followup_rescue_check", { reason, copyKey });
      queueLocalLimitFollowupOffer(reason, copyKey);
    }, copyKey === STARTER_DAILY_LIMIT_OFFER_COPY_KEY
      ? STARTER_DAILY_LIMIT_CLOSE_DELAY_MS
      : LIMIT_FOLLOWUP_CLOSE_DELAY_MS);
  }

  function scheduleLimitFollowupReturnCheck() {
    clearStarterDailyLimitReturnTimer();
    starterDailyLimitReturnTimer = window.setTimeout(() => {
      starterDailyLimitReturnTimer = null;
      maybeFetchAndShowLimitFollowupOffer({
        reason: "starter_daily_limit_return",
        onlyCopyKey: STARTER_DAILY_LIMIT_OFFER_COPY_KEY,
        allowDuringDraft: true,
      });
    }, STARTER_DAILY_LIMIT_RETURN_DELAY_MS);

    clearLimitFollowupReturnTimer();
    limitFollowupReturnTimer = window.setTimeout(() => {
      limitFollowupReturnTimer = null;
      maybeFetchAndShowLimitFollowupOffer({
        reason: "return_after_paywall",
        onlyCopyKey: FREE_LIMIT_OFFER_COPY_KEY,
      });
    }, LIMIT_FOLLOWUP_RETURN_DELAY_MS);
  }

  let pendingGuestSubscription;
  async function showLimitPaywall({
    title,
    message,
    options = [],
    trustNote,
    actionText,
    actionUrl,
    secondaryActionText,
    secondaryActionUrl,
    savedItems = 0,
    previewRevision = null,
    remainingCredits = 0,
    resumeBatchId = null,
    verification = null,
    openCheckout = null,
    limitCode,
    currentTier,
  }) {
    document.getElementById("quickvint-upgrade-feedback")?.remove();
    if (!PAYWALL_ALLOWED_CODES.has(limitCode)) {
      trackGrowthEvent("paywall_suppressed", {
        title: title || null,
        limitCode: limitCode || null,
      });
      showToast(
        message || "Could not verify availability. Please try again.",
        "error",
      );
      return;
    }

    let billingLocale = "en";
    let pricingOwner;
    let topUp = false;
    try {
      const storage = await chrome.storage.local.get([
        "selectedLanguage",
        "selectedTitleLanguage",
        "selectedDescriptionLanguage",
        "quickvintLanguagePreferenceTouched",
        "supabaseSession",
      ]);
      pricingOwner = storage.supabaseSession?.user?.id;
      topUp = (!!resumeBatchId || limitCode === "free_lifetime_limit" || limitCode === "paid_batch_required") &&
        !verification && storage.supabaseSession?.user?.is_anonymous === true;
      if (topUp && pricingOwner !== batchAuthUserId) return;
      billingLocale = resolveLanguageProfile(storage).uiLanguageCode;
    } catch (_) {}
    const billing = window.AutoListerBilling;
    const billingCopy = billing.getCopy(billingLocale);
    const checkoutText = (key, params) => listingText(key, params, billingLocale);
    const freeLimit = limitCode === "free_lifetime_limit" || limitCode === "paid_batch_required";
    const twoPlans = freeLimit || limitCode === "monthly_limit" || limitCode === "daily_limit";
    if (limitCode === "account_paused") {
      const common = globalThis.AutoListerSharedUiCopy;
      title = common.get("paywall.pausedTitle", billingLocale);
      message = common.get("paywall.pausedMessage", billingLocale);
      trustNote = common.get("paywall.pausedTrust", billingLocale);
      secondaryActionText = common.get("support.contact", billingLocale);
    }
    if (twoPlans) {
      title = limitCode === "paid_batch_required" ? billingCopy.title
        : freeLimit ? billingCopy.sellerTitle : billingCopy.buyCredits;
    } else {
      options = [
        ...options.filter((option) => option.checkoutType !== "credit_pack"),
        ...billing.packs.map((pack) => ({
          tier: "credit_pack", checkoutType: "credit_pack", packId: pack.id,
          name: billingCopy.pack.replace("{credits}", String(pack.credits)),
          price: billing.formatPrice(pack.priceEur, billingLocale), limits: "",
          unitPrice: billing.formatUnitPrice(pack.priceEur, pack.credits, billingLocale),
        })),
      ].map((option) => {
        const plan = PLAN_LIMITS[option.tier];
        return option.checkoutType === "subscription" && plan
          ? {
              ...option,
              price: `${billing.formatPrice(Number(plan.price.match(/[\d.]+/)[0]), billingLocale)} ${billingCopy.perMonth}`,
              limits: billingCopy.limits.replace("{daily}", String(plan.daily)).replace("{monthly}", String(plan.monthly)),
              badge: option.tier === "pro" ? billingCopy.popular : option.badge,
              unitPrice: billing.formatUnitPrice(Number(plan.price.match(/[\d.]+/)[0]), plan.monthly, billingLocale),
            }
          : option;
      });
    }
    removeDescriptionApplyPrompt();
    if (activeLimitFollowupOfferCleanup) {
      activeLimitFollowupOfferCleanup("cancel");
    }
    clearPaywallPositioning();
    const rescueOfferCopyKey = pricingOwner && !verification && !topUp ? getRescueOfferCopyKey(limitCode, currentTier) : null;
    if (rescueOfferCopyKey) {
      limitOfferPaywallCheckoutStarted = false;
      clearLimitFollowupRescueTimer();
      markLimitPaywallSeenLocally(rescueOfferCopyKey).catch(() => {});
    }

    if (!verification) trackGrowthEvent("paywall_shown", {
      ...(twoPlans ? { method: "two_plans_v1" } : {}),
      title,
      optionCount: twoPlans ? 2 : options.length,
      actionText,
      limitCode: limitCode || null,
    });

    let toast = document.getElementById("quickvint-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "quickvint-toast";
      document.body.appendChild(toast);
    }

    const logoUrl = chrome.runtime.getURL(
      limitCode === "account_paused"
        ? "images/account-paused-paywall.webp"
        : "icons/arch48.png",
    );
    const optionsHtml = !twoPlans && options.length
      ? `
        <div class="paywall-options">
          ${options
            .map((option, index) => {
              const isSelectable = option.selectable !== false;
              return `
                <button
                  class="paywall-option${option.featured ? " featured" : ""}${option.muted ? " muted" : ""}"
                  type="button"
                  data-paywall-option-index="${index}"
                  data-paywall-billing="${option.checkoutType === "credit_pack" ? "once" : "monthly"}"
                  ${option.checkoutType === "credit_pack" ? "hidden" : ""}
                  ${isSelectable ? "" : "disabled"}
                >
                  <div class="paywall-option-main">
                    <span class="paywall-option-name">${escapeHtml(option.name)}</span>
                    ${
                      option.badge
                        ? `<span class="paywall-option-badge${option.badge.toLowerCase() === "most popular" ? " most-popular" : ""}">${escapeHtml(option.badge)}</span>`
                        : ""
                    }
                    ${option.limits ? `<span class="paywall-option-limits">${escapeHtml(option.limits)}</span>` : ""}
                  </div>
                  <div class="paywall-option-side">
                    <span class="paywall-option-price">${escapeHtml(option.price)}</span>
                    ${option.unitPrice ? `<span class="paywall-unit-price">≈${escapeHtml(option.unitPrice)} ${escapeHtml(billingCopy.perListing)}</span>` : ""}
                  </div>
                </button>
              `;
            })
            .join("")}
        </div>
      `
      : "";
    const trustHtml = !twoPlans && trustNote
      ? `<div class="paywall-trust">${escapeHtml(trustNote)}</div>`
      : "";

    const guestCheckout = !verification && !pricingOwner && guestListing() && twoPlans;
    const storeCheckout = chrome.runtime.id === "mommklhpammnlojjobejddmidmdcalcl" &&
      new URL(API_BASE).origin === "https://" + "autolister.app";
    const memberSubscription = guestCheckout && storeCheckout;
    if (verification) title = checkoutText("Payment received");
    if (savedItems) title = checkoutText(
      savedItems === 1 ? "Continue with {n} more item" : "Continue with {n} more items",
      { n: savedItems });
    const kicker = verification ? verification.message
      : remainingCredits > savedItems ? checkoutText(
        "Up to {n} credits with back photos. Resumes after payment.", { n: remainingCredits })
      : savedItems ? checkoutText("Your batch continues automatically after payment.")
      : twoPlans
      ? billingCopy.sellers.replace("{count}", new Intl.NumberFormat(billingLocale === "cz" ? "cs" : billingLocale).format(2300))
      : "AutoLister AI";
    const body = twoPlans ? '<div class="al-host"></div>' : `
        <div class="paywall-message">${escapeHtml(message)}</div>
        <div class="paywall-billing-toggle" role="tablist" aria-label="${escapeHtml(billingCopy.title)}">
          <button type="button" role="tab" aria-selected="true" data-paywall-mode="monthly">${escapeHtml(billingCopy.monthly)}</button>
          <button type="button" role="tab" aria-selected="false" tabindex="-1" data-paywall-mode="once">${escapeHtml(billingCopy.oneTime)}</button>
        </div>
        ${optionsHtml}
        <p class="paywall-unit-note">${escapeHtml(billingCopy.qualifier)}</p>
        ${
          !options.length && actionText
            ? `<button class="paywall-action" type="button">
                <span>${escapeHtml(actionText)}</span>
                <span aria-hidden="true">→</span>
              </button>`
            : ""
        }
        ${
          secondaryActionText && secondaryActionUrl
            ? `<a class="paywall-secondary-action" href="${secondaryActionUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(secondaryActionText)}</a>`
            : ""
        }
        ${trustHtml}
      `;

    toast.innerHTML = `
      <div class="paywall-body">
        <div class="paywall-header">
          <img class="paywall-logo" src="${logoUrl}" alt="" aria-hidden="true">
          <div>
            <div class="paywall-kicker${twoPlans ? " seller-proof" : ""}">${escapeHtml(kicker)}</div>
            <div class="paywall-title">${escapeHtml(title)}</div>
          </div>
        </div>
        ${body}
      </div>
      <button class="toast-close paywall-close" aria-label="${escapeHtml(billingCopy.closePaywall)}">×</button>
    `;
    let checkoutField, checkoutError, topUpWindow, fieldReady = false;
    const checkoutNonce = memberSubscription ? crypto.randomUUID() : null;
    function checkoutNotice(text, invalid = false) {
      checkoutError.textContent = text;
      checkoutError.hidden = !text;
      if (invalid) checkoutField.contentWindow?.postMessage("AL_CHECKOUT_INVALID", "*");
      onReposition();
    }
    const fieldMessage = (event) => {
      if (!checkoutField || event.source !== checkoutField.contentWindow ||
          event.origin !== chrome.runtime.getURL("").slice(0,-1)) return;
      if (event.data?.type === "AL_CHECKOUT_ESCAPE") closeBtn?.click();
      if (event.data?.type === "AL_CHECKOUT_NOTICE" && pendingGuestSubscription?.field === checkoutField &&
          typeof event.data.error === "string") checkoutNotice(event.data.error.slice(0,200));
      if (event.data?.type !== "AL_CHECKOUT_VALIDITY") return;
      fieldReady = event.data.valid === true;
      if (fieldReady && !checkoutError.hidden) {
        checkoutNotice("");
        const submit = toast.querySelector(".seller-submit");
        if (submit?.dataset.duplicate === "true") {
          delete submit.dataset.duplicate;
          submit.disabled = false;
        }
      }
    };
    if (guestCheckout) {
      const account = document.createElement("button");
      account.type = "button";
      account.className = "al-existing-account";
      account.textContent = checkoutText("Already paid? Sign in");
      account.onclick = () => openSignInPopup("signed_out_cta");
      toast.querySelector(".paywall-body").append(account);
    }
    toast.className = twoPlans ? "paywall two-plans" : "paywall";
    toast.classList.toggle("batch-checkout", !!resumeBatchId);
    toast.classList.toggle("batch-topup", topUp);
    toast.style.visibility = "visible";
    activeFloatingPromptType = "paywall";

    const anchorInput = getPromptAnchorInput();
    const previousFocus = document.activeElement;
    const heading = toast.querySelector(".paywall-title");
    heading.tabIndex = -1;
    const closeWithEscape = (event) => {
      if(event.key==="Tab" && twoPlans){
        const controls=Array.from(toast.querySelectorAll("button:not(:disabled),a[href]")).filter(node=>node.getClientRects().length);
        if(controls.length && event.shiftKey && (document.activeElement===heading || document.activeElement===controls[0])){event.preventDefault();controls.at(-1).focus();}
        else if(controls.length && !event.shiftKey && document.activeElement===controls.at(-1)){event.preventDefault();controls[0].focus();}
      }
      if (event.key !== "Escape" || !toast.contains(document.activeElement)) return;
      event.preventDefault();
      toast.querySelector(".paywall-close")?.click();
    };
    toast.addEventListener("keydown", closeWithEscape);
    const onReposition = () =>
      positionAnchoredFloatingCard(
        toast,
        anchorInput,
        430,
      );
    onReposition();
    toast.scrollTop = 0;
    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);
    activePaywallCleanup = () => {
      toast.removeEventListener("keydown", closeWithEscape);
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
      window.removeEventListener("message", fieldMessage);
      if (pendingGuestSubscription?.field === checkoutField) pendingGuestSubscription = null;
      if (checkoutNonce) void sendMessage({type:"GUEST_CHECKOUT_FRAME",nonce:checkoutNonce,close:true});
      checkoutField?.remove();
      if (activeFloatingPromptType === "paywall") {
        activeFloatingPromptType = null;
      }
      resetToastPosition(toast);
    };

    const closeBtn = toast.querySelector(".toast-close");
    if (closeBtn) {
      closeBtn.onclick = () => {
        // The Generate button is temporarily disabled while a limit response
        // arrives, so the browser may already have moved focus to the body.
        const restoreTarget =
          previousFocus instanceof HTMLElement &&
          previousFocus !== document.body &&
          previousFocus.isConnected &&
          !toast.contains(previousFocus)
            ? previousFocus
            : limitCode === "paid_batch_required" ? batchBtn
            : freeLimit ? document.getElementById(BTN_ID) : null;
        restoreTarget?.focus({ preventScroll: true });
        toast.classList.remove("visible");
        toast.style.visibility = "hidden";
        clearPaywallPositioning();
        if (window.quickvintToastTimeout)
          clearTimeout(window.quickvintToastTimeout);
        if (!verification) trackGrowthEvent("paywall_closed", {
          title,
          optionCount: options.length,
          actionText,
          limitCode: limitCode || null,
        });
        if (rescueOfferCopyKey && !limitOfferPaywallCheckoutStarted) {
          if (rescueOfferCopyKey === FREE_LIMIT_OFFER_COPY_KEY) {
            clearLimitFollowupRescueTimer();
            if (pendingLimitFollowupOffer?.copyKey === FREE_LIMIT_OFFER_COPY_KEY) pendingLimitFollowupOffer = null;
            void showUpgradeFeedback().catch(error => console.debug("Upgrade feedback unavailable", error));
          } else {
            scheduleLimitFollowupRescueCheck("paywall_closed", rescueOfferCopyKey);
          }
        }
      };
    }

    const actionBtn = toast.querySelector(".paywall-action");
    const optionButtons = Array.from(
      toast.querySelectorAll("[data-paywall-option-index]"),
    );
    const billingTabs = Array.from(toast.querySelectorAll("[data-paywall-mode]"));
    if (verification) {
      const verify = document.createElement("button");
      verify.type = "button";
      verify.className = "al-verify";
      verify.textContent = verification.label;
      verify.onclick = verification.action;
      toast.querySelector(".al-host").replaceWith(verify);
      onReposition();
    } else if (twoPlans) {
      globalThis.AutoListerSharedUiCopy.mountSellerPlans(
        toast.querySelector(".al-host"),
        billingLocale,
        storeCheckout && topUp ? "packs" :
          openCheckout?.pendingInterval || (topUp || memberSubscription ? "once" : freeLimit ? "monthly" : "packs"),
        (id, mode, submit) => openPaywallOption(
          mode === "once"
            ? { tier: "credit_pack", checkoutType: "credit_pack", packId: id }
            : { tier: id, checkoutType: "subscription", interval: mode },
          submit,
        ),
        onReposition,
      );
      if (openCheckout) {
        const product = openCheckout.pendingPackId || openCheckout.pendingTier;
        Array.from(toast.querySelectorAll(".al-row")).find(row => row.value === product)?.click();
      }
      if (memberSubscription || openCheckout?.verifiedOwner) {
        const submit = toast.querySelector(".seller-submit");
        const pay = submit.onclick;
        // Even a real login only restores the selection. Require a separate
        // seller action before opening hosted payment.
        submit.onclick = event => {
          if (event.isTrusted && event.detail < 2 && !submit.disabled && !submit.hidden) return pay(event);
        };
      }
      if (guestCheckout) {
        checkoutField = document.createElement("iframe");
        checkoutField.className = "al-checkout-field";
        checkoutField.title = checkoutText("Checkout email");
        checkoutField.src = chrome.runtime.getURL("lib/checkout-field.html") + "#" + billingLocale;
        checkoutField.referrerPolicy = "no-referrer";
        window.addEventListener("message", fieldMessage);
        // Keep the extension-owned email frame separate from the page's
        // iframe handling. An empty srcdoc overrides even a valid src.
        const fieldHost = document.createElement("div");
        fieldHost.className = "al-checkout-host";
        const fieldRoot = fieldHost.attachShadow({ mode: "open" });
        checkoutField.style.cssText = "display:block;width:100%;height:100%;border:0;background:white";
        fieldRoot.append(checkoutField);
        toast.querySelector(".seller-submit").before(fieldHost);
        if (memberSubscription) {
          const submit = toast.querySelector(".seller-submit");
          // Keep the same protected document mounted across all three tabs.
          // The frame owns both credential inputs and both auth buttons.
          const sendMode = () => checkoutField.contentWindow?.postMessage({
            type:"AL_CHECKOUT_MODE", nonce:checkoutNonce, subscription:submit.hidden,
          },chrome.runtime.getURL("").slice(0,-1));
          checkoutField.addEventListener("load", sendMode);
          let registration;
          toast.querySelector(".al-offer").addEventListener("seller-selection", event => {
            const {id,mode} = event.detail || {};
            const subscription = ["monthly","annual"].includes(mode) && ["starter","pro"].includes(id);
            const blocked = subscription && pendingCheckout;
            checkoutNotice(blocked ? checkoutText("Finish your open checkout first.") : "");
            submit.hidden = subscription;
            fieldHost.classList.toggle("al-checkout-auth",subscription);
            fieldHost.inert = blocked;
            pendingGuestSubscription = subscription && !blocked ? {
              field:checkoutField, path:location.pathname, expires:Date.now()+15*60*1000,
              pendingTier:id, pendingInterval:mode, savedItems, previewRevision,
            } : null;
            if (pendingGuestSubscription && !registration)
              registration = sendMessage({type:"GUEST_CHECKOUT_FRAME", nonce:checkoutNonce});
            sendMode();
          });
        }
      }
      if (guestCheckout || topUp || openCheckout?.verifiedOwner) {
        checkoutError = document.createElement("div");
        checkoutError.setAttribute("role","alert");
        checkoutError.className = "al-checkout-error";
        checkoutError.hidden = true;
        if (guestCheckout || topUp) toast.querySelector(".al-benefits")?.remove();
        toast.querySelector(".seller-submit").before(checkoutError);
        onReposition();
      }
    }
    function selectBillingMode(mode) {
      billingTabs.forEach((tab) => {
        const selected = tab.dataset.paywallMode === mode;
        tab.setAttribute("aria-selected", String(selected));
        tab.tabIndex = selected ? 0 : -1;
      });
      optionButtons.forEach((button) => { button.hidden = button.dataset.paywallBilling !== mode; });
      toast.querySelector(".paywall-unit-note").textContent = mode === "monthly" ? billingCopy.qualifier : billingCopy.terms;
      const trust = toast.querySelector(".paywall-trust");
      if (trust) { trust.hidden = mode === "once"; }
      onReposition();
    }
    billingTabs.forEach((tab) => {
      tab.addEventListener("click", () => selectBillingMode(tab.dataset.paywallMode));
      tab.addEventListener("keydown", (event) => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === "Home" ? billingTabs[0] : event.key === "End" ? billingTabs[1] : billingTabs[tab.dataset.paywallMode === "monthly" ? 1 : 0];
        selectBillingMode(next.dataset.paywallMode);
        next.focus();
      });
    });

    async function openPaywallOption(option, triggerButton) {
      if (!option || triggerButton?.dataset.checkoutPending === "true" || triggerButton?.dataset.duplicate === "true") return;

      if (!option.checkoutType) {
        trackGrowthEvent("paywall_action_click", {
          action: "external_link",
          tier: option.tier || null,
        });
        window.open(option.actionUrl || actionUrl, "_blank", "noopener,noreferrer");
        return;
      }


      if (memberSubscription && option.checkoutType === "subscription") return;
      if (openCheckout?.verifiedOwner &&
          (pricingOwner !== openCheckout.verifiedOwner || pricingOwner !== batchAuthUserId)) return;
      const invalidEmail = checkoutText("Enter a valid email address.");
      if (guestCheckout && !fieldReady && !pendingCheckout) {
        checkoutNotice(invalidEmail, true);
        return;
      }
      if ((topUp || openCheckout?.verifiedOwner) && topUpWindow && !topUpWindow.popup.closed) {
        if (topUpWindow.selection !== JSON.stringify(option)) {
          checkoutNotice(checkoutText("Finish your open checkout first."));
          return;
        }
        topUpWindow.popup.focus();
        return;
      }
      const optionNameEl = triggerButton?.querySelector(".paywall-option-name");
      const previousOptionName = optionNameEl?.textContent || "";
      const checkoutWindow = window.open("about:blank", "_blank");
      if (triggerButton) {
        triggerButton.dataset.checkoutPending = "true";
        triggerButton.disabled = true;
      }
      optionButtons.forEach((button) => {
        if (button !== triggerButton) button.disabled = true;
      });
      if (actionBtn) actionBtn.disabled = true;
      if (optionNameEl) optionNameEl.textContent = billingCopy.openingCheckout;

      trackGrowthEvent("checkout_start", {
        source: "extension_paywall",
        tier: option.tier,
        checkoutType: option.checkoutType,
      });

      try {
        let checkoutUrl;
        if (guestCheckout || topUp) {
          const session = await sendMessage({type:"GUEST_CHECKOUT_START", ...option,
            ...(topUp ? (resumeBatchId ? {resumeBatchId} : {singleTopUp:true,expectedAccountId:pricingOwner})
              : savedItems ? {continuation:"batch"} : {})});
          if (!session?.ok || !session.url) {
            if (session?.error === "already_paid") {
              checkoutWindow?.close();
              await checkGuestCheckout();
              return;
            }
            if (topUp) {
              checkoutWindow?.close();
              checkoutNotice(session?.error === "checkout_pending"
                ? checkoutText("Finish your open checkout first.")
                : session?.error === "purchase_exists" || session?.error === "subscription_conflict"
                ? checkoutText("Check your last payment before paying again.")
                : resumeBatchId ? checkoutText("Checkout unavailable. Your batch is saved.") : billingCopy.checkoutError);
              void checkGuestCheckout();
              return;
            }
            if (session?.error === "email_required" || session?.error === "purchase_exists") {
              checkoutWindow?.close();
              if (session.error === "purchase_exists" && triggerButton) {
                triggerButton.dataset.duplicate = "true";
                // The shared pricing control unlocks all buttons when its
                // handler settles. Keep Pay unavailable for the same address.
                setTimeout(() => {
                  if (triggerButton.dataset.duplicate === "true") triggerButton.disabled = true;
                }, 0);
              }
              checkoutNotice(session.error === "email_required" ? invalidEmail :
                checkoutText("Check your open checkout or sign in to restore a purchase."), session.error === "email_required");
              return;
            }
            throw Error(session?.error === "checkout_pending"
              ? checkoutText("Finish your open checkout first.")
              : checkoutText("Checkout is unavailable. Your items are still here."));
          }
          checkoutUrl = session.url;
          if (topUp && checkoutWindow) {
            topUpWindow = { popup:checkoutWindow, selection:JSON.stringify(option) };
            checkoutNotice("");
          }
          watchGuestCheckout();
        } else {
          checkoutUrl = await createCheckoutForPaywall(option, "extension_paywall", null, pricingOwner || null,
            resumeBatchId, openCheckout?.verifiedOwner && openCheckout.previewRevision);
          if (openCheckout?.verifiedOwner && checkoutWindow) {
            topUpWindow = { popup:checkoutWindow, selection:JSON.stringify(option) };
            checkoutNotice("");
          }
        }
        if (rescueOfferCopyKey) {
          limitOfferPaywallCheckoutStarted = true;
          clearLimitFollowupRescueTimer();
        }
        trackGrowthEvent("checkout_opened", {
          source: "extension_paywall",
          tier: option.tier,
          checkoutType: option.checkoutType,
        });
        if (checkoutWindow) {
          checkoutWindow.location.href = checkoutUrl;
        } else {
          window.open(checkoutUrl, "_blank", "noopener,noreferrer");
        }
      } catch (error) {
        if (checkoutWindow) checkoutWindow.close();
        console.error("Paywall checkout error:", error);
        if (rescueOfferCopyKey && !limitOfferPaywallCheckoutStarted) {
          scheduleLimitFollowupRescueCheck("checkout_failed", rescueOfferCopyKey);
        }
        clearPaywallPositioning();
        trackGrowthEvent("checkout_failed", {
          source: "extension_paywall",
          tier: option.tier,
          checkoutType: option.checkoutType,
          reason: error.reason || null,
          status: error.status || null,
          message: error.message || "Unable to open the payment page.",
        });
        showToast(
          (guestCheckout || billingLocale === "en" ? error.message : "") || billingCopy.checkoutError,
          "error",
        );
      } finally {
        if (triggerButton) {
          delete triggerButton.dataset.checkoutPending;
          triggerButton.disabled = false;
        }
        optionButtons.forEach((button) => {
          const optionIndex = Number(button.dataset.paywallOptionIndex);
          const buttonOption = options[optionIndex];
          button.disabled = buttonOption?.selectable === false || button.dataset.pricePending === "true";
        });
        if (actionBtn) actionBtn.disabled = false;

        if (optionNameEl) optionNameEl.textContent = previousOptionName;
      }
    }

    optionButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const optionIndex = Number(button.dataset.paywallOptionIndex);
        const option = options[optionIndex];
        trackGrowthEvent("paywall_option_select", {
          tier: option?.tier || null,
          checkoutType: option?.checkoutType || null,
        });
        openPaywallOption(option, button);
      });
    });

    if (actionBtn) {
      actionBtn.addEventListener("click", async () => {
        if (actionBtn.dataset.checkoutPending === "true") return;

        if (!actionUrl) {
          showToast(billingCopy.checkoutError, "error");
          return;
        }

        if (!options.length) {
          trackGrowthEvent("paywall_action_click", {
            action: "external_link",
            tier: null,
          });
          window.open(actionUrl, "_blank", "noopener,noreferrer");
          return;
        }
      });
    }

    toast.offsetHeight;
    toast.classList.add("visible");
    if (twoPlans) heading.focus({preventScroll:true});

    if (window.quickvintToastTimeout)
      clearTimeout(window.quickvintToastTimeout);
  }

  function resolveListingLanguagePreferences(storage = {}) {
    return languageDefaults.resolveListingLanguagePreferences(storage);
  }

  function listingText(key, params, locale) {
    return globalThis.AutoListerListingCopy?.text(key, params, locale) ||
      key.replace(/\{(\w+)\}/g, (token, name) => params?.[name] ?? token);
  }

  function resolveLanguageProfile(storage = {}) {
    return languageDefaults.resolveLanguageProfile(storage);
  }

  function getLimitFollowupCopy(
    languageCode,
    copyKey = FREE_LIMIT_OFFER_COPY_KEY,
  ) {
    const supportedLanguage =
      languageDefaults.getSupportedLanguageCode(languageCode) || "en";
    const baseCopy = LIMIT_FOLLOWUP_COPY[supportedLanguage] || LIMIT_FOLLOWUP_COPY.en;
    const overrideCopy =
      LIMIT_FOLLOWUP_COPY_OVERRIDES[copyKey]?.[supportedLanguage] ||
      LIMIT_FOLLOWUP_COPY_OVERRIDES[copyKey]?.en ||
      null;
    const mergedCopy = overrideCopy ? { ...baseCopy, ...overrideCopy } : baseCopy;
    if (copyKey !== STARTER_DAILY_LIMIT_OFFER_COPY_KEY) return mergedCopy;
    return {
      ...mergedCopy,
      body:
        "Your limit resets tomorrow. Monthly Pro includes 250 credits.",
      discount: "Pro: 250 credits/month",
      offerSub: "For regular listing days",
      primary: "Upgrade to Pro",
      secondary: "Wait until tomorrow",
      noAccount: "Monthly credits for listings and photos",
      stripe: "Secure Stripe checkout. Cancel anytime.",
    };
  }

  function getDescriptionFooterCopy(languageCode) {
    const supportedLanguage =
      languageDefaults.getSupportedLanguageCode(languageCode) || "en";
    return { ...(DESCRIPTION_FOOTER_COPY[supportedLanguage] || DESCRIPTION_FOOTER_COPY.en), ...globalThis.AutoListerSharedUiCopy.project({ cancel: "action.cancel", placeholder: "listing.sellerNotePlaceholder" }, supportedLanguage) };
  }

  async function phoneUploadTitle() {
    const storage = await chrome.storage.local.get([
      "selectedLanguage", "selectedTitleLanguage", "selectedDescriptionLanguage",
      LANGUAGE_PREFERENCE_TOUCHED_KEY,
    ]).catch(() => ({}));
    const locale = languageDefaults.getSupportedLanguageCode(storage.selectedLanguage) ||
      resolveLanguageProfile(storage).uiLanguageCode;
    return PHONE_UPLOAD_TITLE[locale] || PHONE_UPLOAD_TITLE.en;
  }

  async function resolvePreferredUiLanguageContext(
    copyKey = FREE_LIMIT_OFFER_COPY_KEY,
  ) {
    try {
      const storage = await chrome.storage.local.get([
        "selectedLanguage",
        "selectedTitleLanguage",
        "selectedDescriptionLanguage",
        LANGUAGE_PREFERENCE_TOUCHED_KEY,
      ]);
      const languageProfile = resolveLanguageProfile(storage);
      return {
        languageCode: languageProfile.uiLanguageCode,
        languageSource: languageProfile.uiLanguageSource,
        copy: getLimitFollowupCopy(languageProfile.uiLanguageCode, copyKey),
        hasExplicitLanguagePreference:
          languageProfile.hasExplicitLanguagePreference,
      };
    } catch (error) {
      return {
        languageCode: "en",
        copy: getLimitFollowupCopy("en", copyKey),
        hasExplicitLanguagePreference: false,
      };
    }
  }

  function markInlineLanguageHintDone() {
    document
      .querySelectorAll(".quickvint-lang-field.quickvint-lang-hint")
      .forEach((field) => field.classList.remove("quickvint-lang-hint"));
    chrome.storage.local.set({ [INLINE_LANGUAGE_HINT_DONE_KEY]: true });
  }

  async function getPricingUrl() {
    return new Promise((resolve) => {
      chrome.storage.local.get(["supabaseSession", "userProfile"], (data) => {
        const user = data.supabaseSession?.user;
        const profile = data.userProfile;

        try {
          const userData = {
            source: "extension",
            signed_in: !!user,
            plan: profile?.subscription_tier || "free",
            subscription_status: profile?.subscription_status || "free",
            email: user?.email || "",
            timestamp: Date.now(),
          };
          // Simple base64 encode
          const token = btoa(JSON.stringify(userData));
          resolve(`${API_BASE}/pricing?token=${token}`);
        } catch (e) {
          console.error("Error building pricing URL:", e);
          resolve(`${API_BASE}/pricing`);
        }
      });
    });
  }

  function normalizeTier(tier) {
    const map = {
      unlimited_monthly: "starter",
      unlimited_annual: "starter",
      starter: "starter",
      pro: "pro",
      business: "business",
      free: "free",
    };

    return map[tier] || "free";
  }

  function isFreeProfile(profile) {
    const tier = normalizeTier(profile?.subscription_tier);
    return profile?.subscription_status !== "active" || tier === "free";
  }

  function hasLocalFreeLimitReached(profile, usage = null) {
    const freeLifetimeUsed = Number(
      usage?.freeLifetimeUsed ?? profile?.free_lifetime_generations_used ?? 0,
    );
    const packCredits = Number(
      usage?.packCredits ?? profile?.pack_credits ?? 0,
    );

    return (
      isFreeProfile(profile) &&
      // This return offer explicitly refers to five used listings.
      freeLifetimeUsed >= 5 &&
      packCredits <= 0
    );
  }

  function hasLocalStarterDailyLimitReached(profile, usage = null) {
    const tier = normalizeTier(usage?.tier || profile?.subscription_tier);
    const isActive = profile?.subscription_status === "active";
    if (!isActive || tier !== "starter") return false;

    const limits = usage?.limits || PLAN_LIMITS.starter;
    const dailyLimit = Number(limits?.daily || PLAN_LIMITS.starter.daily);
    const monthlyLimit = Number(limits?.monthly || PLAN_LIMITS.starter.monthly);
    const dailyUsed = Number(usage?.daily || 0);
    const monthlyUsed = Number(
      usage?.monthly ?? profile?.api_calls_this_month ?? 0,
    );
    const packCredits = Number(
      usage?.packCredits ?? profile?.pack_credits ?? 0,
    );

    return (
      dailyLimit > 0 &&
      monthlyLimit > 0 &&
      dailyUsed >= dailyLimit &&
      monthlyUsed < monthlyLimit &&
      packCredits <= 0
    );
  }

  async function getCurrentUserUsageSnapshot() {
    let usage = null;
    try {
      const response = await sendMessage({ type: "GET_USER_USAGE_COUNT" });
      if (response && typeof response === "object") {
        usage = { ...response, fetchedAt: Date.now() };
        await chrome.storage.local.set({
          [USER_USAGE_SNAPSHOT_STORAGE_KEY]: usage,
        });
      }
    } catch (error) {
      usage = null;
    }

    if (usage) return usage;

    const stored = await chrome.storage.local.get(USER_USAGE_SNAPSHOT_STORAGE_KEY);
    return stored[USER_USAGE_SNAPSHOT_STORAGE_KEY] || null;
  }

  function canUseEmojiSetting(profile) {
    const tier = normalizeTier(profile?.subscription_tier);
    if (profile?.subscription_status !== "active" || tier === "free") {
      return true;
    }
    return tier === "starter" || tier === "pro" || tier === "business";
  }

  function canUseDescriptionFooterSetting(profile) {
    const tier = normalizeTier(profile?.subscription_tier);
    if (profile?.subscription_status !== "active" || tier === "free") {
      return true;
    }
    return tier === "starter" || tier === "pro" || tier === "business";
  }

  function validateDescriptionFooterText(value) {
    const text = typeof value === "string" ? value : "";
    if (text.length > DESCRIPTION_FOOTER_MAX_LENGTH) {
      return {
        ok: false,
        error: `Saved note must be ${DESCRIPTION_FOOTER_MAX_LENGTH} characters or less.`,
      };
    }

    const hasLink =
      /\b(?:https?:\/\/|www\.|[a-z0-9-]+\.(?:com|net|org|co|io|app|fr|de|nl|it|es|pl|pt|be|uk|co\.uk)\b)/i.test(
        text,
      );
    const hasEmail = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(text);
    const hasPhone = /(?:\+|00)?\d[\d\s().-]{7,}\d/.test(text);

    if (hasLink || hasEmail || hasPhone) {
      return {
        ok: false,
        error: "Saved note cannot include links, email addresses, or phone numbers.",
      };
    }

    return { ok: true, text };
  }

  function getProfileUserId() {
    return new Promise((resolve) => {
      chrome.storage.local.get(["supabaseSession"], ({ supabaseSession }) => {
        resolve(
          supabaseSession?.user?.id ||
            supabaseSession?.user?.email ||
            "anonymous",
        );
      });
    });
  }

  async function getPerUserStorageKey(prefix, suffix = "") {
    const userId = await getProfileUserId();
    return suffix ? `${prefix}:${userId}:${suffix}` : `${prefix}:${userId}`;
  }

  async function isOfferLocallyDismissed(offer) {
    if (!offer?.campaignKey) return true;
    const key = await getPerUserStorageKey(
      OFFER_DISMISSED_KEY_PREFIX,
      offer.campaignKey,
    );
    const result = await chrome.storage.local.get(key);
    return Boolean(result[key]);
  }

  async function dismissOfferLocally(offer) {
    if (!offer?.campaignKey) return;
    const key = await getPerUserStorageKey(
      OFFER_DISMISSED_KEY_PREFIX,
      offer.campaignKey,
    );
    await chrome.storage.local.set({ [key]: Date.now() });
  }

  async function wasOfferShownRecently(offer) {
    if (!offer?.campaignKey) return true;
    const key = await getPerUserStorageKey(
      OFFER_LAST_SHOWN_KEY_PREFIX,
      offer.campaignKey,
    );
    const result = await chrome.storage.local.get(key);
    const lastShownAt = Number(result[key] || 0);
    return lastShownAt > 0 && Date.now() - lastShownAt < OFFER_SHOW_COOLDOWN_MS;
  }

  async function markOfferShownLocally(offer) {
    if (!offer?.campaignKey) return;
    const key = await getPerUserStorageKey(
      OFFER_LAST_SHOWN_KEY_PREFIX,
      offer.campaignKey,
    );
    await chrome.storage.local.set({ [key]: Date.now() });
  }

  async function hasLimitPaywallBeenSeenLocally(copyKey) {
    const campaignKey = getOfferCampaignKey(copyKey);
    const key = await getPerUserStorageKey(
      LIMIT_PAYWALL_SEEN_KEY_PREFIX,
      campaignKey,
    );
    const result = await chrome.storage.local.get(key);
    return Boolean(result[key]);
  }

  async function markLimitPaywallSeenLocally(copyKey) {
    const campaignKey = getOfferCampaignKey(copyKey);
    const key = await getPerUserStorageKey(
      LIMIT_PAYWALL_SEEN_KEY_PREFIX,
      campaignKey,
    );
    await chrome.storage.local.set({ [key]: Date.now() });
  }

  function formatPlanLimitSummary(plan) {
    const daily = plan.daily === null ? "no daily limit" : `${plan.daily}/day`;
    return `${daily} · ${plan.monthly}/month`;
  }

  function planOption(
    tier,
    { badge = "", featured = false, muted = false, selectable = true } = {},
  ) {
    const plan = PLAN_LIMITS[tier];
    const displayBadge = tier === "pro" ? "Most popular" : badge;
    return {
      tier,
      name: plan.name,
      price: plan.price,
      limits: formatPlanLimitSummary(plan),
      actionText: `Upgrade to ${plan.name}`,
      checkoutType: "subscription",
      badge: displayBadge,
      featured,
      muted,
      selectable,
    };
  }

  function creditPackOption({ badge = "", featured = false } = {}) {
    return {
      tier: "credit_pack",
      name: CREDIT_PACK.name,
      price: CREDIT_PACK.price,
      limits: CREDIT_PACK.limits,
      actionText: "Buy one-time credits",
      checkoutType: "credit_pack",
      badge,
      featured,
    };
  }

  function tailoredLimitsOption({ badge = "", featured = false } = {}) {
    return {
      name: "Tailored limits",
      price: SUPPORT_EMAIL,
      limits: "For higher volume",
      actionText: "Contact us",
      actionUrl: TAILORED_LIMITS_CONTACT_URL,
      badge,
      featured,
    };
  }

  function showAccountPausedPaywall(pricingUrl) {
    showLimitPaywall({
      title: globalThis.AutoListerSharedUiCopy.get("paywall.pausedTitle", "en"),
      message:
        globalThis.AutoListerSharedUiCopy.get("paywall.pausedMessage", "en"),
      options: [
        planOption("starter", { featured: true }),
        planOption("pro"),
        planOption("business"),
        creditPackOption({ badge: "One-time purchase" }),
      ],
      trustNote: globalThis.AutoListerSharedUiCopy.get("paywall.pausedTrust", "en"),
      actionText: "Upgrade to Starter",
      actionUrl: pricingUrl,
      secondaryActionText: "Contact support",
      secondaryActionUrl: ACCOUNT_REVIEW_CONTACT_URL,
      limitCode: "account_paused",
      currentTier: "free",
    });
  }

  async function createCheckoutForPaywall(option, source = "extension_paywall", offerToken, expectedAccountId, resumeBatchId, previewRevision) {
    const response = await sendMessage({
      type: "CREATE_CHECKOUT",
      ...(resumeBatchId ? {resumeBatchId} : {}),
      ...(previewRevision ? {previewRevision} : {}),
      checkoutType: option.checkoutType,
      tier: option.tier,
      source,
      ...(option.packId ? { packId: option.packId } : {}),
      ...(option.interval ? {interval:option.interval}:{}),
      ...(offerToken ? {offerToken} : {}),
      ...(expectedAccountId ? {expectedAccountId} : {}),
    });
    if (!response?.ok || !response.url) {
      const error = new Error(
        response?.error || "Unable to open the payment page.",
      );
      error.reason = response?.reason || null;
      error.status = response?.status || null;
      throw error;
    }
    return response.url;
  }

  function buildLimitMessage(limitData = {}) {
    const code = limitData.code;
    const currentTier = normalizeTier(limitData.currentTier);
    const nextTier = limitData.nextTier ? normalizeTier(limitData.nextTier) : null;
    const nextPlan = nextTier ? PLAN_LIMITS[nextTier] : null;
    if (code === "burst_limit") {
      return {
        message: "Too many requests at once. Please wait a moment and try again.",
        actionText: null,
        paywall: false,
      };
    }

    if (code === "service_unavailable") {
      return {
        message: limitData.error || "Service temporarily unavailable. Please try again later.",
        actionText: null,
        paywall: false,
      };
    }

    if (code === "auth_required") {
      return {
        message: limitData.error || listingText("Please sign in again before generating."),
        actionText: null,
        paywall: false,
      };
    }

    if (code === "account_paused") {
      return {
        title: "Account paused",
        message: "This account appears linked to another free trial.",
        actionText: "View paid options",
        secondaryActionText: "Contact support",
        secondaryActionUrl: ACCOUNT_REVIEW_CONTACT_URL,
        paywall: false,
      };
    }

    if (code === "free_lifetime_limit") {
      return {
        title: "Your free listing is used",
        message: "Choose a plan or buy one-time credits to continue.",
        options: [
          planOption("starter", { featured: true }),
          planOption("pro"),
          planOption("business"),
          creditPackOption({ badge: "No commitment" }),
        ],
        trustNote: "Secure checkout by Stripe. Cancel anytime.",
        actionText: "Upgrade to Starter",
        secondaryActionText: "Compare all plans",
        paywall: true,
      };
    }

    if (currentTier === "business") {
      return {
        title: "Limit reached",
        message:
          code === "monthly_limit" || code === "daily_limit"
            ? "Your listing stays here. Add credits without changing plan."
            : limitData.error || "Usage limit reached.",
        options:
          code === "monthly_limit" || code === "daily_limit"
            ? [
                creditPackOption({ badge: "One-time", featured: true }),
                tailoredLimitsOption(),
              ]
            : [],
        trustNote:
          code === "monthly_limit" || code === "daily_limit"
            ? "Secure checkout by Stripe. One-time purchase."
            : "",
        actionText:
          code === "monthly_limit" || code === "daily_limit"
            ? "Buy one-time credits"
            : null,
        secondaryActionText:
          code === "monthly_limit" || code === "daily_limit"
            ? null
            : null,
        paywall: code === "monthly_limit" || code === "daily_limit",
      };
    }

    if (nextPlan && (code === "daily_limit" || code === "monthly_limit")) {
      const titleText =
        code === "monthly_limit" ? "Monthly limit reached" : "Daily limit reached";
      const nextTierOptions =
        currentTier === "starter"
          ? [
              planOption("pro", { featured: true }),
              planOption("business"),
              creditPackOption({ badge: "One-time" }),
            ]
          : currentTier === "pro"
            ? [
                planOption("business", { badge: "Recommended", featured: true }),
                creditPackOption({ badge: "One-time" }),
              ]
            : [planOption(nextTier, { badge: "Recommended", featured: true })];

      return {
        title: titleText,
        message: "Your listing stays here. Upgrade or top up to continue.",
        options: nextTierOptions,
        trustNote: "Secure checkout by Stripe. Cancel anytime.",
        actionText: `Upgrade to ${nextPlan.name}`,
        secondaryActionText: "Compare all plans",
        paywall: true,
      };
    }

    return {
      message:
        limitData.error ||
        "Could not verify availability. Please try again.",
      actionText: null,
      paywall: false,
    };
  }

  async function sendMessage(message) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(message, resolve);
    });
  }

  function stopTabJobHeartbeat() {
    const state = activeTabJobHeartbeat;
    if (!state) return;
    clearInterval(state.timer);
    window.removeEventListener("pagehide", state.pagehide);
    window.removeEventListener("focus", state.focus);
    document.removeEventListener("visibilitychange", state.visibilitychange);
    activeTabJobHeartbeat = null;
  }

  function startTabJobHeartbeat(kind, onGone) {
    stopTabJobHeartbeat();
    const state = {
      kind,
      batchId: kind === "batch" ? batchProgressContext.batchId : null,
      timer: null,
      checking: false,
      pagehide: stopTabJobHeartbeat,
      focus: null,
      visibilitychange: null,
    };
    const heartbeat = async () => {
      if (state.checking) return;
      state.checking = true;
      const response = await sendMessage({
        type: "QUICKVINT_TAB_JOB_HEARTBEAT",
        kind,
        ...(state.batchId ? { batchId: state.batchId } : {}),
      });
      state.checking = false;
      if (activeTabJobHeartbeat !== state || response?.active) return;
      if (kind === "batch" && (state.batchId !== batchProgressContext.batchId ||
          (document.getElementById(BATCH_MODAL_ID) && !batchProgressStatus))) {
        stopTabJobHeartbeat();
        return;
      }
      stopTabJobHeartbeat();
      if (response?.completion?.ownerId === batchAuthUserId && response.completion.batchId === state.batchId) {
        handleBatchProgress(response.completion);
        return;
      }
      onGone(
        response?.error || "The background job stopped unexpectedly.",
        response?.recovery || null,
      );
    };
    state.focus = heartbeat;
    state.visibilitychange = () => {
      if (document.visibilityState === "visible") heartbeat();
    };
    state.timer = setInterval(heartbeat, TAB_JOB_HEARTBEAT_MS);
    window.addEventListener("pagehide", state.pagehide, { once: true });
    window.addEventListener("focus", state.focus);
    document.addEventListener("visibilitychange", state.visibilitychange);
    activeTabJobHeartbeat = state;
    heartbeat();
  }

  function shouldWarnBeforeLeavingListing() {
    return Boolean(
      document.getElementById(MODAL_ID) || document.getElementById(BATCH_MODAL_ID),
    );
  }

  window.addEventListener("beforeunload", (event) => {
    if (!shouldWarnBeforeLeavingListing()) return;
    event.preventDefault();
    event.returnValue = true;
    return true;
  });

  function shouldOpenSignInInTab() {
    return (
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (window.KAGI && navigator.maxTouchPoints > 0)
    );
  }

  async function openSignInPopup(source, context = {}) {
    const eventContext = {
      source,
      path: window.location.pathname,
      ...context,
    };

    if (shouldOpenSignInInTab()) {
      return openSignInTabFallback(eventContext);
    }

    try {
      const response = await new Promise((resolve) => {
        chrome.runtime.sendMessage({ type: "OPEN_POPUP" }, (result) => {
          const lastError = chrome.runtime.lastError;
          if (lastError) {
            resolve({
              ok: false,
              error: lastError.message || "Unable to open extension popup.",
            });
            return;
          }
          resolve(result || { ok: true });
        });
      });

      if (response?.ok === false) {
        throw new Error(response.error || "Unable to open extension popup.");
      }

      trackGrowthEvent("signin_popup_opened", eventContext);
      return true;
    } catch (error) {
      const message = error?.message || "Unable to open extension popup.";
      trackGrowthEvent("signin_popup_failed", {
        ...eventContext,
        message,
      });
      return openSignInTabFallback(eventContext);
    }
  }

  async function openSignInTabFallback(eventContext) {
    try {
      const response = await new Promise((resolve) => {
        chrome.runtime.sendMessage({ type: "OPEN_AUTH_TAB" }, (result) => {
          const lastError = chrome.runtime.lastError;
          if (lastError) {
            resolve({
              ok: false,
              error: lastError.message || "Unable to open AutoLister sign-in.",
            });
            return;
          }
          resolve(result || { ok: true });
        });
      });

      if (response?.ok === false) {
        throw new Error(response.error || "Unable to open AutoLister sign-in.");
      }

      trackGrowthEvent("signin_auth_tab_opened", eventContext);
      return true;
    } catch (error) {
      trackGrowthEvent("signin_auth_tab_failed", {
        ...eventContext,
        message: error?.message || "Unable to open AutoLister sign-in.",
      });
      showToast(
        listingText("Open AutoLister from the browser toolbar to sign in."),
        "info",
        null,
        false,
      );
      return false;
    }
  }

  function isExtensionContextInvalidatedError(error) {
    return /Extension context invalidated/i.test(error?.message || String(error || ""));
  }

  function stopPreferenceSyncTimers() {
    if (descriptionLengthSyncTimer) {
      window.clearInterval(descriptionLengthSyncTimer);
      descriptionLengthSyncTimer = null;
    }
    if (hashtagsToggleSyncTimer) {
      window.clearInterval(hashtagsToggleSyncTimer);
      hashtagsToggleSyncTimer = null;
    }
    if (descriptionFooterSyncTimer) {
      window.clearInterval(descriptionFooterSyncTimer);
      descriptionFooterSyncTimer = null;
    }
    if (emojiToggleSyncTimer) {
      window.clearInterval(emojiToggleSyncTimer);
      emojiToggleSyncTimer = null;
    }
  }

  function handleExtensionContextInvalidated(error) {
    if (!isExtensionContextInvalidatedError(error)) return false;
    extensionContextInvalidated = true;
    stopPreferenceSyncTimers();
    return true;
  }

  async function claimGenerationOffer(offer) {
    const { access_token } = await sendMessage({ type: "GET_ACCESS_TOKEN" });
    if (!access_token) {
      throw new Error(listingText("Your session has expired. Please sign in again via the extension."));
    }

    const response = await fetch(`${API_BASE}/api/user/generation-offers/claim`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${access_token}`,
      },
      body: JSON.stringify({ offerId: offer.id }),
    });
    const payload = await response.json().catch(() => ({}));

    if (!response.ok || !payload?.ok) {
      throw new Error(payload?.error || "Could not add this free generation.");
    }

    return payload;
  }

  async function dismissGenerationOffer(offer) {
    const { access_token } = await sendMessage({ type: "GET_ACCESS_TOKEN" });
    if (!access_token) return null;

    const response = await fetch(`${API_BASE}/api/user/generation-offers/dismiss`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${access_token}`,
      },
      body: JSON.stringify({ offerId: offer.id }),
    });

    return response.json().catch(() => null);
  }

  /**
   * Compresses and resizes an image to reduce token usage for AI processing.
   * @param {string} imageUrl - The original image URL
   * @param {number} maxDimension - Maximum width or height (default: 1280)
   * @param {number} quality - JPEG quality 0-1 (default: 0.8)
   * @returns {Promise<string>} Base64 encoded compressed image
   */
  function getImageUrlKind(url) {
    if (/^data:/i.test(url)) return "data_url";
    if (/^blob:/i.test(url)) return "blob_url";
    if (/^https?:\/\//i.test(url)) return "remote_url";
    return "unknown";
  }

  function getApproxDataUrlBytes(dataUrl) {
    const commaIndex = dataUrl.indexOf(",");
    if (commaIndex === -1) return null;
    const base64 = dataUrl.slice(commaIndex + 1);
    return Math.floor((base64.length * 3) / 4);
  }

  function getSafeImageUrlForMetadata(url) {
    if (!/^https?:\/\//i.test(url)) return null;
    try {
      const parsed = new URL(url);
      return `${parsed.origin}${parsed.pathname}`;
    } catch {
      return null;
    }
  }

  function parseSrcsetCandidates(srcset) {
    if (!srcset || typeof srcset !== "string") return [];
    return srcset
      .split(",")
      .map((candidate) => {
        const parts = candidate.trim().split(/\s+/);
        const url = parts[0];
        const descriptor = parts[1] || "";
        const widthMatch = descriptor.match(/^(\d+)w$/);
        const densityMatch = descriptor.match(/^(\d+(?:\.\d+)?)x$/);
        const rank = widthMatch
          ? Number(widthMatch[1])
          : densityMatch
            ? Number(densityMatch[1]) * 1000
            : 0;
        return url ? { url, rank } : null;
      })
      .filter(Boolean)
      .sort((a, b) => b.rank - a.rank);
  }

  function getBestImageSource(img) {
    const currentUrl = img.currentSrc || img.src || img.getAttribute("src") || "";
    const srcsetCandidates = parseSrcsetCandidates(
      img.getAttribute("srcset") || img.srcset || "",
    );
    const bestSrcset = srcsetCandidates[0]?.url || "";
    const url = bestSrcset || currentUrl;

    return {
      url,
      sourceSelection: bestSrcset && bestSrcset !== currentUrl ? "srcset_best" : "current_src",
      currentUrl,
      bestSrcsetUrl: bestSrcset,
    };
  }

  function revokeCapturedPromptUpload(reason = "replace") {
    if (!capturedPromptUpload) return;
    capturedPromptUpload.nativeUpload?.close();
    capturedPromptUpload.manualStorage?.controller.abort();
    cleanupCapturedPromptUploadStorage(capturedPromptUpload, reason);
    capturedPromptUpload.files.forEach((entry) => {
      if (entry.objectUrl) {
        URL.revokeObjectURL(entry.objectUrl);
      }
    });
    capturedPromptUpload = null;
    if (reason !== "replace") {
      console.debug(`AutoLister AI: cleared captured prompt upload (${reason}).`);
    }
  }

  function cleanupCapturedPromptUploadStorage(upload, reason) {
    if (
      !upload ||
      !upload.manualStorage ||
      !upload.manualStorage.sessionId ||
      upload.storageCleanupRequested
    ) {
      return;
    }
    upload.storageCleanupRequested = true;
    const cleanup = () => fetch(
      `${PHONE_UPLOAD_API}?action=cleanup&sessionId=${encodeURIComponent(
        upload.manualStorage.sessionId,
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
        keepalive: true,
      },
    ).catch(() => {});
    // Let acknowledged legacy POSTs finish before deleting their object paths.
    // On unload the keepalive must be submitted while this document is alive.
    if (reason === "pagehide" || !upload.manualStorage.pending.size) cleanup();
    else Promise.allSettled([...upload.manualStorage.pending]).then(cleanup);
  }

  function buildCapturedUploadFileMetadata(file, index, source) {
    return {
      index: index + 1,
      captureSource: source,
      fileName: file?.name || null,
      fileType: file?.type || null,
      fileSizeBytes: typeof file?.size === "number" ? file.size : null,
      fileLastModified:
        typeof file?.lastModified === "number" ? file.lastModified : null,
      promptSourceKind: "captured_file_object_url",
    };
  }

  function registerPromptUploadFiles(
    files,
    source,
    { append = false, generateUrls = [], storageSessionId = null } = {},
  ) {
    const fileList = Array.from(files || []).filter(Boolean);
    if (!fileList.length) return null;
    document.querySelector("#quickvint-batch-tab-status [data-restore]")?.closest("#quickvint-batch-tab-status")?.remove();
    originalPhotoRevision++;
    batchPhotoAliases = null;
    listingPhotoController?.newOriginalUpload();
    if (!append && source !== "phone_upload_single") resetBackChoice();
    try{sessionStorage.setItem('autolisterOriginalPhotoRevision',String(originalPhotoRevision));}catch{}

    let existingUpload = append ? getActiveCapturedPromptUpload() : null;
    const existingFiles =
      existingUpload && existingUpload.currentSetTrusted !== false
        ? existingUpload.files
        : [];
    if (!existingFiles.length) {
      revokeCapturedPromptUpload("replace");
      existingUpload = null;
    }

    const capturedAt = Date.now();
    // Storage paths remain stable when Vinted removes or reorders a photo.
    const manualStorage = existingUpload?.manualStorage ||
      (source === "manual_file_input" ? { nextOrder: 0, controller: new AbortController(), pending: new Set() } : null);
    const newFiles = fileList.map((file, index) => ({
      objectUrl: URL.createObjectURL(file), originalFile: file,
      ...(source === "manual_file_input" ? { storageOrder: manualStorage.nextOrder++ } : {}),
      generateUrl:
        typeof generateUrls[index] === "string" && generateUrls[index]
          ? generateUrls[index]
          : null,
      metadata: buildCapturedUploadFileMetadata(
        file,
        existingFiles.length + index,
        source,
      ),
    }));

    capturedPromptUpload = Object.assign(existingUpload || {}, {
      manualStorage,
      pathname: location.pathname,
      ownerId: batchAuthUserId,
      form: document.querySelector(SELECTORS.fileInput)?.closest("form") || document.querySelector(SELECTORS.mediaGrid),
      source:
        existingUpload && existingUpload.source !== source
          ? "mixed_upload_sources"
          : source,
      capturedAt,
      storageSessionId: existingUpload?.storageSessionId || storageSessionId || null,
      storageSessionIds: [
        ...new Set(
          [
            ...(Array.isArray(existingUpload?.storageSessionIds)
              ? existingUpload.storageSessionIds
              : existingUpload?.storageSessionId
                ? [existingUpload.storageSessionId]
                : []),
            storageSessionId,
          ].filter(Boolean),
        ),
      ],
      orderTrusted: existingUpload?.orderTrusted !== false,
      currentSetTrusted: true,
      serverComplete:
        source === "phone_upload_single" &&
        lastPhoneUploadState?.complete === true,
      files: [...existingFiles, ...newFiles],
    });

    return { upload: capturedPromptUpload, entries: newFiles };
  }

  function invalidateCapturedPromptUploadGenerationUrls(sessionId, reason) {
    const capturedUpload = getActiveCapturedPromptUpload();
    if (
      !capturedUpload ||
      !sessionId ||
      !(
        capturedUpload.storageSessionId === sessionId ||
        capturedUpload.storageSessionIds?.includes(sessionId)
      ) ||
      capturedUpload.source !== "phone_upload_single"
    ) {
      return;
    }

    capturedUpload.files.forEach((entry) => {
      entry.generateUrl = null;
    });
    capturedUpload.storageSessionIds = (capturedUpload.storageSessionIds || []).filter((id) => id !== sessionId);
    if (capturedUpload.storageSessionId === sessionId) capturedUpload.storageSessionId = null;
    capturedUpload.generationUrlsInvalidatedReason = reason || "session_finished";
  }

  function clearCapturedPromptUploadGenerationUrls(reason) {
    const capturedUpload = getActiveCapturedPromptUpload();
    if (!capturedUpload?.files?.length) return false;
    const hadGenerationUrls = capturedUpload.files.some((entry) => entry.generateUrl);
    capturedUpload.files.forEach((entry) => {
      entry.generateUrl = null;
      entry.generationUrlInvalidated = true;
    });
    capturedUpload.generationUrlsInvalidatedReason = reason || "fallback_to_local";
    return hadGenerationUrls;
  }

  function finishCapturedPromptUploadPhoneSessions() {
    const capturedUpload = getActiveCapturedPromptUpload();
    const sessionIds = [
      ...new Set(
        [
          ...(Array.isArray(capturedUpload?.storageSessionIds)
            ? capturedUpload.storageSessionIds
            : []),
          capturedUpload?.storageSessionId,
          activePhoneUploadSessionId,
        ].filter(Boolean),
      ),
    ];
    sessionIds.forEach((sessionId) => finishPhoneUploadSession(sessionId));
  }

  function isCapturedStoragePayload(metadata) {
    return (
      metadata?.generationPayloadSource === "phone_upload_storage_url" ||
      metadata?.generationPayloadSource === "manual_upload_storage_url"
    );
  }

  function shouldRetryGenerateWithLocalCapturedImages(status, errorMessage, metadata) {
    if (status !== 400) return false;
    if (!Array.isArray(metadata) || !metadata.some(isCapturedStoragePayload)) {
      return false;
    }
    return /image|photo|fetch|url|processing/i.test(errorMessage || "");
  }

  function isGenerateWaitingMessage(message) {
    return /still (uploading|preparing photos)|wait a moment/i.test(message || "");
  }

  function removeCapturedPromptUploadAtIndex(index) {
    const capturedUpload = getActiveCapturedPromptUpload();
    if (!capturedUpload) return;

    if (capturedUpload.orderTrusted === false) {
      capturedUpload.currentSetTrusted = false;
      capturedUpload.untrustedReason = "delete_after_reorder";
      return;
    }

    if (!Number.isInteger(index) || index < 0 || index >= capturedUpload.files.length) {
      capturedUpload.currentSetTrusted = false;
      capturedUpload.untrustedReason = "delete_index_unmatched";
      return;
    }

    capturedUpload.nativeUpload?.close();
    capturedUpload.nativeUpload = null;
    originalPhotoRevision++;
    const [removedFile] = capturedUpload.files.splice(index, 1);
    if (removedFile?.objectUrl) {
      URL.revokeObjectURL(removedFile.objectUrl);
    }
    if (capturedUpload.files.length) capturedUpload.capturedAt = Date.now();
    else {
      resetBackChoice();
      revokeCapturedPromptUpload("all_photos_removed");
    }
  }

  async function uploadManualFileToTempStorage(sessionId, file, order, signal, options = {}) {
    signal?.throwIfAborted();
    const uploadFile = options.prepared || options.alreadyCompressed ? file : await compressFileForStorageUpload(file, signal);
    let lastError = null;
    let lastStatus = null;
    let attempts = 0;

    for (
      let attempt = 0;
      attempt <= MANUAL_STORAGE_UPLOAD_RETRY_DELAYS_MS.length;
      attempt += 1
    ) {
      attempts = attempt + 1;
      const controller = new AbortController();
      const abort = () => controller.abort();
      if (!options.finishWriteOnCancel) signal?.addEventListener("abort", abort, { once: true });
      const timeout = setTimeout(abort, 30000);
      try {
        options.assertActive?.();
        signal?.throwIfAborted();
        const formData = new FormData();
        formData.append("sessionId", sessionId);
        formData.append("uploadOrder", String(order));
        formData.append(
          "file",
          uploadFile,
          uploadFile.name || `manual-${order + 1}.jpg`,
        );

        const response = await fetch(
          `${PHONE_UPLOAD_API}?sessionId=${encodeURIComponent(sessionId)}${options.prepared ? `&v=2&expectedCount=${options.expectedCount}` : ""}`,
          {
            method: "POST",
            body: formData,
            signal: controller.signal,
            ...(options.accessToken ? { headers: { Authorization: `Bearer ${options.accessToken}` } } : {}),
          },
        );
        const data = await response.json().catch(() => ({}));
        if (response.ok) {
          const uploadedFile = getPhoneUploadPhotoFiles(data?.files)[0];
          return uploadedFile?.url || null;
        }

        const error = new Error(
          data?.error || `Manual upload failed (${response.status})`,
        );
        error.status = response.status;
        throw error;
      } catch (error) {
        if (signal?.aborted) throw error;
        lastError = error;
        lastStatus = Number.isFinite(Number(error?.status))
          ? Number(error.status)
          : null;
        const delayMs = MANUAL_STORAGE_UPLOAD_RETRY_DELAYS_MS[attempt];
        const retryable = shouldRetryUploadError(error);
        if (!delayMs || !retryable) break;
        trackGrowthEvent("manual_upload_storage_retry", {
          sessionId,
          order,
          attempt: attempt + 1,
          nextAttempt: attempt + 2,
          status: lastStatus,
          retryable,
          message: error?.message || String(error),
        });
        await sleep(delayMs, signal);
      } finally {
        clearTimeout(timeout);
        signal?.removeEventListener("abort", abort);
      }
    }

    if (lastError) {
      lastError.uploadOrder = order;
      lastError.uploadAttempts = attempts;
      lastError.status = lastStatus;
    }
    throw lastError || new Error("Manual upload failed");
  }

  function shouldRetryUploadError(error) {
    const status = Number(error?.status);
    if (!Number.isFinite(status)) return true;
    return status === 408 || status === 409 || status === 425 || status === 429 || status >= 500;
  }

  function sleep(ms, signal) {
    if (!signal) return new Promise((resolve) => setTimeout(resolve, ms));
    signal.throwIfAborted();
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        signal.removeEventListener("abort", onAbort);
        resolve();
      }, ms);
      const onAbort = () => {
        clearTimeout(timeout);
        reject(signal.reason || new DOMException("Aborted", "AbortError"));
      };
      signal.addEventListener("abort", onAbort, { once: true });
    });
  }

  async function mapWithConcurrency(items, limit, mapper) {
    const source = Array.from(items || []);
    const results = new Array(source.length);
    let cursor = 0;
    const workerCount = Math.max(1, Math.min(limit || 1, source.length));

    async function runWorker() {
      while (cursor < source.length) {
        const index = cursor;
        cursor += 1;
        results[index] = await mapper(source[index], index);
      }
    }

    const workers = await Promise.allSettled(
      Array.from({ length: workerCount }, runWorker),
    );
    const failedWorker = workers.find(({ status }) => status === "rejected");
    if (failedWorker) throw failedWorker.reason;
    return results;
  }

  function getCompressedUploadFileName(file) {
    const rawName = String(file?.name || "").trim();
    const baseName = rawName
      ? rawName.replace(/\.[^.\\/]+$/, "")
      : `manual-${Date.now()}`;
    return `${baseName || "manual-upload"}.jpg`;
  }

  async function compressFileForStorageUploadOnce(file) {
    const objectUrl = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = objectUrl;
      await image.decode();
      const canvas = drawResizedCanvas(image, 1280);
      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (jpeg) => jpeg ? resolve(jpeg) : reject(new Error("Could not encode photo.")),
          "image/jpeg",
          0.8,
        );
      });
      return new File([blob], getCompressedUploadFileName(file), {
        type: "image/jpeg",
        lastModified: file?.lastModified || Date.now(),
      });
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  async function compressFileForStorageUpload(file, signal) {
    let lastError = null;
    for (
      let attempt = 0;
      attempt <= MANUAL_STORAGE_COMPRESSION_RETRY_DELAYS_MS.length;
      attempt += 1
    ) {
      try {
        signal?.throwIfAborted();
        const compressed = await compressFileForStorageUploadOnce(file);
        signal?.throwIfAborted();
        return compressed;
      } catch (error) {
        if (signal?.aborted) throw error;
        lastError = error;
        const delayMs = MANUAL_STORAGE_COMPRESSION_RETRY_DELAYS_MS[attempt];
        if (!delayMs) break;
        await sleep(delayMs, signal);
      }
    }
    console.warn("AutoLister AI: manual temp upload compression failed", lastError);
    trackGrowthEvent("manual_upload_compression_fallback", {
      attempts: MANUAL_STORAGE_COMPRESSION_RETRY_DELAYS_MS.length + 1,
      fileType: file?.type || null,
      fileSizeBytes: Number.isFinite(Number(file?.size)) ? Number(file.size) : null,
      message: lastError?.message || String(lastError || "unknown"),
    });
    return file;
  }

  async function listTempStorageFiles(sessionId, signal) {
    const response = await fetch(
      `${PHONE_UPLOAD_API}?sessionId=${encodeURIComponent(sessionId)}&t=${Date.now()}`,
      { method: "GET", signal },
    );
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data?.error || `Upload list failed (${response.status})`);
    }
    return normalizeBatchRemoteFiles(getPhoneUploadPhotoFiles(data?.files));
  }

  function startManualStorageUpload(registration) {
    if (registration?.upload?.source !== "manual_file_input") return;
    const { upload, entries } = registration;
    const signal = upload.manualStorage.controller.signal;
    const sessionId = upload.manualStorage.sessionId ||= generateSessionId();
    upload.storageSessionId = sessionId;
    upload.telemetryOperationId ||= createGenerationAttemptId();
    const context = { operationId: upload.telemetryOperationId, sessionId };
    trackGrowthEvent("manual_upload_start", { ...context, photoCount: entries.length });

    const assertActive = () => {
      if (getActiveCapturedPromptUpload() !== upload) throw new Error("Photos changed.");
      signal.throwIfAborted();
    };
    const prepare = async () => {
      // Record each successful write independently so a signing failure or a
      // sibling retry never re-uploads already stored originals.
      const transfer = mapWithConcurrency(entries, MANUAL_STORAGE_UPLOAD_CONCURRENCY, async (entry) => {
        if (entry.stored || !upload.files.includes(entry)) return;
        try {
          assertActive();
          const url = await uploadManualFileToTempStorage(
            sessionId, entry.originalFile, entry.storageOrder, signal, {
              finishWriteOnCancel: true,
              assertActive: () => {
                assertActive();
                if (!upload.files.includes(entry)) throw new Error("Photo removed.");
              },
            },
          );
          entry.stored = true;
          if (url) entry.generateUrl = url;
        } catch (error) {
          entry.uploadError = error;
          if (upload.files.includes(entry)) throw error;
        }
      });
      // A failed worker stops taking files; still sign successful sibling writes.
      await transfer.catch(() => {});
      assertActive();
      const retained = entries.filter(entry => upload.files.includes(entry));
      const unsigned = retained.filter(entry => entry.stored && !entry.generateUrl);
      if (unsigned.length) {
        const files = await listTempStorageFiles(sessionId, AbortSignal.any([signal, AbortSignal.timeout(30000)]));
        const byOrder = new Map(files.map(file => [file.order, file.url]));
        for (const entry of unsigned) {
          entry.generateUrl = byOrder.get(entry.storageOrder) || null;
          if (!entry.generateUrl) throw new Error("Storage did not return every photo.");
        }
      }
      const failed = retained.find(entry => entry.uploadError);
      if (failed) throw failed.uploadError;
      trackGrowthEvent("manual_upload_storage_ready", {
        ...context, uploadedCount: retained.length, expectedCount: entries.length,
      });
    };
    for (const entry of entries) entry.uploadError = null;
    const pending = prepare().catch((error) => {
      if (signal.aborted) return;
      trackGrowthEvent("manual_upload_storage_error", {
        ...context,
        message: error?.message || String(error),
        expectedCount: entries.length,
        order: Number.isFinite(Number(error?.uploadOrder)) ? Number(error.uploadOrder) : null,
        attempts: Number.isFinite(Number(error?.uploadAttempts)) ? Number(error.uploadAttempts) : null,
        status: Number.isFinite(Number(error?.status)) ? Number(error.status) : null,
      });
    }).finally(() => {
      upload.manualStorage.pending.delete(pending);
      for (const entry of entries) entry.pending = null;
      updateButtonUI();
    });
    upload.manualStorage.pending.add(pending);
    for (const entry of entries) entry.pending = pending;
    updateButtonUI();
  }

  function hasManualCapturedFilesMissingStorageUrls(upload = getActiveCapturedPromptUpload()) {
    return upload?.source === "manual_file_input" && upload.currentSetTrusted !== false &&
      upload.files.some(entry => entry.pending && !entry.generateUrl && !entry.generationUrlInvalidated);
  }

  async function waitForManualStorageUrlsForGenerate() {
    const upload = getActiveCapturedPromptUpload();
    if (upload?.source !== "manual_file_input" || upload.currentSetTrusted === false) return;
    const missing = upload.files.filter(entry => !entry.generateUrl && !entry.generationUrlInvalidated);
    if (!missing.length) return;
    const retry = missing.filter(entry => !entry.pending);
    if (retry.length) startManualStorageUpload({ upload, entries: retry });
    let timer;
    try {
      await Promise.race([
        Promise.all(missing.map(entry => entry.pending)),
        new Promise((resolve) => { timer = setTimeout(resolve, MANUAL_STORAGE_UPLOAD_WAIT_MS); }),
      ]);
    } finally {
      clearTimeout(timer);
    }
    if (getActiveCapturedPromptUpload() !== upload) throw new Error("Photos changed. Click Generate to use the current photos.");
    if (hasManualCapturedFilesMissingStorageUrls(upload)) throw new Error("Still preparing photos. Try again in a moment.");
    if (upload.files.some(entry => !entry.generateUrl && !entry.generationUrlInvalidated)) {
      throw new Error("Could not prepare photos. Try again.");
    }
  }

  function setGenerateBusyLabel(label = "Generating") {
    generateBusyLabel = label || "Generating";
    if (isBusy) updateButtonUI();
  }

  function shouldAppendToCapturedPromptUpload(uploadSource = null) {
    const capturedUpload = getActiveCapturedPromptUpload();
    if (!capturedUpload || capturedUpload.currentSetTrusted === false) {
      return false;
    }

    if (
      uploadSource === "phone_upload_single" &&
      capturedUpload.source === "phone_upload_single"
    ) {
      return true;
    }

    const visiblePhotoCount = getVisibleUploadedPhotoCount();
    if (capturedUpload.files.length === visiblePhotoCount) return true;

    return (
      capturedUpload.source === "phone_upload_single" &&
      capturedUpload.serverComplete === true &&
      capturedUpload.files.length > visiblePhotoCount
    );
  }

  function getActiveCapturedPromptUpload() {
    if (!capturedPromptUpload) return null;
    if (capturedPromptUpload.ownerId !== batchAuthUserId || capturedPromptUpload.pathname !== location.pathname ||
        (capturedPromptUpload.form && !capturedPromptUpload.form.isConnected)) {
      revokeCapturedPromptUpload("listing_changed");
      return null;
    }
    const ageMs = Date.now() - capturedPromptUpload.capturedAt;
    if (ageMs > CAPTURED_PROMPT_UPLOAD_TTL_MS) {
      revokeCapturedPromptUpload("expired");
      return null;
    }
    return capturedPromptUpload;
  }

  function applyCapturedPromptUploadSources(domEntries) {
    const capturedUpload = getActiveCapturedPromptUpload();
    if (!capturedUpload) return domEntries;

    if (
      capturedUpload.currentSetTrusted !== false &&
      (capturedUpload.source === "phone_upload_batch" ||
        (capturedUpload.source === "phone_upload_single" &&
          capturedUpload.serverComplete === true)) &&
      capturedUpload.files.length > domEntries.length
    ) {
      return capturedUpload.files.map((capturedFile, index) => ({
        url: capturedFile.objectUrl,
        generationUrl: capturedFile.generateUrl || null,
        promptSource: "captured_upload_file",
        sourceSelection: "captured_upload_file",
        currentUrl: null,
        bestSrcsetUrl: null,
        domNaturalWidth: null,
        domNaturalHeight: null,
        renderedWidth: null,
        renderedHeight: null,
        capturedUploadAvailable: true,
        capturedUploadSource: capturedUpload.source,
        capturedUploadFileCount: capturedUpload.files.length,
        capturedUploadMatchStatus:
          domEntries.length > 0
            ? "partial_vinted_pending_using_captured"
            : "vinted_pending_using_captured",
        capturedUploadOrderTrusted: capturedUpload.orderTrusted !== false,
        capturedUploadSetTrusted: true,
        capturedUploadFile: capturedFile.metadata,
        vintedSourceSelection: null,
        vintedSourceKind: null,
        vintedSourceUrl: null,
        vintedCurrentSrcUrl: null,
        vintedBestSrcsetUrl: null,
        vintedDomNaturalWidth: null,
        vintedDomNaturalHeight: null,
        vintedRenderedWidth: null,
        vintedRenderedHeight: null,
      }));
    }

    const matchStatus =
      capturedUpload.currentSetTrusted === false
        ? `${capturedUpload.untrustedReason || "untrusted_set"}_fallback_to_vinted`
        : capturedUpload.files.length === domEntries.length
          ? capturedUpload.orderTrusted === false
            ? "count_match_unordered"
            : "count_match_by_order"
          : "count_mismatch_fallback_to_vinted";

    if (
      matchStatus !== "count_match_by_order" &&
      matchStatus !== "count_match_unordered"
    ) {
      return domEntries.map((entry) => ({
        ...entry,
        promptSource: "vinted_dom_image",
        capturedUploadAvailable: true,
        capturedUploadSource: capturedUpload.source,
        capturedUploadFileCount: capturedUpload.files.length,
        capturedUploadMatchStatus: matchStatus,
        capturedUploadOrderTrusted: capturedUpload.orderTrusted !== false,
        capturedUploadSetTrusted: capturedUpload.currentSetTrusted !== false,
      }));
    }

    return domEntries.map((entry, index) => {
      const capturedFile = capturedUpload.files[index];
      return {
        ...entry,
        url: capturedFile.objectUrl,
        generationUrl: capturedFile.generateUrl || null,
        promptSource: "captured_upload_file",
        sourceSelection: "captured_upload_file",
        capturedUploadAvailable: true,
        capturedUploadSource: capturedUpload.source,
        capturedUploadFileCount: capturedUpload.files.length,
        capturedUploadMatchStatus: matchStatus,
        capturedUploadOrderTrusted: capturedUpload.orderTrusted !== false,
        capturedUploadSetTrusted: capturedUpload.currentSetTrusted !== false,
        capturedUploadFile: capturedFile.metadata,
        vintedSourceSelection: entry.sourceSelection,
        vintedSourceKind: getImageUrlKind(entry.url),
        vintedSourceUrl: getSafeImageUrlForMetadata(entry.url),
        vintedCurrentSrcUrl: getSafeImageUrlForMetadata(entry.currentUrl),
        vintedBestSrcsetUrl: getSafeImageUrlForMetadata(entry.bestSrcsetUrl),
        vintedDomNaturalWidth: entry.domNaturalWidth,
        vintedDomNaturalHeight: entry.domNaturalHeight,
        vintedRenderedWidth: entry.renderedWidth,
        vintedRenderedHeight: entry.renderedHeight,
      };
    });
  }

  function drawResizedCanvas(img, maxDimension) {
    const inputWidth = img.naturalWidth || img.width;
    const inputHeight = img.naturalHeight || img.height;
    let width = inputWidth;
    let height = inputHeight;

    if (width > maxDimension || height > maxDimension) {
      if (width > height) {
        height = Math.round((height * maxDimension) / width);
        width = maxDimension;
      } else {
        width = Math.round((width * maxDimension) / height);
        height = maxDimension;
      }
    }

    // Create canvas and draw resized image
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, width, height);
    return canvas;
  }

  async function compressImageWithMetadata(
    imageUrl,
    maxDimension = 1280,
    quality = 0.8,
    sourceMetadata = {},
  ) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const isRemoteUrl = /^https?:\/\//i.test(imageUrl);
      if (!isRemoteUrl) {
        img.crossOrigin = "anonymous";
      }

      img.onload = () => {
        try {
          const inputWidth = img.naturalWidth || img.width;
          const inputHeight = img.naturalHeight || img.height;
          const canvas = drawResizedCanvas(img, maxDimension);
          const { width, height } = canvas;

          // Convert to base64 with compression
          const base64 = canvas.toDataURL("image/jpeg", quality);
          resolve({
            imageUrl: base64,
            metadata: {
              ...sourceMetadata,
              sourceKind: getImageUrlKind(imageUrl),
              sourceUrl: getSafeImageUrlForMetadata(imageUrl),
              sourceNaturalWidth: sourceMetadata.sourceNaturalWidth || null,
              sourceNaturalHeight: sourceMetadata.sourceNaturalHeight || null,
              inputWidth,
              inputHeight,
              outputWidth: width,
              outputHeight: height,
              maxDimension,
              jpegQuality: quality,
              outputBytes: getApproxDataUrlBytes(base64),
              resized: width !== inputWidth || height !== inputHeight,
            },
          });
        } catch (error) {
          reject(error);
        }
      };

      img.onerror = () => {
        reject(new Error(`Failed to load image: ${imageUrl}`));
      };

      if (isRemoteUrl) {
        sendMessage({
          type: "PROXY_FETCH",
          url: imageUrl,
          options: { method: "GET" },
          isBlob: true,
        })
          .then((response) => {
            if (!response?.ok || !response.data) {
              reject(new Error(response?.error || `Failed to fetch image: ${imageUrl}`));
              return;
            }
            img.src = response.data;
          })
          .catch((error) => reject(error));
        return;
      }

      img.src = imageUrl;
    });
  }

  async function compressImage(imageUrl, maxDimension = 1280, quality = 0.8) {
    const result = await compressImageWithMetadata(imageUrl, maxDimension, quality);
    return result.imageUrl;
  }

  /**
   * Compresses multiple images in parallel with error handling.
   * @param {string[]} imageUrls - Array of image URLs
   * @returns {Promise<string[]>} Array of compressed base64 images
   */
  async function compressImages(imageUrls) {
    let failedCount = 0;
    const compressionPromises = imageUrls.map(async (url) => {
      try {
        return await compressImage(url);
      } catch (error) {
        failedCount += 1;
        // Return original URL as fallback if compression fails
        return url;
      }
    });

    const compressedImages = await Promise.all(compressionPromises);
    if (failedCount > 0) {
      console.warn(
        `AutoLister AI: ${failedCount}/${imageUrls.length} image(s) could not be compressed; using original URL fallback.`,
      );
    }
    return compressedImages;
  }

  function buildImageRequestMetadataBase(entry, index) {
    return {
      index: index + 1,
      sourceSelection: entry.sourceSelection,
      promptSource: entry.promptSource || "vinted_dom_image",
      domNaturalWidth: entry.domNaturalWidth,
      domNaturalHeight: entry.domNaturalHeight,
      renderedWidth: entry.renderedWidth,
      renderedHeight: entry.renderedHeight,
      currentSrcUrl: getSafeImageUrlForMetadata(entry.currentUrl),
      bestSrcsetUrl: getSafeImageUrlForMetadata(entry.bestSrcsetUrl),
      capturedUploadAvailable: entry.capturedUploadAvailable || false,
      capturedUploadSource: entry.capturedUploadSource || null,
      capturedUploadFileCount: entry.capturedUploadFileCount || null,
      capturedUploadMatchStatus: entry.capturedUploadMatchStatus || null,
      capturedUploadOrderTrusted: entry.capturedUploadOrderTrusted ?? null,
      capturedUploadSetTrusted: entry.capturedUploadSetTrusted ?? null,
      capturedUploadFile: entry.capturedUploadFile || null,
      vintedSourceSelection: entry.vintedSourceSelection || null,
      vintedSourceKind: entry.vintedSourceKind || null,
      vintedSourceUrl: entry.vintedSourceUrl || null,
      vintedCurrentSrcUrl: entry.vintedCurrentSrcUrl || null,
      vintedBestSrcsetUrl: entry.vintedBestSrcsetUrl || null,
      vintedDomNaturalWidth: entry.vintedDomNaturalWidth || null,
      vintedDomNaturalHeight: entry.vintedDomNaturalHeight || null,
      vintedRenderedWidth: entry.vintedRenderedWidth || null,
      vintedRenderedHeight: entry.vintedRenderedHeight || null,
    };
  }

  function isPhoneUploadGenerationUrlEntry(entry) {
    return (
      /^https?:\/\//i.test(entry?.generationUrl || "") &&
      (entry.capturedUploadSource === "phone_upload_single" ||
        entry.capturedUploadSource === "phone_upload_batch" ||
        entry.capturedUploadSource === "manual_file_input")
    );
  }

  async function prepareImagesForGenerate(
    imageEntries,
    { ignoreGenerationUrls = false } = {},
  ) {
    let failedCount = 0;
    const imagePromises = imageEntries.map(async (entry, index) => {
      const metadataBase = buildImageRequestMetadataBase(entry, index);
      if (!ignoreGenerationUrls && isPhoneUploadGenerationUrlEntry(entry)) {
        return {
          imageUrl: entry.generationUrl,
          metadata: {
            ...metadataBase,
            sourceKind: "remote_url",
            sourceUrl: getSafeImageUrlForMetadata(entry.generationUrl),
            generationPayloadSource:
              entry.capturedUploadSource === "manual_file_input"
                ? "manual_upload_storage_url"
                : "phone_upload_storage_url",
          },
        };
      }

      try {
        return await compressImageWithMetadata(entry.url, 1280, 0.8, metadataBase);
      } catch (error) {
        failedCount += 1;
        return {
          imageUrl: entry.url,
          metadata: {
            ...metadataBase,
            sourceKind: getImageUrlKind(entry.url),
            sourceUrl: getSafeImageUrlForMetadata(entry.url),
            compressionFailed: true,
            error: error?.message || "Compression failed",
          },
        };
      }
    });

    const results = await Promise.all(imagePromises);
    if (failedCount > 0) {
      console.warn(
        `AutoLister AI: ${failedCount}/${imageEntries.length} image(s) could not be compressed; using original URL fallback.`,
      );
    }

    return {
      imageUrls: results.map((result) => result.imageUrl),
      imageMetadata: results.map((result) => result.metadata),
    };
  }

  const compressImagesWithMetadata = prepareImagesForGenerate;

  function getGenerateRequestBodyByteLimit() {
    const override = window.__AUTOLISTER_MAX_GENERATE_REQUEST_BODY_BYTES;
    return Number.isFinite(override) && override > 0
      ? override
      : MAX_GENERATE_REQUEST_BODY_BYTES;
  }

  function getRemoteFallbackImageUrl(metadata) {
    if (!metadata || typeof metadata !== "object") return null;
    return (
      metadata.vintedBestSrcsetUrl ||
      metadata.vintedCurrentSrcUrl ||
      metadata.vintedSourceUrl ||
      (metadata.sourceKind === "remote_url" ? metadata.sourceUrl : null) ||
      null
    );
  }

  function maybeUseRemoteImagesForOversizedGeneratePayload(requestBody) {
    const initialJson = JSON.stringify(requestBody);
    const byteLimit = getGenerateRequestBodyByteLimit();
    if (initialJson.length <= byteLimit) {
      return {
        requestBody,
        requestBodyJson: initialJson,
        payloadFallback: null,
      };
    }

    if (
      Array.isArray(requestBody.imageUrls) &&
      requestBody.imageUrls.every((url) => /^https?:\/\//i.test(url || ""))
    ) {
      return {
        requestBody,
        requestBodyJson: initialJson,
        payloadFallback: {
          attempted: false,
          reason: "already_using_remote_urls",
          initialRequestBodyBytes: initialJson.length,
          byteLimit,
        },
      };
    }

    const imageMetadata = Array.isArray(requestBody.imageMetadata)
      ? requestBody.imageMetadata
      : [];
    const remoteImageUrls = imageMetadata.map(getRemoteFallbackImageUrl);
    if (
      remoteImageUrls.length !== requestBody.imageUrls.length ||
      remoteImageUrls.some((url) => !url)
    ) {
      return {
        requestBody,
        requestBodyJson: initialJson,
        payloadFallback: {
          attempted: false,
          reason: "missing_remote_url",
          initialRequestBodyBytes: initialJson.length,
          byteLimit,
        },
      };
    }

    const fallbackBody = {
      ...requestBody,
      imageUrls: remoteImageUrls,
      imageMetadata: imageMetadata.map((metadata, index) => ({
        ...metadata,
        generationPayloadSource: "vinted_remote_url",
        generationPayloadFallbackReason: "request_body_too_large",
        generationPayloadOriginalKind: getImageUrlKind(
          requestBody.imageUrls[index] || "",
        ),
      })),
    };
    const fallbackJson = JSON.stringify(fallbackBody);
    return {
      requestBody: fallbackBody,
      requestBodyJson: fallbackJson,
      payloadFallback: {
        attempted: true,
        reason: "request_body_too_large",
        initialRequestBodyBytes: initialJson.length,
        fallbackRequestBodyBytes: fallbackJson.length,
        byteLimit,
      },
    };
  }

  async function storeOversizedDomImages(requestBody, { accessToken, signal, assertActive }) {
    // Manual retry identities live for 15 minutes. The owner-bound v2 session
    // and its signed URLs last at least an hour; uncertain retries keep this
    // exact payload rather than uploading another set or changing the request ID.
    if (requestBody.generationMode !== "manual" ||
        !requestBody.imageMetadata?.every(image => image.promptSource === "vinted_dom_image" && !image.capturedUploadAvailable) ||
        !requestBody.imageUrls.length || !requestBody.imageUrls.every(url => url.startsWith("data:")) ||
        new TextEncoder().encode(JSON.stringify(requestBody)).length <= getGenerateRequestBodyByteLimit()) return null;

    const sessionId = generateSessionId();
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal?.addEventListener("abort", abort, { once: true });
    const deadline = setTimeout(abort, 120000);
    const pending = [];
    const active = async () => {
      controller.signal.throwIfAborted();
      await assertActive();
    };
    const metadata = (action, method = "POST") => globalThis.AutoListerPhoneRecovery.run({
      active: () => !controller.signal.aborted,
      request: async ({ signal: requestSignal }) => {
        const requestController = new AbortController();
        const stop = () => requestController.abort();
        controller.signal.addEventListener("abort", stop, { once: true });
        requestSignal.addEventListener("abort", stop, { once: true });
        try {
          await active();
          const response = await fetch(`${PHONE_UPLOAD_API}?v=2&sessionId=${encodeURIComponent(sessionId)}&${action}`, {
            method, headers: { Authorization: `Bearer ${accessToken}` }, signal: requestController.signal,
          });
          const data = await response.json().catch(() => ({}));
          // Here HTTP metadata completion is separate from the phone workflow's
          // "complete" field. Validate the returned ordered photos below.
          const { complete: _complete, ...payload } = data;
          return { ok: response.ok, status: response.status, data: payload, retryAfter: response.headers.get("Retry-After") };
        } finally {
          controller.signal.removeEventListener("abort", stop);
          requestSignal.removeEventListener("abort", stop);
        }
      },
    });
    try {
      await active();
      await metadata("action=open&mode=single");
      await metadata(`action=prepare&expectedCount=${requestBody.imageUrls.length}&uploaderId=${generateSessionId()}`);
      await mapWithConcurrency(requestBody.imageUrls, MANUAL_STORAGE_UPLOAD_CONCURRENCY, async (url, order) => {
        await active();
        const blob = await (await fetch(url, { signal: controller.signal })).blob();
        await active();
        const file = new File([blob], `prepared-${order}.jpg`, { type: blob.type });
        const upload = uploadManualFileToTempStorage(sessionId, file, order, controller.signal, {
          prepared: true, expectedCount: requestBody.imageUrls.length, accessToken,
        });
        pending.push(upload);
        await upload;
        await active();
      });
      const response = await metadata("includeUrls=1", "GET");
      await active();
      const files = new Map(getPhoneUploadPhotoFiles(response.data?.files).map(file => [Number(file.order), file]));
      const body = {
        ...requestBody,
        imageUrls: requestBody.imageUrls.map((_url, index) => {
          const file = files.get(index);
          if (!file?.url) throw new Error("Could not prepare all photos. Please try again.");
          return file.url;
        }),
        imageMetadata: requestBody.imageMetadata.map(image => ({
          ...image, generationPayloadSource: "prepared_dom_storage_url",
          generationPayloadFallbackReason: "request_body_too_large", generationPayloadOriginalKind: "data_url",
        })),
      };
      const requestBodyJson = JSON.stringify(body);
      if (new TextEncoder().encode(requestBodyJson).length > getGenerateRequestBodyByteLimit()) throw new Error("Could not prepare all photos. Please try again.");
      return { requestBody: body, requestBodyJson, payloadFallback: null };
    } catch (error) {
      controller.abort();
      await Promise.allSettled(pending);
      // This session belongs only to this preparation. Cancellation prevents
      // late writes from reviving it, and never touches the listing's originals.
      fetch(`${PHONE_UPLOAD_API}?action=cleanup&v=2&reason=cancelled&sessionId=${encodeURIComponent(sessionId)}`, {
        method: "POST", headers: { Authorization: `Bearer ${accessToken}` }, keepalive: true,
      }).catch(() => {});
      if (error.code?.startsWith("PHONE_") || error.name === "AbortError") throw new Error("Could not prepare photos. Please try again.");
      throw error;
    } finally {
      clearTimeout(deadline);
      signal?.removeEventListener("abort", abort);
    }
  }

  if (window.__AUTOLISTER_TEST_HOOKS__) {
    window.__AUTOLISTER_TEST_HOOKS__.compressImage = compressImage;
    window.__AUTOLISTER_TEST_HOOKS__.compressImages = compressImages;
    window.__AUTOLISTER_TEST_HOOKS__.compressImagesWithMetadata =
      compressImagesWithMetadata;
    window.__AUTOLISTER_TEST_HOOKS__.shouldWarnBeforeLeavingListing =
      shouldWarnBeforeLeavingListing;
  }

  let listingPhotoController = null;
  const photoActionObserver = globalThis.AutoListerPhotoActions?.observe({
    selectors: SELECTORS,
    current: () => isAuthenticated && batchAuthUserId && isListingEditorPage() &&
      !listingPhotoController?.mutating ? { owner: batchAuthUserId } : null,
    emit(target, owner, photoCount) {
      const task = batchItemTask?.ownerId === owner && location.pathname === "/items/new" ? batchItemTask : null;
      if (task?.running) task.photoSignals?.add(target);
      trackGrowthEvent("listing_photo_action", {
        target, photoCount,
        phase: !task ? "listing_editor" : task.running ? "batch_running" : task.completed ? "batch_review" : "batch_interrupted",
        ...(task && { batchId: task.batchId, itemIndex: task.itemIndex, generationAttemptId: task.generationAttemptId }),
      }, owner);
    },
  });
  let listingModelEnabled;
  let listingModelReady = false;
  let itemPhotoSkipped = false;
  let guestDraftUsed = false;
  // Keep the intent in this tab only. A later sign-in on another draft must
  // never launch setup or start a phone session for the abandoned listing.
  let guestIntent;
  async function signInForListing(action) {
    const intent = { action, grid: document.querySelector(SELECTORS.mediaGrid),
      path: location.pathname, expires: Date.now() + 10 * 60 * 1000 };
    guestIntent = intent;
    if (!await openSignInPopup("signed_out_cta", { reason: "signed_out" }) && guestIntent === intent) guestIntent = null;
  }
  function sameListing(intent) {
    return intent?.grid?.isConnected && intent.grid === document.querySelector(SELECTORS.mediaGrid) &&
      intent.path === location.pathname && Date.now() < intent.expires;
  }
  function cancelGuestIntent(event) {
    if (event.isTrusted) guestIntent = null;
  }
  document.addEventListener("input", cancelGuestIntent, true);
  document.addEventListener("pointerdown", cancelGuestIntent, true);
  window.addEventListener("pagehide", () => { guestIntent = null; });
  const guestListing = () => isAuthenticated === false && /^\/items\/new\/?$/.test(location.pathname) && Boolean(globalThis.AutoListerListingTools);
  let modelSetupAvailable = false;
  let modelPending = false;
  let modelSubmitting = false;
  let modelCreating = false;
  let photoCredits = null;
  let photoUsageRequest = 0;

  function setCreditLabel(element, key) {
    if (!element) return;
    const locale = globalThis.AutoListerModelCopy?.getLocale() || document.documentElement.lang;
    const copy = window.AutoListerBilling.getCopy(locale);
    element.dataset.alCredit = key;
    const text = copy[key] || "";
    if (element.textContent !== text) element.textContent = text;
  }
  function restorePhotoOptions(modal) {
    const control = modal?.querySelector("#quickvint-model-control");
    const toolbar = generateBtn?.closest(".quickvint-primary-tools");
    if (control && toolbar) toolbar.insertBefore(control, toolbar.querySelector("#quickvint-style-btn"));
  }
  function mountPhotoOptions(control) {
    const button = control.querySelector("#quickvint-model-btn");
    const hint = document.createElement("small");
    hint.id = "al-model-hint";
    hint.setAttribute("role", "status");
    const label = button.querySelector("span");
    label.append(hint);
    button.setAttribute("aria-describedby", hint.id);
    const back = document.createElement("label");
    back.id = "al-back-option";
    back.innerHTML = '<input type="checkbox"><span><span data-al-credit="backLabel"></span><small></small></span>';
    back.addEventListener("change", syncBackOption);
    control.append(back);
    document.querySelector("#quickvint-phone-model")?.append(control);
    syncBackOption();
  }
  function resetBackChoice() {
    const input = document.querySelector("#al-back-option input");
    if (input) input.checked = false;
    syncBackOption();
  }
  function syncBackOption() {
    const back = document.getElementById("al-back-option");
    const show = listingModelReady && listingModelEnabled && !modelPending && !itemPhotoSkipped &&
      !isListingEditPage() && !batchPhotoAliases && getVisibleUploadedPhotoCount() <= 18 &&
      !listingPhotoController?.hasPairForSource();
    const hint = document.getElementById("al-model-hint");
    document.getElementById("quickvint-model-control")?.toggleAttribute("data-creating", modelPending);
    if (modelPending && hint) {
      delete hint.dataset.alCredit;
      hint.textContent = globalThis.AutoListerModelCopy.text("Creating your model…");
    } else {
      const offerSetup = modelSetupAvailable || listingModelEnabled === undefined || (guestListing() && !show);
      setCreditLabel(hint, offerSetup ? "modelSetup" : show ? "modelIncluded" : "");
    }
    let pair = false;
    if (back) {
      back.hidden = !show;
      const input = back.querySelector("input");
      const locked = photoCredits === null || photoCredits < 2;
      if (!show || locked) input.checked = false;
      input.disabled = locked || isBusy || isPhoneUploadGenerateInFlight;
      pair = show && input.checked;
      const copy = window.AutoListerBilling.getCopy(globalThis.AutoListerModelCopy?.getLocale() || document.documentElement.lang);
      const short = locked && photoCredits !== null;
      back.title = short ? copy.backLocked : copy.backHint;
      input.setAttribute("aria-description", back.title);
      setCreditLabel(back.querySelector("[data-al-credit]"), "backLabel");
      setCreditLabel(back.querySelector("small"), short ? "backNeeds" : "backCost");
    }
    const key = pair ? "costTwo" : "costOne";
    const phoneGenerate = document.querySelector(`#${MODAL_ID} .generate-btn`);
    for (const button of [generateBtn, phoneGenerate]) {
      const cost = button?.querySelector(".al-gen-cost");
      if (!cost) continue;
      cost.hidden = guestListing() && guestDraftUsed;
      delete cost.dataset.alCopy;
      if (guestListing()) {
        delete cost.dataset.alCredit;
        if (!guestDraftUsed) cost.dataset.alCopy = "Free draft";
        cost.textContent = guestDraftUsed ? "" : globalThis.AutoListerListingCopy.text("Free draft");
      } else setCreditLabel(cost, key);
    }
    if (phoneGenerate && !isPhoneUploadGenerateInFlight && !isPhoneUploadLockInFlight)
      phoneGenerate.disabled = modelPending || Boolean(phoneGenerate.closest("[data-guest]") && !getPhoneUploadCapturedReadyCount());
  }
  async function refreshPhotoCredits() {
    const request = ++photoUsageRequest;
    if (!isAuthenticated || !listingModelReady || !listingModelEnabled || isListingEditPage()) return;
    const capacity = await fetchBatchGenerationCapacity().catch(() => null);
    if (request !== photoUsageRequest) return;
    photoCredits = capacity?.available ?? 0;
    syncBackOption();
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !isBusy) void refreshPhotoCredits();
  });
  function updateModelPending() {
    const pending = modelSubmitting || modelCreating;
    if (pending === modelPending) return syncBackOption();
    modelPending = pending;
    updateButtonUI();
  }
  window.addEventListener("autolister-model-submitting", event => {
    if (event.detail?.owner !== batchAuthUserId) return;
    modelSubmitting = event.detail.active;
    updateModelPending();
  });
  window.addEventListener("autolister-ui-language-change", syncBackOption);
  window.addEventListener("autolister-model-state", event => {
    if (event.detail?.owner !== batchAuthUserId) return;
    const state = event.detail.state;
    listingModelEnabled = state?.enabled && state.listingPhotosAvailable !== false;
    if (!listingModelEnabled) photoCredits = null;
    listingModelReady = state?.model?.state === "ready";
    modelSetupAvailable = state?.model === null;
    modelCreating = ["queued", "running"].includes(state?.model?.state);
    updateModelPending();
    if (document.getElementById("al-batch-back")) updateBatchGroupingControls();
    void refreshPhotoCredits();
    if (!listingModelEnabled) listingPhotoController?.stop(event.detail.owner);
  });
  function getListingPhotoController() {
    if (!listingPhotoController && globalThis.AutoListerListingPhotos) {
      listingPhotoController = globalThis.AutoListerListingPhotos.create({
        grid: () => document.querySelector(SELECTORS.mediaGrid),
        images: () => Array.from((document.querySelector(SELECTORS.mediaGrid) || document).querySelectorAll(SELECTORS.mediaImage)),
        boxSelector: SELECTORS.mediaPhotoBox,
        owner: async () => (await chrome.storage.local.get('supabaseSession')).supabaseSession?.user?.id || null,
        enabled: () => listingModelEnabled!==false,
        setItemSkipped: (skipped) => {
          itemPhotoSkipped = skipped;
          syncBackOption();
        },
        sourceRevision: () => originalPhotoRevision,
        originalKey: src => batchPhotoAliases?.get(src),
        download: async url => {
          const result = await downloadPhoneUploadFile({ url, name: 'model.jpg' }, { timeoutMs: 20000 });
          if (!result.file) throw new Error('model_photo_download_failed');
          if (result.previewUrl) URL.revokeObjectURL(result.previewUrl);
          return result.file;
        },
        inject: (file, upload) => injectFilesIntoVinted([file], 'model_generated', {
          batchTask: batchPhotoAliases ? upload : null,
        }),
        rememberPhoto: (src, key) => batchPhotoAliases?.set(src, key),
        changed: () => {
          const captured = getActiveCapturedPromptUpload();
          if (captured) captured.orderTrusted = false;
        },
      });
    }
    return listingPhotoController;
  }

  function getUploadedImageEntries() {
    const grid = document.querySelector(SELECTORS.mediaGrid);
    const root = grid || document;
    const images = Array.from(root.querySelectorAll(SELECTORS.mediaImage));
    const seenUrls = new Set();

    const domEntries = images.filter(img => !getListingPhotoController()?.isDerived(img))
      .map((img) => {
        const source = getBestImageSource(img);
        return {
          ...source,
          promptSource: "vinted_dom_image",
          domNaturalWidth: img.naturalWidth || null,
          domNaturalHeight: img.naturalHeight || null,
          renderedWidth: img.clientWidth || null,
          renderedHeight: img.clientHeight || null,
        };
      })
      .filter((entry) => {
        if (!entry.url || seenUrls.has(entry.url)) return false;
        seenUrls.add(entry.url);
        return true;
      });

    return applyCapturedPromptUploadSources(domEntries);
  }

  async function addModelPhotosOnly(owner) {
    const controller = getListingPhotoController();
    if (!controller || controller.pending) return;
    if(controller.uncertain)throw new Error(globalThis.AutoListerPhotoUI.text('Couldn’t add model photos.'));
    const route=location.pathname;
    const sourceKey = controller.sourceKey();
    const entries = getUploadedImageEntries();
    if (!entries.length) throw new Error(globalThis.AutoListerPhotoUI.text('Add item photos first.'));
    const prepared = await prepareImagesForGenerate(entries);
    if(location.pathname!==route||batchAuthUserId!==owner||controller.sourceKey()!==sourceKey||listingModelEnabled===false)return;
    const result = await sendMessage({ type: 'LISTING_PHOTO_REQUEST', expectedUserId: owner, method: 'POST', action: 'create', sources: prepared.imageUrls, sourceKey });
    if (!result?.ok) throw new Error(globalThis.AutoListerPhotoUI.text('Couldn’t create model photos.'));
    if(location.pathname!==route||batchAuthUserId!==owner||controller.sourceKey()!==sourceKey||listingModelEnabled===false)return;
    void controller.start(result.data, owner, sourceKey, true);
  }

  function buildImageSourceTelemetry(imageEntries) {
    return imageEntries.map((entry, index) => ({
      index: index + 1,
      sourceSelection: entry.sourceSelection,
      promptSource: entry.promptSource || "vinted_dom_image",
      sourceKind: getImageUrlKind(entry.url),
      sourceUrl: getSafeImageUrlForMetadata(entry.url),
      currentSrcUrl: getSafeImageUrlForMetadata(entry.currentUrl),
      bestSrcsetUrl: getSafeImageUrlForMetadata(entry.bestSrcsetUrl),
      domNaturalWidth: entry.domNaturalWidth,
      domNaturalHeight: entry.domNaturalHeight,
      renderedWidth: entry.renderedWidth,
      renderedHeight: entry.renderedHeight,
      capturedUploadAvailable: entry.capturedUploadAvailable || false,
      capturedUploadSource: entry.capturedUploadSource || null,
      capturedUploadFileCount: entry.capturedUploadFileCount || null,
      capturedUploadMatchStatus: entry.capturedUploadMatchStatus || null,
      capturedUploadOrderTrusted: entry.capturedUploadOrderTrusted ?? null,
      capturedUploadSetTrusted: entry.capturedUploadSetTrusted ?? null,
      capturedUploadFile: entry.capturedUploadFile || null,
      vintedSourceSelection: entry.vintedSourceSelection || null,
      vintedSourceKind: entry.vintedSourceKind || null,
      vintedSourceUrl: entry.vintedSourceUrl || null,
      vintedCurrentSrcUrl: entry.vintedCurrentSrcUrl || null,
      vintedBestSrcsetUrl: entry.vintedBestSrcsetUrl || null,
      vintedDomNaturalWidth: entry.vintedDomNaturalWidth || null,
      vintedDomNaturalHeight: entry.vintedDomNaturalHeight || null,
      vintedRenderedWidth: entry.vintedRenderedWidth || null,
      vintedRenderedHeight: entry.vintedRenderedHeight || null,
    }));
  }

  function createGenerationAttemptId() {
    return `gen_${Date.now().toString(36)}_${Math.random()
      .toString(36)
      .slice(2, 8)}`;
  }

  function createGenerationRequestId() {
    if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    const hex = Array.from(bytes, (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }

  function truncateForTelemetry(value, maxLength = 700) {
    const text = String(value || "");
    return text.length > maxLength ? `${text.slice(0, maxLength)}...` : text;
  }

  function estimateDataUrlBytes(value) {
    const match = String(value || "").match(/^data:[^,]*;base64,(.+)$/i);
    if (!match) return 0;
    const base64 = match[1].replace(/\s/g, "");
    const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
    return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
  }

  function getCompressedImageBytes(imageUrlsForRequest, imageMetadata = []) {
    return imageUrlsForRequest.reduce((total, imageUrl, index) => {
      const outputBytes = Number(imageMetadata[index]?.outputBytes || 0);
      return total + (outputBytes > 0 ? outputBytes : estimateDataUrlBytes(imageUrl));
    }, 0);
  }

  function summarizeImageSourcesForTelemetry(imageSources = []) {
    return imageSources.reduce(
      (summary, source) => {
        summary.total += 1;
        if (source.promptSource === "vinted_dom_image") {
          summary.vintedDomImageFiles += 1;
        }
        if (source.promptSource === "captured_upload_file") {
          summary.capturedUploadFiles += 1;
        }
        if (source.capturedUploadAvailable === false) {
          summary.noCapturedUploadFiles += 1;
        }
        if (source.capturedUploadSource === "phone_upload_single") {
          summary.phoneUploadSingleFiles += 1;
        }
        if (source.capturedUploadSource === "phone_upload_batch") {
          summary.phoneUploadBatchFiles += 1;
        }
        if (source.sourceKind === "data_url") summary.dataUrlSources += 1;
        if (source.sourceKind === "blob_url") summary.blobUrlSources += 1;
        if (
          source.sourceKind === "remote_url" ||
          source.vintedSourceKind === "remote_url"
        ) {
          summary.remoteUrlSources += 1;
        }
        return summary;
      },
      {
        total: 0,
        vintedDomImageFiles: 0,
        capturedUploadFiles: 0,
        noCapturedUploadFiles: 0,
        phoneUploadSingleFiles: 0,
        phoneUploadBatchFiles: 0,
        dataUrlSources: 0,
        blobUrlSources: 0,
        remoteUrlSources: 0,
      },
    );
  }

  function getImageSourceTelemetryMode(summary) {
    if (!summary?.total) return "none";
    if (
      summary.vintedDomImageFiles === summary.total &&
      summary.noCapturedUploadFiles === summary.total
    ) {
      return "vinted_dom_without_captured_upload";
    }
    if (summary.capturedUploadFiles === summary.total) {
      return "captured_upload";
    }
    if (summary.capturedUploadFiles > 0) {
      return "mixed_captured_and_vinted";
    }
    return "other";
  }

  function buildGenerateFailureDiagnostics(err, baseContext = {}) {
    return {
      ...baseContext,
      errorName: truncateForTelemetry(err?.name || "Error", 120),
      message: truncateForTelemetry(err?.message || String(err) || "unknown", 240),
      stack: truncateForTelemetry(err?.stack || "", 700),
      navigatorOnline:
        typeof navigator !== "undefined" ? navigator.onLine === true : null,
    };
  }

  function getUploadedImageUrls() {
    return getUploadedImageEntries().map((entry) => entry.url);
  }

  function getVisibleUploadedPhotoCount() {
    const grid = document.querySelector(SELECTORS.mediaGrid);
    if (!grid) return getUploadedImageUrls().length;
    return grid.querySelectorAll(SELECTORS.mediaPhotoBox).length || grid.querySelectorAll(SELECTORS.mediaImage).length;
  }

  function observeSingleUpload(input) {
    if (location.pathname !== "/items/new" || !capturedPromptUpload) return;
    capturedPromptUpload.nativeUpload?.close();
    capturedPromptUpload.nativeUpload = null;
    try {
      capturedPromptUpload.nativeUpload = globalThis.AutoListerBatchPhotos?.watch(input, Array.from(input.files));
    } catch { /* The native form can still report upload problems. */ }
  }

  function bindPromptUploadFileCapture() {
    const captureInputFiles = (input, event) => {
      if (suppressNextFileInputCapture || !isAuthenticated || !isListingEditorPage() || !input.files?.length) return;
      const grid = document.querySelector(SELECTORS.mediaGrid);
      const form = grid?.closest("form");
      const uploader = grid?.closest('[data-testid="media-upload"]') || grid;
      if (!grid || !(uploader.contains(input) || (form && input.form === form && input.dataset.testid === "add-photos-input"))) return;
      if (capturedPromptUploadChanges.has(event)) return;
      capturedPromptUploadChanges.add(event);
      const registration = registerPromptUploadFiles(input.files, "manual_file_input", {
        append: shouldAppendToCapturedPromptUpload(),
      });
      observeSingleUpload(input);
      startManualStorageUpload(registration);
    };

    const bindFileInput = (input) => {
      if (!(input instanceof HTMLInputElement)) return;
      if (!input.matches?.(SELECTORS.fileInput)) return;
      if (boundPromptUploadFileInputs.has(input)) return;

      boundPromptUploadFileInputs.add(input);
      input.addEventListener("change", event => captureInputFiles(input, event));
    };

    const bindFileInputsIn = (root = document) => {
      if (root instanceof HTMLInputElement) {
        bindFileInput(root);
        return;
      }
      if (!(root instanceof Document || root instanceof Element)) return;
      root.querySelectorAll?.(SELECTORS.fileInput).forEach(bindFileInput);
    };

    const getRemovedPhotoBoxIndex = (mutation) => {
      const removedPhotoBox = Array.from(mutation.removedNodes || []).find(
        (node) =>
          node instanceof Element &&
          node.matches?.(SELECTORS.mediaPhotoBox),
      );
      if (!removedPhotoBox) return null;
      // Moving a photo can emit separate remove and insert mutations.
      // A box still in this grid was never deleted.
      if (mutation.target.contains(removedPhotoBox)) return null;

      let index = 0;
      let sibling = mutation.previousSibling;
      while (sibling) {
        if (
          sibling instanceof Element &&
          sibling.matches?.(SELECTORS.mediaPhotoBox)
        ) {
          index += 1;
        }
        sibling = sibling.previousSibling;
      }
      return index;
    };

    const bindMediaGrid = (grid) => {
      if (!(grid instanceof Element)) return;
      if (!grid.matches?.(SELECTORS.mediaGrid)) return;
      if (boundPromptUploadMediaGrids.has(grid)) return;
      boundPromptUploadMediaGrids.add(grid);

      const mediaGridObserver = new MutationObserver((mutations) => {
        if (listingPhotoController?.mutating) return;
        const capturedUpload = getActiveCapturedPromptUpload();
        if (!capturedUpload || capturedUpload.orderTrusted === false) return;

        mutations.forEach((mutation) => {
          const addedPhotoBox = Array.from(mutation.addedNodes || []).some(
            (node) =>
              node instanceof Element &&
              node.matches?.(SELECTORS.mediaPhotoBox),
          );
          if (addedPhotoBox) return;

          const removedIndex = getRemovedPhotoBoxIndex(mutation);
          if (removedIndex !== null) {
            removeCapturedPromptUploadAtIndex(removedIndex);
          }
        });
      });
      mediaGridObserver.observe(grid, { childList: true });
    };

    const bindMediaGridsIn = (root = document) => {
      if (root instanceof Element && root.matches?.(SELECTORS.mediaGrid)) {
        bindMediaGrid(root);
      }
      if (!(root instanceof Document || root instanceof Element)) return;
      root.querySelectorAll?.(SELECTORS.mediaGrid).forEach(bindMediaGrid);
    };

    bindFileInputsIn(document);
    bindMediaGridsIn(document);
    document.addEventListener(
      "change",
      (event) => {
        const input = event.target;
        if (!(input instanceof HTMLInputElement)) return;
        if (!input.matches?.(SELECTORS.fileInput)) return;
        captureInputFiles(input, event);
      },
      true,
    );

    const fileInputObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          bindFileInputsIn(node);
          bindMediaGridsIn(node);
          photoActionObserver?.added(node);
        });
      });
    });
    fileInputObserver.observe(document.body, { childList: true, subtree: true });

    document.addEventListener(
      "dragstart",
      (event) => {
        const target = event.target;
        if (!(target instanceof Element)) return;
        if (target.closest?.(SELECTORS.mediaGrid)) {
          const capturedUpload = getActiveCapturedPromptUpload();
          if (capturedUpload) capturedUpload.orderTrusted = false;
        }
      },
      true,
    );
    document.addEventListener(
      "drop",
      (event) => {
        const target = event.target;
        if (!(target instanceof Element)) return;
        if (target.closest?.(SELECTORS.mediaGrid)) {
          const capturedUpload = getActiveCapturedPromptUpload();
          if (capturedUpload) capturedUpload.orderTrusted = false;
        }
      },
      true,
    );

    window.addEventListener("pagehide", () => {
      fileInputObserver.disconnect();
      revokeCapturedPromptUpload("pagehide");
    });
  }

  // --- AUTHENTICATION & STATE SYNC ---

  let homepageVisit;
  function initializeAuthState() {
    chrome.storage.local.get(["supabaseSession", "homepageVisit", "firstDraftReceipt"], ({ supabaseSession, homepageVisit: storedVisit, firstDraftReceipt }) => {
      guestDraftUsed = Boolean(firstDraftReceipt);
      homepageVisit = storedVisit;
      batchAuthUserId = supabaseSession?.user?.id || null;
      // Register model status after the initial account lookup so its first result is accepted.
      globalThis.AutoListerModels?.startContent({
        isBusy: () => isBusy || isPhoneUploadGenerateInFlight || isPhoneUploadLockInFlight || Boolean(batchComputerUploadPromise),
        onAddPhotos: addModelPhotosOnly,
        guestModel: globalThis.AutoListerListingTools && {
          setup: () => signInForListing("model"),
          resumeSetup(owner) {
            if (guestIntent?.action !== "model" || guestIntent.owner !== owner) return false;
            const intent = guestIntent;
            guestIntent = null;
            return sameListing(intent);
          },
          toggle(toggle) {
            if (isBusy || !guestListing()) return;
            listingModelReady = true;
            listingModelEnabled = !listingModelEnabled;
            photoCredits = guestDraftUsed ? 0 : 1;
            toggle.setAttribute("aria-checked", String(listingModelEnabled));
            syncBackOption();
          },
        },
        mountPhotoOptions,
      });
      void getListingPhotoController()?.restore();
      isAuthenticated = !!supabaseSession?.access_token;
      updateButtonUI();
      const purchase = globalThis.AutoListerListingTools && /^\/items\/new\/?$/.test(location.pathname)
        ? checkGuestCheckout({restoreCheckout:true}) : Promise.resolve(false);
      refreshWardrobeRewriteCapacity();
      if (isAuthenticated && !batchRecoveryCheckStarted) {
        batchRecoveryCheckStarted = true;
        // A reloaded checkout owns this same paused job. Do not mount Resume
        // over it or race an already confirmed automatic continuation.
        if (supabaseSession.user?.is_anonymous) {
          purchase.then(handled => handled || maybeShowSavedBatchRecovery()).catch(() => {});
        } else maybeShowSavedBatchRecovery().catch(() => {});
      }
    });
  }

  chrome.storage.onChanged.addListener((changes) => {
    if (changes.firstDraftReceipt) {
      guestDraftUsed = Boolean(changes.firstDraftReceipt.newValue);
      if (guestListing()) updateButtonUI();
    }
    if (changes.homepageVisit) homepageVisit = changes.homepageVisit.newValue;
    if (changes.supabaseSession) {
      const nextUserId = changes.supabaseSession.newValue?.user?.id || null;
      if (nextUserId !== batchAuthUserId) {
        singlePhoneUploadScope = null;
        document.querySelector("#quickvint-batch-tab-status [data-restore]")?.closest("#quickvint-batch-tab-status")?.remove();
        document.getElementById("quickvint-upgrade-feedback")?.remove();
        listingPhotoController?.stop();
        document.querySelector(".al-guest-result")?.remove();
        listingModelEnabled = undefined;
        listingModelReady = false;
        modelSetupAvailable = false;
        modelPending = modelSubmitting = modelCreating = false;
        photoUsageRequest++;
        photoCredits = null;
        itemPhotoSkipped = false;
        syncBackOption();
        activeGenerationOutputEditCleanup?.("account_changed");
        authActionObserver?.clear();
        batchItemTask?.controller.abort();
        revokeCapturedPromptUpload("account_changed");
        if (activePhoneUploadSessionId) closeModal({ cancelUpload: true });
        batchAuthUserId = nextUserId;
        closeBatchModal({ cleanup: false });
        batchNavigationState = null;
        batchNavigationItem = null;
        batchProgressContext = {};
        trackedBatchRecoveryId = null;
        document.getElementById(BATCH_RECOVERY_NUDGE_ID)?.remove();
        document.getElementById("quickvint-batch-tab-status")?.remove();
        batchRecoveryCheckStarted = false;
      }
      isAuthenticated = !!changes.supabaseSession.newValue?.access_token;
      if (globalThis.AutoListerListingTools && (pendingCheckout || changes.supabaseSession.oldValue?.user?.id !== nextUserId))
        void checkGuestCheckout({restoreCheckout:!!changes.supabaseSession.newValue?.user?.is_anonymous &&
          !changes.supabaseSession.oldValue?.user?.id});
      const choice = pendingGuestSubscription;
      if (!pendingCheckout && isAuthenticated && document.querySelector("#quickvint-toast .al-existing-account")) {
        const showSelection = choice?.field?.isConnected && choice.path === location.pathname &&
          choice.expires > Date.now() && !changes.supabaseSession.newValue.user?.is_anonymous;
        document.querySelector("#quickvint-toast .paywall-close")?.click();
        if (showSelection) void showLimitPaywall({
          limitCode:choice.savedItems ? "paid_batch_required" : "free_lifetime_limit",
          currentTier:"free", savedItems:choice.savedItems,
          openCheckout:{ ...choice, verifiedOwner:nextUserId },
        });
      }
      if (guestIntent && isAuthenticated && !guestIntent.owner) {
        guestIntent.owner = nextUserId;
      } else if (guestIntent && guestIntent.owner !== nextUserId) guestIntent = null;
      updateButtonUI();
      refreshWardrobeRewriteCapacity();
      if (isAuthenticated && !batchRecoveryCheckStarted) {
        batchRecoveryCheckStarted = true;
        maybeShowSavedBatchRecovery().catch(() => {});
      }
    }
    if (changes.quickvintBatchRecovery && batchNavigationItem) {
      const job = changes.quickvintBatchRecovery.newValue;
      const paused = job?.batchId === batchNavigationItem.batchId && job.ownerId === batchAuthUserId &&
        job.status === "paused" && !job.discardRequested && isCreditPauseReason(job.reason);
      if (paused !== !!batchNavigationItem.creditPause) {
        batchNavigationItem.creditPause = paused;
        batchNavigationItem.includeBackPhoto = job?.includeBackPhoto === true;
        renderBatchNavigation();
      }
    }
    if (
      changes.selectedLanguage ||
      changes.selectedTitleLanguage ||
      changes.selectedDescriptionLanguage
    ) {
      syncInlineLanguageControls();
    }
    if (changes.useEmojis || changes.userProfile) {
      syncEmojiToggleState();
    }
    if (changes[HASHTAGS_STORAGE_KEY]) {
      syncHashtagsToggleState();
    }
    if (changes[DESCRIPTION_FOOTER_STORAGE_KEY] || changes.userProfile) {
      syncDescriptionFooterButtonState();
    }
    if (changes[DESCRIPTION_LENGTH_STORAGE_KEY]) {
      syncDescriptionLengthToggleState();
    }
  });

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message?.type === "BATCH_REVIEW_STATE") {
      if (message.state?.ownerId && message.state.ownerId !== batchAuthUserId) { sendResponse({ ok: false }); return false; }
      const batchId = batchNavigationItem?.batchId || batchProgressContext.batchId;
      if (batchId === message.state?.batchId) {
        batchNavigationState = message.state;
        renderBatchNavigation();
        updateBatchReviewLinks();
      }
      sendResponse({ ok: true });
      return false;
    }
    if (message?.type === "CAN_BATCH_AUTO_FOLLOW") {
      const batchId = batchNavigationItem?.batchId || batchProgressContext.batchId;
      sendResponse({ ok: batchId === message.batchId && !batchNavigationEdited &&
        !isBatchEditingControl(document.activeElement) });
      return false;
    }
    if (message?.type === "GUEST_BATCH_FIRST_ITEM") {
      fillGuestBatchItem(message.group).then(sendResponse, () => sendResponse({ok:false}));
      return true;
    }
    if (message?.type === "BATCH_PING") {
      const controls = [SELECTORS.fileInput, SELECTORS.title, SELECTORS.description]
        .map(selector => document.querySelector(selector));
      sendResponse({ ok: window.location.pathname === "/items/new" && controls.every(control => control && !control.disabled) });
      return false;
    }

    if (message?.type === "WAIT_BATCH_MODEL_PREVIEWS") {
      const task = batchItemTask;
      if (!task?.modelWork || task.batchId !== message.batchId || task.ownerId !== batchAuthUserId ||
          task.ownerId !== message.ownerId || task.itemIndex !== message.itemIndex) {
        sendResponse({ pending: false });
        return false;
      }
      task.modelWork.then(() => sendResponse({ pending: false }), () => sendResponse({ pending: false }));
      return true;
    }

    if (message?.type === "CHECK_DRAFT") {
      const current = batchNavigationItem?.batchId === message.batchId && batchNavigationItem?.itemIndex === message.itemIndex &&
        location.pathname === "/items/new" && batchAuthUserId === message.owner;
      sendResponse({ ok: current && (batchNavigationEdited || getVisibleUploadedPhotoCount() > 0),
        empty: !isBusy && !batchNavigationEdited && isEmptyDraftForm() });
      return false;
    }
    if (message?.type === "RESTORE_DRAFT") {
      restoreDraft(message).then(sendResponse, error => sendResponse({ ok: false, error: error.message }));
      return true;
    }
    if (message?.type === "BATCH_EMPTY_TAB") {
      sendResponse({ ok: location.pathname === "/items/new" && !isBusy && !batchNavigationEdited &&
        (!batchNavigationItem || batchNavigationItem.batchId === message.batchId) && isEmptyDraftForm() });
      return false;
    }
    if (message?.type === "RUN_BATCH_ITEM") {
      runBatchItem(message)
        .then((result) => sendResponse(result))
        .catch((err) => {
          console.error("Batch item error:", err);
          sendResponse({
            ok: false,
            photoFailure: ["HOST_PHOTO_CONFIRMATION_TIMEOUT", "HOST_PHOTO_FORM_ERROR"].includes(err.batchEvidence?.errorCode),
            uploadBlocked: ["host_rate_limited", "host_access_denied"].includes(err.batchEvidence?.resultStatus),
            error: err.batchEvidence?.resultStatus === "host_rate_limited"
              ? "Vinted is limiting uploads. Wait a few minutes before resuming." : err.message || "Batch item failed.",
            diagnostics: err.batchEvidence,
          });
        });
      return true;
    }

    if (message?.type === "STOP_BATCH_ITEM") {
      if (batchItemTask?.batchId !== message.batchId) { sendResponse({ ok: false }); return false; }
      batchItemTask.controller.abort();
      sendResponse({ ok: true });
      return false;
    }

    if (message?.type === "SHOW_BATCH_RECOVERY_NUDGE") {
      if (message.ownerId && message.ownerId !== batchAuthUserId) { sendResponse({ ok: false }); return false; }
      showBatchRecoveryNudge(message.status, message.batchId, message.includeBackPhoto);
      sendResponse({ ok: true });
      return false;
    }

    if (message?.type === "CLEAR_BATCH_RECOVERY_NUDGE") {
      if (!message.ownerId || message.ownerId !== batchAuthUserId || !message.batchId) { sendResponse({ ok: false }); return false; }
      const nudge = document.getElementById(BATCH_RECOVERY_NUDGE_ID);
      if (nudge?.dataset.batchId === message.batchId) nudge.remove();
      sendResponse({ ok: true });
      return false;
    }

    if (message?.type === "SHOW_BATCH_RECOVERY") {
      if (message.showPlans && message.recovery?.ownerId === batchAuthUserId &&
          isCreditPauseReason(message.recovery.reason) && !document.getElementById(BATCH_MODAL_ID) &&
          document.querySelector("#quickvint-toast.visible.batch-checkout")) {
        sendResponse({ok:true,shown:true});
        return false;
      }
      sendResponse({ ok: true, shown: showBatchRecovery(message.recovery) });
      return false;
    }

    if (message?.type === "BATCH_PROGRESS") {
      receiveBatchProgress(message).then(result => sendResponse(result || {ok:false}), () => sendResponse({ ok: false }));
      return true;
    }

    if (message?.type === "WARDROBE_REWRITE_PING") {
      const itemId = String(message.itemId || "");
      sendResponse({ ok: isWardrobeRewriteTabReady(itemId), itemId });
      return false;
    }

    if (message?.type === "RUN_WARDROBE_REWRITE_ITEM") {
      runWardrobeRewriteItem(message)
        .then(sendResponse)
        .catch((error) =>
          sendResponse({
            ok: false,
            error: error?.message || "Wardrobe rewrite failed.",
          }),
        );
      return true;
    }

    if (message?.type === "WARDROBE_REWRITE_PROGRESS") {
      handleWardrobeRewriteProgress(message);
      sendResponse({ ok: true });
      return false;
    }

    if (message?.type === "GUEST_CHECKOUT_RETURN") {
      checkoutReturned = true;
      showPaymentConfirmation();
      pendingCheckout = true;
      void checkGuestCheckout();
      sendResponse({ok:true});
      return false;
    }
    if (message?.type === "BATCH_CHECKOUT_RETURN") {
      const resume = message.previewRevision ? continueVerifiedPreview : continuePaidBatch;
      resume(message).then(ok => sendResponse({ok}), () => sendResponse({ok:false}));
      return true;
    }
    if (message?.type === "CHECKOUT_FULFILLED") {
      if (pendingCheckout) {
        void checkGuestCheckout();
        sendResponse({ok:true});
        return false;
      }
      const paywall = document.getElementById("quickvint-toast");
      // A general profile refresh cannot dismiss a batch checkout or
      // instruct sellers in unrelated tabs to generate again.
      if (paywall?.matches(".visible.paywall:not(.batch-checkout)")) {
        paywall.querySelector(".paywall-close")?.click();
        showToast(listingText("Payment confirmed. Click Generate again."), "success");
      }
      sendResponse({ ok: true });
      return false;
    }

    return false;
  });

  // --- UI ---

  function injectStylesheet() {
    const style = document.createElement("style");
    style.textContent = `
      #${BTN_ID}, #${PHONE_BTN_ID}, #${BATCH_BTN_ID} {
        display: none;
        align-items: center;
        justify-content: center;
        gap: 7px;
        min-height: 38px;
        padding: 9px 18px;
        background: #a1a1aa;
        color: white;
        border: none;
        border-radius: 10px;
        font-size: 14px;
        font-family: var(--autolister-font-ui, system-ui, sans-serif);
        cursor: not-allowed;
        transition: transform 0.16s ease, box-shadow 0.16s ease, filter 0.16s ease, opacity 0.16s ease;
        font-weight: 650;
        line-height: 1;
        box-shadow: 0 7px 16px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.22);
        text-align: center;
        white-space: nowrap;
        position: relative;
      }

      #${BTN_ID}.is-loading .al-gen-cost { display: none; }
      #${BTN_ID} {
        /* Reserve room for the native-font loading label and its indicator. */
        min-width: 12em;
      }

      #${PHONE_BTN_ID}, #${BATCH_BTN_ID} {
        min-width: 0;
        color: var(--autolister-arch-muted, #475569);
        border: 1px solid var(--autolister-arch-line, #d9dde8);
        box-shadow: none;
      }
      #${SIGN_IN_BTN_ID} {
        display: none;
        color: var(--autolister-arch-ink, #151918);
        font: 550 13px var(--autolister-font-ui, system-ui, sans-serif);
        border: 0;
        background: transparent;
        align-items: center;
        padding: 0 6px;
        min-height: 42px;
        cursor: pointer;
      }
      #${SIGN_IN_BTN_ID}:not([hidden]) {display: flex;}
      #${SIGN_IN_BTN_ID}:hover {text-decoration: underline;}

      #${BTN_ID}:disabled, #${PHONE_BTN_ID}:disabled {
        box-shadow: 0 3px 8px rgba(var(--autolister-arch-ink-rgb, 17, 24, 39), 0.1);
        opacity: 0.82;
      }

      #${REPORT_BTN_ID} {
        display: none;
        align-items: center;
        justify-content: center;
        width: 38px;
        height: 38px;
        min-width: 38px;
        padding: 0;
        border: 1px solid var(--autolister-arch-line, #d9deea);
        border-radius: 10px;
        background: #ffffff;
        color: var(--autolister-arch-muted, #475569);
        box-shadow: 0 5px 14px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.1);
        cursor: pointer;
        transition: transform 0.16s ease, box-shadow 0.16s ease, border-color 0.16s ease, color 0.16s ease;
      }

      #${REPORT_BTN_ID}:hover {
        border-color: var(--autolister-arch-line, #a5b4fc);
        color: var(--autolister-arch-hover, #4338ca);
        box-shadow: 0 8px 18px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.16);
        transform: translateY(-1px);
      }

      #${REPORT_BTN_ID}:active {
        box-shadow: 0 4px 10px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.12);
        transform: translateY(0);
      }

      #${REPORT_BTN_ID}:disabled {
        cursor: progress;
        opacity: 0.72;
        transform: none;
      }

      #${REPORT_BTN_ID} .icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 18px;
        height: 18px;
      }

      #${REPORT_BTN_ID} svg {
        display: block;
        width: 100%;
        height: 100%;
      }

      #${PHONE_BTN_ID}.is-loading::before {
        content: "";
        width: 14px;
        height: 14px;
        border: 2px solid rgba(255, 255, 255, 0.38);
        border-top-color: #ffffff;
        border-radius: 999px;
        animation: quickvintSpin 760ms linear infinite;
      }

      #${PHONE_BTN_ID}.is-loading .icon {
        display: none !important;
      }

      .quickvint-generation-action .quickvint-mirage {
        display: none;
        align-items: center;
        justify-content: center;
        width: 30px;
        height: 17px;
        flex: 0 0 30px;
        color: #ffffff;
      }

      #${MODAL_ID} .quickvint-generation-action,
      #${BATCH_MODAL_ID} .quickvint-generation-action {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
      }

      .quickvint-generation-action .quickvint-mirage svg {
        display: block;
        width: 30px;
        height: 6.9px;
        overflow: visible;
      }

      .quickvint-generation-action .quickvint-mirage .dot {
        fill: currentColor;
        animation: quickvintMirage 1.65s linear infinite both;
        transform-box: fill-box;
        transform-origin: center;
      }

      .quickvint-generation-action .quickvint-mirage .dot:nth-child(2) {
        animation-delay: -0.33s;
      }

      .quickvint-generation-action .quickvint-mirage .dot:nth-child(3) {
        animation-delay: -0.66s;
      }

      .quickvint-generation-action .quickvint-mirage .dot:nth-child(4) {
        animation-delay: -0.99s;
      }

      .quickvint-generation-action .quickvint-mirage .dot:nth-child(5) {
        animation-delay: -1.32s;
      }

      .quickvint-generation-action.is-loading .quickvint-mirage {
        display: inline-flex;
      }

      .quickvint-generation-action.is-loading .icon {
        display: none !important;
      }

      @keyframes quickvintMirage {
        0%, 100% {
          transform: translateX(0) scale(0);
        }

        50% {
          transform: translateX(15px) scale(1);
        }

        99.999% {
          transform: translateX(30px) scale(0);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .quickvint-generation-action .quickvint-mirage .dot {
          animation-play-state: paused;
        }
      }

      @keyframes quickvintSpin {
        to {
          transform: rotate(360deg);
        }
      }

      #quickvint-batch-tab-status.has-batch-navigation { box-sizing: border-box; pointer-events: auto; flex-wrap: wrap; }
      #quickvint-batch-tab-status .batch-navigation-copy { display: grid; gap: 4px; flex: 1; min-width: 180px; }
      #quickvint-batch-tab-status .batch-navigation-copy span { color: #777493; font-size: 11px; font-weight: 500; }
      #quickvint-batch-tab-status .batch-navigation-actions { display: flex; gap: 8px; flex-wrap: wrap; }
      #quickvint-batch-tab-status button { min-height: 44px; padding: 8px 10px; border: 1px solid var(--autolister-arch-line, #dfd9f0);
        border-radius: 8px; background: #ffffffa8; color: var(--autolister-arch-action, #503a85); font-family: inherit; font-size: 12px; line-height: 1.3; font-weight: 500; cursor: pointer; }
      #quickvint-batch-tab-status button:hover { background: var(--autolister-arch-tint, #eee9fc); }
      #quickvint-batch-tab-status button:focus-visible { outline: 2px solid var(--autolister-arch-action, #7450c2); outline-offset: 2px; }
      #quickvint-batch-tab-status {
        position: relative;
        display: inline-flex;
        align-items: center;
        gap: 9px;
        width: 100%;
        max-width: 100%;
        min-height: 42px;
        margin: 8px 0 10px;
        padding: 10px 13px;
        overflow: hidden;
        border: 1px solid var(--autolister-arch-tint, #dfe1ff);
        border-radius: 12px;
        background:
          radial-gradient(circle at 94% 10%, rgba(45, 212, 191, .16), transparent 30%),
          linear-gradient(135deg, #ffffff 30%, var(--autolister-arch-canvas, #f4f3ff) 100%);
        color: var(--autolister-arch-action, #312e81);
        box-shadow: 0 8px 22px rgba(var(--autolister-arch-hover-rgb, 55, 48, 163), .10);
        font-family: var(--autolister-font-ui, system-ui, sans-serif);
        font-size: 13px;
        font-weight: 780;
        line-height: 1.2;
        transform: translateY(-4px);
        opacity: 0;
        pointer-events: none;
        transition: opacity 160ms ease, transform 160ms ease;
      }

      #quickvint-batch-tab-status.visible {
        opacity: 1;
        transform: translateY(0);
      }

      #quickvint-batch-tab-status .batch-tab-status-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: 0 0 18px;
        width: 18px;
        height: 18px;
        border-radius: 999px;
        color: #ffffff;
        font-size: 12px;
        font-weight: 900;
      }

      #quickvint-batch-tab-status .batch-tab-status-copy {
        display: flex;
        min-width: 0;
        flex-direction: column;
        gap: 3px;
      }

      #quickvint-batch-tab-status .batch-tab-status-guidance {
        color: #777493;
        font-size: 10px;
        font-weight: 650;
      }

      #quickvint-batch-tab-status.loading .batch-tab-status-icon {
        border: 2px solid rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.22);
        border-top-color: var(--autolister-arch-action, #4f46e5);
        background: transparent;
        animation: quickvintSpin 760ms linear infinite;
      }

      #quickvint-batch-tab-status.loading::after {
        position: absolute;
        right: 100%;
        bottom: 0;
        width: 38%;
        height: 3px;
        border-radius: 999px;
        background: linear-gradient(90deg, transparent, var(--autolister-arch-action, #4f46e5), #2dd4bf, transparent);
        content: "";
        animation: quickvintWardrobeRewriteProgress 1.7s ease-in-out infinite;
      }

      #quickvint-batch-tab-status.success .batch-tab-status-icon {
        background: var(--autolister-arch-positive, #16a34a);
      }

      #quickvint-batch-tab-status.error .batch-tab-status-icon {
        background: #dc2626;
      }

      @media (prefers-reduced-motion: reduce) {
        #quickvint-batch-tab-status.loading .batch-tab-status-icon,
        #quickvint-batch-tab-status.loading::after {
          animation: none;
        }
      }

      .quickvint-lang-field {
        display: none;
        align-items: center;
        width: fit-content;
        margin-top: 0;
        position: relative;
        color: var(--autolister-arch-action, #4c1d95);
        font-family: var(--autolister-font-ui, system-ui, sans-serif);
      }

      .quickvint-lang-title-host {
        display: flex !important;
        flex-direction: column;
        align-items: flex-start;
        gap: 10px;
      }
      .quickvint-lang-bloom-host { position: relative; }
      .quickvint-lang-bloom-host > label { padding-right: 108px; min-height: 32px; }
      .quickvint-lang-bloom-host > .quickvint-lang-field { position: absolute; top: 0; right: 0; }

      .quickvint-lang-trigger {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 28px;
        padding: 0 9px;
        border: 1px solid var(--autolister-arch-line, #ddd6fe);
        border-radius: 8px;
        background: var(--autolister-arch-canvas, #f8f7ff);
        color: var(--autolister-arch-action, #312e81);
        cursor: pointer;
        font-size: 12px;
        font-weight: 700;
        outline: none;
        position: relative;
      }

      .quickvint-lang-field.quickvint-lang-hint .quickvint-lang-trigger {
        background: linear-gradient(180deg, #ffffff 0%, var(--autolister-arch-canvas, #f7f5ff) 100%);
        border-color: var(--autolister-arch-focus, #a78bfa);
        box-shadow: 0 1px 2px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.08);
      }

      .quickvint-lang-field.quickvint-lang-hint.open .quickvint-lang-trigger,
      .quickvint-lang-field.quickvint-lang-hint .quickvint-lang-trigger:hover,
      .quickvint-lang-field.quickvint-lang-hint .quickvint-lang-trigger:focus-visible {
        box-shadow: 0 1px 2px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.08);
      }

      .quickvint-lang-field.quickvint-lang-hint .quickvint-lang-trigger::before {
        content: "";
        position: absolute;
        inset: -4px;
        border: 2px solid rgba(var(--autolister-arch-action-rgb, 124, 58, 237), 0.22);
        border-radius: 12px;
        opacity: 0;
        pointer-events: none;
        transform: scale(0.88);
        transform-origin: center;
        animation: quickvintLangHintPulse 1800ms cubic-bezier(0.22, 1, 0.36, 1) infinite;
        will-change: transform, opacity;
      }

      .quickvint-lang-field.quickvint-lang-hint.open .quickvint-lang-trigger::before,
      .quickvint-lang-field.quickvint-lang-hint .quickvint-lang-trigger:hover::before,
      .quickvint-lang-field.quickvint-lang-hint .quickvint-lang-trigger:focus-visible::before {
        animation: none;
        opacity: 0;
      }

      @keyframes quickvintLangHintPulse {
        0%, 100% {
          opacity: 0;
          transform: scale(0.88);
        }
        18% {
          opacity: 1;
          transform: scale(1);
        }
        54% {
          opacity: 0;
          transform: scale(1.18);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .quickvint-lang-field.quickvint-lang-hint .quickvint-lang-trigger::before {
          animation: none;
        }
      }

      .quickvint-lang-trigger::after {
        content: "";
        width: 6px;
        height: 6px;
        border-right: 1.5px solid currentColor;
        border-bottom: 1.5px solid currentColor;
        transform: rotate(45deg) translateY(-2px);
      }

      .quickvint-lang-menu {
        display: none;
        position: fixed;
        z-index: 2147483647;
        min-width: 92px;
        max-height: 240px;
        overflow-y: auto;
        padding: 2px 0;
        border: 1px solid var(--autolister-arch-line, #c7d2fe);
        border-radius: 6px;
        background: #ffffff;
        box-shadow: 0 8px 18px rgba(var(--autolister-arch-ink-rgb, 17, 24, 39), 0.14);
      }

      .quickvint-lang-field.open .quickvint-lang-menu {
        display: block;
      }

      .quickvint-lang-option {
        display: flex;
        align-items: center;
        gap: 7px;
        width: 100%;
        margin: 0;
        padding: 6px 9px;
        border: 0 !important;
        border-radius: 0;
        background: transparent !important;
        box-shadow: none !important;
        color: var(--autolister-arch-ink, #1f2937);
        cursor: pointer;
        font-family: var(--autolister-font-ui, system-ui, sans-serif);
        font-size: 12px;
        font-weight: 700;
        line-height: 1.2;
        text-align: left;
        appearance: none;
        -webkit-appearance: none;
        transition: background-color 120ms ease, color 120ms ease;
      }

      .quickvint-lang-option.active {
        background: var(--autolister-arch-tint, #eef2ff);
        color: var(--autolister-arch-hover, #3730a3);
      }

      .quickvint-lang-option:hover {
        background: var(--autolister-arch-canvas, #f6f7ff) !important;
        color: var(--autolister-arch-action, #312e81);
      }

      .quickvint-lang-field img {
        width: 16px;
        height: 11px;
        border-radius: 2px;
        object-fit: cover;
        box-shadow: 0 0 0 1px rgba(var(--autolister-arch-ink-rgb, 17, 24, 39), 0.08);
      }

      #${BTN_ID}:not(:disabled):hover, #${PHONE_BTN_ID}:not(:disabled):hover {
        box-shadow: 0 10px 22px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.3);
        filter: brightness(1.05);
        transform: translateY(-1px);
      }

      #${BTN_ID}:not(:disabled):active, #${PHONE_BTN_ID}:not(:disabled):active {
        box-shadow: 0 5px 12px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.24);
        filter: brightness(0.98);
        transform: translateY(0);
      }

      #${BTN_ID} .icon, #${PHONE_BTN_ID} .icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 17px;
        height: 17px;
        flex: 0 0 17px;
      }

      #${BTN_ID} .icon svg, #${PHONE_BTN_ID} .icon svg {
        display: block;
        width: 100%;
        height: 100%;
      }

      #${REPORT_MODAL_ID} {
        position: fixed;
        inset: 0;
        z-index: 2147483646;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 20px;
        background: rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.36);
        font-family: var(--autolister-font-ui, system-ui, sans-serif);
      }

      #${REPORT_MODAL_ID}.visible {
        display: flex;
      }

      #${REPORT_MODAL_ID} .quickvint-report-card {
        width: min(420px, 100%);
        padding: 18px;
        border: 1px solid rgba(var(--autolister-arch-action-rgb, 148, 163, 184), 0.28);
        border-radius: 14px;
        background: #ffffff;
        color: var(--autolister-arch-ink, #111827);
        box-shadow: 0 24px 60px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.24);
      }

      #${REPORT_MODAL_ID} .quickvint-report-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 14px;
      }

      #${REPORT_MODAL_ID} .quickvint-report-title {
        margin: 0;
        font-size: 18px;
        font-weight: 800;
        line-height: 1.25;
        color: var(--autolister-arch-ink, #0f172a);
      }

      #${REPORT_MODAL_ID} .quickvint-report-copy {
        margin: 7px 0 16px;
        color: var(--autolister-arch-muted, #475569);
        font-size: 13px;
        line-height: 1.45;
      }

      #${REPORT_MODAL_ID} .quickvint-report-close {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 30px;
        height: 30px;
        border: 0;
        border-radius: 8px;
        background: transparent;
        color: var(--autolister-arch-muted, #64748b);
        cursor: pointer;
        font-size: 22px;
        line-height: 1;
      }

      #${REPORT_MODAL_ID} .quickvint-report-close:hover {
        background: var(--autolister-arch-stone, #f1f5f9);
        color: var(--autolister-arch-ink, #0f172a);
      }

      #${REPORT_MODAL_ID} .quickvint-report-label {
        display: block;
        margin: 0 0 7px;
        color: var(--autolister-arch-ink, #334155);
        font-size: 12px;
        font-weight: 760;
      }

      #${REPORT_MODAL_ID} .quickvint-report-select,
      #${REPORT_MODAL_ID} .quickvint-report-textarea {
        width: 100%;
        border: 1px solid var(--autolister-arch-line, #cbd5e1);
        border-radius: 10px;
        background: #ffffff;
        color: var(--autolister-arch-ink, #0f172a);
        font: inherit;
        font-size: 14px;
        outline: none;
        transition: border-color 0.14s ease, box-shadow 0.14s ease;
      }

      #${REPORT_MODAL_ID} .quickvint-report-select {
        height: 40px;
        margin-bottom: 13px;
        padding: 0 11px;
      }

      #${REPORT_MODAL_ID} .quickvint-report-textarea {
        min-height: 104px;
        resize: vertical;
        padding: 11px;
        line-height: 1.4;
      }

      #${REPORT_MODAL_ID} .quickvint-report-select:focus,
      #${REPORT_MODAL_ID} .quickvint-report-textarea:focus {
        border-color: var(--autolister-arch-action, #6366f1);
        box-shadow: 0 0 0 3px rgba(var(--autolister-arch-action-rgb, 99, 102, 241), 0.14);
      }

      #${REPORT_MODAL_ID} .quickvint-report-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 15px;
      }

      #${REPORT_MODAL_ID} .quickvint-report-secondary,
      #quickvint-upgrade-feedback {box-sizing:border-box;width:min(100%,430px);margin:12px 0;padding:16px;color:var(--autolister-arch-action, #222934);background:white;border:1px solid #d8dce1;border-radius:14px;font:14px/1.4 system-ui,sans-serif;}
      #quickvint-upgrade-feedback header {display:flex;align-items:center;gap:7px;font-size:13px;font-weight:600;color:#495361;}
      #quickvint-upgrade-feedback header img {width:24px;height:24px;}
      #quickvint-upgrade-feedback h2 {font:700 20px/1.25 system-ui,sans-serif;margin:10px 0 12px;}
      #quickvint-upgrade-feedback .feedback-reasons, #quickvint-upgrade-feedback form {display:flex;flex-wrap:wrap;gap:6px;}
      #quickvint-upgrade-feedback form {width:100%;}
      #quickvint-upgrade-feedback input {min-width:0;width:auto;flex:1;padding:8px;border:1px solid #a4acb6;border-radius:8px;}
      #quickvint-upgrade-feedback button {cursor:pointer;text-align:start;white-space:normal;color:var(--autolister-arch-action, #26313f);border:1px solid #cdd3da;border-radius:9px;background:var(--autolister-arch-canvas, #f8f9fb);padding:9px 11px;font:inherit;}
      #quickvint-upgrade-feedback button:hover {background:var(--autolister-arch-canvas, #f0f0ff);border-color:var(--autolister-arch-focus, #aaa8f0);}
      #quickvint-upgrade-feedback button:focus-visible {outline:2px solid var(--autolister-arch-action, #544ad6);outline-offset:2px;}
      #quickvint-upgrade-feedback .feedback-close {margin-inline-start:auto;background:transparent;border:0;font-size:22px;line-height:1;padding:4px 8px;}
      #${REPORT_MODAL_ID} .quickvint-report-submit {
        height: 38px;
        padding: 0 14px;
        border-radius: 10px;
        font-size: 14px;
        font-weight: 760;
        cursor: pointer;
      }

      #${REPORT_MODAL_ID} .quickvint-report-secondary {
        border: 1px solid var(--autolister-arch-line, #d7dce7);
        background: #ffffff;
        color: var(--autolister-arch-ink, #334155);
      }

      #${REPORT_MODAL_ID} .quickvint-report-submit {
        border: 0;
        background: ${PRIMARY_BUTTON_BACKGROUND};
        color: #ffffff;
        box-shadow: 0 8px 18px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.24);
      }

      #${REPORT_MODAL_ID} .quickvint-report-submit:disabled {
        cursor: progress;
        opacity: 0.75;
      }

      #${DESCRIPTION_FOOTER_MODAL_ID} {
        position: fixed;
        inset: 0;
        z-index: 2147483646;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 20px;
        background: rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.36);
        font-family: var(--autolister-font-ui, system-ui, sans-serif);
      }

      #${DESCRIPTION_FOOTER_MODAL_ID}.visible {
        display: flex;
      }

      #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-card {
        width: min(440px, 100%);
        padding: 18px;
        border: 1px solid rgba(var(--autolister-arch-action-rgb, 148, 163, 184), 0.28);
        border-radius: 14px;
        background: #ffffff;
        color: var(--autolister-arch-ink, #111827);
        box-shadow: 0 24px 60px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.24);
      }

      #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 14px;
      }

      #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-title {
        margin: 0;
        color: var(--autolister-arch-ink, #0f172a);
        font-size: 18px;
        font-weight: 800;
        line-height: 1.25;
      }

      #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-copy,
      #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-status {
        margin: 7px 0 14px;
        color: var(--autolister-arch-muted, #475569);
        font-size: 13px;
        line-height: 1.45;
      }

      #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-copy {
        padding-left: 18px;
      }

      #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-copy li {
        margin: 2px 0;
      }

      #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-close {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 30px;
        height: 30px;
        border: 0;
        border-radius: 8px;
        background: transparent;
        color: var(--autolister-arch-muted, #64748b);
        cursor: pointer;
        font-size: 22px;
        line-height: 1;
      }

      #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-close:hover {
        background: var(--autolister-arch-stone, #f1f5f9);
        color: var(--autolister-arch-ink, #0f172a);
      }

      #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-label {
        display: block;
        margin: 0 0 7px;
        color: var(--autolister-arch-ink, #334155);
        font-size: 12px;
        font-weight: 760;
      }

      #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-textarea {
        width: 100%;
        min-height: 126px;
        resize: vertical;
        padding: 11px;
        border: 1px solid var(--autolister-arch-line, #cbd5e1);
        border-radius: 10px;
        background: #ffffff;
        color: var(--autolister-arch-ink, #0f172a);
        font: inherit;
        font-size: 14px;
        line-height: 1.4;
        outline: none;
        transition: border-color 0.14s ease, box-shadow 0.14s ease;
      }

      #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-textarea:focus {
        border-color: var(--autolister-arch-action, #6366f1);
        box-shadow: 0 0 0 3px rgba(var(--autolister-arch-action-rgb, 99, 102, 241), 0.14);
      }

      #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-textarea:disabled {
        background: var(--autolister-arch-canvas, #f8fafc);
        color: var(--autolister-arch-muted, #64748b);
        cursor: not-allowed;
      }

      #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-meta {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        min-height: 18px;
        margin-top: 7px;
        color: var(--autolister-arch-muted, #64748b);
        font-size: 12px;
        line-height: 1.35;
      }

      #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-status[data-state="error"] {
        color: #b45309;
      }

      #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 15px;
      }

      #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-secondary,
      #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-clear,
      #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-save {
        height: 38px;
        padding: 0 14px;
        border-radius: 10px;
        font-size: 14px;
        font-weight: 760;
        cursor: pointer;
      }

      #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-secondary,
      #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-clear {
        border: 1px solid var(--autolister-arch-line, #d7dce7);
        background: #ffffff;
        color: var(--autolister-arch-ink, #334155);
      }

      #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-save {
        border: 0;
        background: ${PRIMARY_BUTTON_BACKGROUND};
        color: #ffffff;
        box-shadow: 0 8px 18px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.24);
      }

      #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-save:disabled,
      #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-clear:disabled {
        cursor: not-allowed;
        opacity: 0.55;
      }

      /* Modal Styles */
      #${MODAL_ID} {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.48);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 9999;
        font-family: var(--autolister-font-ui, system-ui, sans-serif);
        animation: fadeIn 0.2s ease-out;
      }

      @keyframes fadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
      }

      @keyframes slideUp {
        from { transform: translateY(10px); opacity: 0; }
        to { transform: translateY(0); opacity: 1; }
      }

      #${MODAL_ID} .modal-content {
        background: white;
        padding: 32px;
        border-radius: 20px;
        text-align: center;
        max-width: 430px;
        width: 90%;
        max-height: calc(100vh - 32px);
        overflow-y: auto;
        box-shadow: 0 18px 42px -12px rgba(0, 0, 0, 0.32);
        animation: slideUp 0.3s ease-out;
        position: relative;
      }

      #${MODAL_ID} .close-x {
        position: absolute;
        top: 16px;
        right: 16px;
        width: 32px;
        height: 32px;
        border-radius: 50%;
        background: transparent;
        border: none;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s ease;
        color: #9ca3af;
        font-size: 24px;
        line-height: 1;
        padding: 0;
      }

      #${MODAL_ID} .close-x:hover {
        background: var(--autolister-arch-stone, #f3f4f6);
        color: var(--autolister-arch-ink, #374151);
      }

      #${MODAL_ID} .modal-header {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        margin-bottom: 8px;
      }

      #${MODAL_ID} .feature-pill {
        background: var(--autolister-arch-tint, #dcfce7);
        color: #166534;
        padding: 4px 10px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.02em;
        border: 1px solid var(--autolister-arch-tint, #bbf7d0);
      }

      #${MODAL_ID} h3 {
        margin: 0;
        font-size: 22px;
        font-weight: 700;
        color: var(--autolister-arch-ink, #111827);
        letter-spacing: -0.02em;
      }

      #${MODAL_ID} .subtitle {
        font-size: 14px;
        color: var(--autolister-arch-muted, #6b7280);
        margin: 0 0 32px 0;
      }

      #${MODAL_ID} .qr-container {
        margin: 0 auto 24px;
        padding: 12px;
        background: white;
        border-radius: 20px;
        box-shadow: 0 4px 20px rgba(0,0,0,0.06);
        display: inline-block;
        border: 1px solid var(--autolister-arch-stone, #f3f4f6);
      }

      #${MODAL_ID} #qr-code {
        display: block;
        border-radius: 12px;
        width: 180px;
        height: 180px;
      }

      #${MODAL_ID} .instruction {
        margin: 0 0 24px 0;
        color: #4b5563;
        font-size: 14px;
        line-height: 1.5;
      }

      #${MODAL_ID} #quickvint-phone-model { margin: 12px 0 0; text-align: left; }
      #${MODAL_ID} #quickvint-phone-model:empty { display: none; }
      #${MODAL_ID} #quickvint-phone-model:not(:empty) + .modal-buttons { margin-top: 12px; }
      #${MODAL_ID} .modal-buttons .generate-btn { flex: 1.65; flex-wrap: wrap; gap: 5px; padding-inline: 8px; }
      #${MODAL_ID} .modal-buttons .close-btn { padding-inline: 8px; }
      #${MODAL_ID} .al-gen-cost { font-size: 12px; font-weight: 450; white-space: nowrap; }
      @media (max-width: 500px) {
        #${MODAL_ID} .al-gen-cost { flex-basis: 100%; }
      }
      @media (min-width: 501px) {
        #${MODAL_ID} .al-gen-cost::before { content: "· "; }
      }
      #${MODAL_ID}:not(:has([data-creating])) .generate-btn:disabled .al-gen-cost { display: none; }
      #${MODAL_ID} .modal-buttons {
        display: flex;
        gap: 12px;
        justify-content: center;
        margin-top: 32px;
      }

      #${MODAL_ID} .close-btn, #${MODAL_ID} .generate-btn {
        flex: 1;
        padding: 12px 20px;
        border-radius: 12px;
        cursor: pointer;
        font-weight: 600;
        font-size: 14px;
        transition: all 0.2s ease;
        border: none;
      }

      #${MODAL_ID} .close-btn {
        background: white;
        color: var(--autolister-arch-ink, #374151);
        border: 1px solid var(--autolister-arch-line, #e5e7eb);
      }

      #${MODAL_ID} .generate-btn {
        background: ${PRIMARY_BUTTON_BACKGROUND};
        color: white;
        box-shadow: 0 4px 12px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.25);
      }

      #${MODAL_ID} .close-btn:hover {
        background: var(--autolister-arch-canvas, #f9fafb);
        border-color: var(--autolister-arch-line, #d1d5db);
      }

      #${MODAL_ID}[data-guest] .generate-btn:disabled:not([aria-busy="true"]) {
        background: #e8edea;
        color: #53605a;
        box-shadow: none;
        cursor: not-allowed;
      }

      #${MODAL_ID}[data-guest] .generate-btn:disabled .icon svg {fill:currentColor}
      #${MODAL_ID} .generate-btn:enabled:hover {
        background: ${PRIMARY_BUTTON_BACKGROUND};
        filter: brightness(1.05);
        transform: translateY(-1px);
        box-shadow: 0 6px 16px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.35);
      }

      #${MODAL_ID} .status {
        margin-top: 0;
        padding: 8px 16px;
        font-size: 13px;
        color: var(--autolister-arch-muted, #6b7280);
        background: var(--autolister-arch-canvas, #f9fafb);
        border-radius: 99px;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        border: 1px solid var(--autolister-arch-stone, #f3f4f6);
      }

      #${MODAL_ID} .status.waiting {
        color: var(--autolister-arch-action, #4f46e5);
        background: var(--autolister-arch-tint, #eef2ff);
        border-color: var(--autolister-arch-tint, #e0e7ff);
      }

      #${MODAL_ID} .status.waiting::before {
        content: '';
        width: 8px;
        height: 8px;
        background: currentColor;
        border-radius: 50%;
        animation: pulse 1.5s ease-in-out infinite;
      }

      #${MODAL_ID} .status.ready {
        color: var(--autolister-arch-positive, #047857);
        background: var(--autolister-arch-tint, #ecfdf5);
        border-color: #a7f3d0;
        box-shadow: 0 6px 18px rgba(var(--autolister-arch-positive-rgb, 16, 185, 129), 0.12);
        animation: statusReadyPop 0.34s cubic-bezier(0.2, 0.85, 0.25, 1.35);
      }

      @media (prefers-reduced-motion:no-preference) {
        #${MODAL_ID}:has(.status.ready) .generate-btn:not(:disabled) {
          animation: al-button-cue 1s ease-out 2;
        }
      }
      #${MODAL_ID} .status.ready::before {
        content: '✓';
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 18px;
        height: 18px;
        border-radius: 999px;
        background: var(--autolister-arch-positive, #10b981);
        color: white;
        font-size: 12px;
        font-weight: 800;
        line-height: 1;
        box-shadow: 0 4px 10px rgba(var(--autolister-arch-positive-rgb, 16, 185, 129), 0.24);
      }

      #${MODAL_ID} .status-count {
        font-weight: 900;
      }

      @keyframes pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.4; }
      }

      @keyframes statusReadyPop {
        0% { transform: translateY(2px) scale(0.96); opacity: 0.72; }
        70% { transform: translateY(-1px) scale(1.025); opacity: 1; }
        100% { transform: translateY(0) scale(1); opacity: 1; }
      }

      #${MODAL_ID}[data-guest] .phone-previews:has(.preview-empty) {
        display: none;
      }
      #${MODAL_ID} .phone-previews {
        height: 50px;
        margin: 0 0 14px;
        padding: 8px 10px;
        background: var(--autolister-arch-canvas, #f9fafb);
        border: 1px solid #eef0f3;
        border-radius: 12px;
        display: flex;
        align-items: center;
        gap: 10px;
        overflow: hidden;
      }

      #${MODAL_ID} .preview-header {
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        flex: 0 0 54px;
        color: var(--autolister-arch-ink, #374151);
        font-size: 11px;
        font-weight: 700;
        line-height: 1.2;
      }

      #${MODAL_ID} .preview-extra {
        color: var(--autolister-arch-muted, #6b7280);
        font-weight: 600;
        margin-top: 3px;
      }

      #${MODAL_ID} .preview-grid {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
        flex: 1;
        overflow: hidden;
      }

      #${MODAL_ID} .preview-empty {
        display: flex;
        align-items: center;
        gap: 8px;
        color: var(--autolister-arch-muted, #6b7280);
        font-size: 12px;
        font-weight: 600;
        white-space: nowrap;
      }

      #${MODAL_ID} .waiting-dots,
      #${BATCH_MODAL_ID} .waiting-dots {
        display: inline-flex;
        width: 18px;
        margin-left: 1px;
      }

      #${MODAL_ID} .waiting-dots span,
      #${BATCH_MODAL_ID} .waiting-dots span {
        animation: waitingDot 1.15s ease-in-out infinite;
      }

      #${MODAL_ID} .waiting-dots span:nth-child(2),
      #${BATCH_MODAL_ID} .waiting-dots span:nth-child(2) {
        animation-delay: 0.16s;
      }

      #${MODAL_ID} .waiting-dots span:nth-child(3),
      #${BATCH_MODAL_ID} .waiting-dots span:nth-child(3) {
        animation-delay: 0.32s;
      }

      @keyframes waitingDot {
        0%, 80%, 100% { opacity: 0.28; }
        40% { opacity: 1; }
      }

      #${MODAL_ID} .preview-pulse {
        width: 28px;
        height: 28px;
        border-radius: 8px;
        background: linear-gradient(90deg, var(--autolister-arch-tint, #eef2ff) 0%, var(--autolister-arch-canvas, #f8fafc) 45%, var(--autolister-arch-tint, #eef2ff) 100%);
        background-size: 200% 100%;
        border: 1px solid var(--autolister-arch-tint, #e0e7ff);
        animation: previewShimmer 1.4s ease-in-out infinite;
      }

      #${MODAL_ID} .preview-dot {
        width: 5px;
        height: 5px;
        border-radius: 999px;
        background: var(--autolister-arch-focus, #818cf8);
        animation: pulse 1.4s ease-in-out infinite;
      }

      @keyframes previewShimmer {
        0% { background-position: 100% 0; }
        100% { background-position: -100% 0; }
      }

      #${MODAL_ID} .preview-thumb {
        flex: 0 0 32px;
        width: 32px;
        height: 32px;
        object-fit: cover;
        border-radius: 6px;
        border: 1px solid var(--autolister-arch-line, #e5e7eb);
        background: white;
        opacity: 0;
        transform: translateY(4px) scale(0.96);
        animation: previewIn 0.22s ease-out forwards;
      }

      #${MODAL_ID} .preview-more {
        flex: 0 0 auto;
        color: var(--autolister-arch-muted, #6b7280);
        font-size: 12px;
        font-weight: 700;
        padding: 0 2px;
      }

      @keyframes previewIn {
        to {
          opacity: 1;
          transform: translateY(0) scale(1);
        }
      }

      #${BATCH_MODAL_ID} {
        position: fixed;
        inset: 0;
        width: 100vw;
        height: 100vh;
        background: rgba(var(--autolister-arch-ink-rgb, 17, 24, 39), 0.46);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 2147483646;
        font-family: var(--autolister-font-ui, system-ui, sans-serif);
        animation: fadeIn 0.2s ease-out;
      }

      #${BATCH_MODAL_ID} .batch-content {
        width: min(760px, calc(100vw - 28px));
        max-height: calc(100vh - 28px);
        overflow: auto;
        background: var(--autolister-arch-canvas, #fbfcff);
        border: 1px solid rgba(var(--autolister-arch-line-rgb, 229, 231, 235), 0.9);
        border-radius: 16px;
        box-shadow: 0 22px 54px rgba(var(--autolister-arch-ink-rgb, 17, 24, 39), 0.24);
        padding: 18px;
        color: var(--autolister-arch-ink, #111827);
        animation: slideUp 0.24s ease-out;
      }

      #${BATCH_MODAL_ID} .batch-topbar {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
        margin-bottom: 18px;
      }

      #${BATCH_MODAL_ID} .batch-title {
        margin: 0 0 5px;
        font-size: 20px;
        font-weight: 800;
        letter-spacing: 0;
      }

      #${BATCH_MODAL_ID} .batch-title-row {
        display: flex;
        align-items: flex-start;
        flex-direction: column;
        gap: 3px;
      }

      #${BATCH_MODAL_ID} .batch-title-row .batch-title {
        margin: 0;
      }

      #${BATCH_MODAL_ID} .batch-subtitle {
        margin: 0;
        color: var(--autolister-arch-muted, #6b7280);
        font-size: 13px;
        line-height: 1.45;
      }

      #${BATCH_MODAL_ID} .batch-close {
        flex: 0 0 auto;
        width: 32px;
        height: 32px;
        border: 0;
        border-radius: 8px;
        background: var(--autolister-arch-stone, #f3f4f6);
        color: #4b5563;
        cursor: pointer;
        font-size: 22px;
        line-height: 1;
      }

      #${BATCH_MODAL_ID} .batch-close:hover {
        background: var(--autolister-arch-line, #e5e7eb);
        color: var(--autolister-arch-ink, #111827);
      }

      #${BATCH_MODAL_ID} .batch-layout {
        display: grid;
        grid-template-columns: 204px minmax(0, 1fr);
        gap: 16px;
        align-items: start;
      }

      #${BATCH_MODAL_ID} .batch-qr {
        padding: 12px;
        border: 1px solid var(--autolister-arch-line, #e5e7eb);
        border-radius: 12px;
        background: #ffffff;
        text-align: center;
      }

      #${BATCH_MODAL_ID} .batch-qr img {
        width: 164px;
        height: 164px;
        border-radius: 8px;
        background: #ffffff;
      }

      #${BATCH_MODAL_ID} .batch-status {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-height: 32px;
        margin: 0 0 14px;
        padding: 7px 12px;
        border: 1px solid var(--autolister-arch-tint, #e0e7ff);
        border-radius: 999px;
        background: var(--autolister-arch-tint, #eef2ff);
        color: var(--autolister-arch-action, #4f46e5);
        font-size: 12px;
        font-weight: 750;
      }

      #${BATCH_MODAL_ID} .batch-status::before {
        content: "";
        width: 7px;
        height: 7px;
        border-radius: 999px;
        background: currentColor;
        animation: pulse 1.4s ease-in-out infinite;
      }

      #${BATCH_MODAL_ID} .batch-status.done {
        border-color: var(--autolister-arch-tint, #bbf7d0);
        background: var(--autolister-arch-tint, #ecfdf5);
        color: var(--autolister-arch-positive, #047857);
      }

      #${BATCH_MODAL_ID} .batch-section-label {
        margin: 0 0 8px;
        color: var(--autolister-arch-ink, #374151);
        font-size: 12px;
        font-weight: 850;
      }

      #${BATCH_MODAL_ID} .batch-helper {
        margin: 9px 0 0;
        color: var(--autolister-arch-muted, #6b7280);
        font-size: 12px;
        line-height: 1.42;
      }

      #${BATCH_MODAL_ID} .batch-helper + .batch-section-label {
        margin-top: 14px;
      }

      #${BATCH_MODAL_ID} .batch-strip {
        min-height: 112px;
        padding: 10px;
        border: 1px solid var(--autolister-arch-line, #e5e7eb);
        border-radius: 12px;
        background: #ffffff;
        display: flex;
        align-items: center;
        gap: 8px;
        overflow-x: auto;
      }

      #${BATCH_MODAL_ID} .batch-empty {
        width: 100%;
        color: var(--autolister-arch-muted, #6b7280);
        text-align: center;
        font-size: 13px;
        font-weight: 650;
      }

      #${BATCH_MODAL_ID} .batch-photo-wrap {
        flex: 0 0 auto;
        display: flex;
        align-items: center;
        gap: 8px;
      }

      #${BATCH_MODAL_ID} .batch-photo {
        position: relative;
        width: 82px;
        height: 96px;
        border-radius: 9px;
        overflow: hidden;
        background: var(--autolister-arch-stone, #f3f4f6);
        border: 1px solid var(--autolister-arch-line, #e5e7eb);
      }

      #${BATCH_MODAL_ID} .batch-photo img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }

      #${BATCH_MODAL_ID} .batch-photo-badge {
        position: absolute;
        left: 6px;
        top: 6px;
        padding: 3px 6px;
        border-radius: 999px;
        background: rgba(var(--autolister-arch-ink-rgb, 17, 24, 39), 0.74);
        color: #ffffff;
        font-size: 10px;
        font-weight: 800;
      }

      #${BATCH_MODAL_ID} .batch-gallery {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(86px, 1fr));
        gap: 10px;
        margin-top: 10px;
      }

      #${BATCH_MODAL_ID} .batch-gallery .batch-photo-wrap {
        display: block;
      }

      #${BATCH_MODAL_ID} .batch-gallery .batch-photo {
        width: 100%;
        height: auto;
        aspect-ratio: 1 / 1.18;
        cursor: pointer;
        border: 2px solid var(--autolister-arch-line, #e5e7eb);
        background: #ffffff;
        transition: border-color 120ms ease, box-shadow 120ms ease, opacity 120ms ease, transform 120ms ease;
      }

      #${BATCH_MODAL_ID} .batch-gallery .batch-photo.selected {
        border-color: var(--autolister-arch-action, #4f46e5);
        box-shadow: 0 0 0 3px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.16);
        transform: translateY(-1px);
      }

      #${BATCH_MODAL_ID} .batch-gallery .batch-photo.marked {
        opacity: 0.38;
        filter: grayscale(0.35);
        cursor: default;
      }

      #${BATCH_MODAL_ID} .batch-select-check {
        position: absolute;
        right: 7px;
        top: 7px;
        width: 22px;
        height: 22px;
        border-radius: 999px;
        border: 2px solid #ffffff;
        background: rgba(var(--autolister-arch-ink-rgb, 17, 24, 39), 0.4);
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 13px;
        font-weight: 900;
        box-shadow: 0 3px 8px rgba(var(--autolister-arch-ink-rgb, 17, 24, 39), 0.18);
      }

      #${BATCH_MODAL_ID} .batch-gallery .batch-photo.selected .batch-select-check {
        background: var(--autolister-arch-action, #4f46e5);
      }

      #${BATCH_MODAL_ID}.organizing .batch-review.is-all-grouped .batch-gallery-section { display: none; }
      #${BATCH_MODAL_ID} .batch-select-photo {
        position: absolute; inset: 0; width: 100%; height: 100%; padding: 0;
        border: 0; background: transparent; cursor: pointer;
      }
      #${BATCH_MODAL_ID} .batch-photo:has(.batch-select-photo:focus-visible) {
        outline: 3px solid #006970; outline-offset: 2px;
      }
      #${BATCH_MODAL_ID} .batch-inline-actions {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
        margin-top: 14px;
      }

      #${BATCH_MODAL_ID} .batch-selection-count {
        color: var(--autolister-arch-muted, #6b7280);
        font-size: 12px;
        font-weight: 750;
        margin-right: auto;
      }

      #${BATCH_MODAL_ID} .batch-groups {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
        gap: 10px;
        margin-top: 12px;
      }

      #${BATCH_MODAL_ID} .batch-item-card {
        min-width: 0;
        border: 1px solid var(--autolister-arch-line, #e5e7eb);
        border-radius: 12px;
        background: #ffffff;
        padding: 10px;
        box-shadow: 0 1px 2px rgba(var(--autolister-arch-ink-rgb, 17, 24, 39), 0.04);
      }

      #${BATCH_MODAL_ID} .batch-item-title {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        margin: 0 0 9px;
        color: var(--autolister-arch-ink, #111827);
        font-size: 12px;
        font-weight: 850;
      }

      #${BATCH_MODAL_ID} .batch-item-count {
        color: var(--autolister-arch-muted, #6b7280);
        font-size: 11px;
        font-weight: 750;
      }

      #${BATCH_MODAL_ID} .batch-ungroup {
        border: 0;
        background: transparent;
        color: var(--autolister-arch-action, #4f46e5);
        cursor: pointer;
        font-size: 11px;
        font-weight: 850;
        padding: 0;
      }

      #${BATCH_MODAL_ID} .batch-item-photos {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      #${BATCH_MODAL_ID} .batch-item-card .batch-photo-wrap {
        display: block;
      }

      #${BATCH_MODAL_ID} .batch-item-card .batch-photo {
        width: 70px;
        height: 84px;
      }

      #${BATCH_MODAL_ID} .batch-actions {
        display: flex;
        gap: 10px;
        justify-content: flex-end;
        margin-top: 18px;
      }

      #${BATCH_MODAL_ID} .batch-actions button,
      #${BATCH_MODAL_ID} .batch-inline-actions button {
        min-height: 36px;
        width: auto;
        padding: 0 12px;
        border-radius: 8px;
        border: 1px solid var(--autolister-arch-line, #d1d5db);
        background: #ffffff;
        color: var(--autolister-arch-ink, #111827);
        cursor: pointer;
        font-size: 13px;
        font-weight: 800;
      }

      #${BATCH_MODAL_ID} .batch-actions button:hover:not(:disabled),
      #${BATCH_MODAL_ID} .batch-inline-actions button:hover:not(:disabled) {
        background: var(--autolister-arch-canvas, #f9fafb);
        border-color: #9ca3af;
      }

      #${BATCH_MODAL_ID} .batch-actions .primary {
        border-color: var(--autolister-arch-action, #4f46e5);
        background: ${PRIMARY_BUTTON_BACKGROUND};
        color: #ffffff;
        box-shadow: 0 8px 18px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.22);
      }

      #${BATCH_MODAL_ID} .batch-inline-actions .primary {
        border-color: var(--autolister-arch-action, #4f46e5);
        background: ${PRIMARY_BUTTON_BACKGROUND};
        color: #ffffff;
        box-shadow: 0 8px 18px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.18);
      }

      #${BATCH_MODAL_ID} .batch-actions .primary:hover:not(:disabled),
      #${BATCH_MODAL_ID} .batch-inline-actions .primary:hover:not(:disabled) {
        background: ${PRIMARY_BUTTON_BACKGROUND};
        border-color: var(--autolister-arch-hover, #4338ca);
        filter: brightness(1.05);
      }

      #${BATCH_MODAL_ID} .batch-actions button:disabled {
        cursor: not-allowed;
        opacity: 0.58;
        box-shadow: none;
      }

      #${BATCH_MODAL_ID} .batch-body {
        min-height: 0;
      }

      #${BATCH_MODAL_ID} .batch-review {
        min-height: 0;
      }

      #${BATCH_MODAL_ID} .batch-gallery {
        grid-template-columns: repeat(auto-fill, minmax(68px, 1fr));
        gap: 8px;
        max-height: min(48vh, 430px);
        overflow: auto;
        padding-right: 2px;
      }

      #${BATCH_MODAL_ID} .batch-gallery .batch-photo {
        aspect-ratio: 1 / 1.08;
        border-radius: 8px;
      }

      #${BATCH_MODAL_ID} .batch-groups {
        display: flex;
        flex-direction: column;
        gap: 6px;
        max-height: 184px;
        overflow: auto;
        margin-top: 8px;
        padding-right: 2px;
      }

      #${BATCH_MODAL_ID} .batch-item-card {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        border-radius: 8px;
        padding: 8px 10px;
        box-shadow: none;
      }

      #${BATCH_MODAL_ID} .batch-item-title {
        flex: 1 1 auto;
        min-width: 138px;
        margin: 0;
      }

      #${BATCH_MODAL_ID} .batch-item-photos {
        flex: 0 0 auto;
        align-items: center;
        gap: 4px;
        flex-wrap: nowrap;
      }

      #${BATCH_MODAL_ID} .batch-thumb-chip {
        width: 24px;
        height: 24px;
        border-radius: 5px;
        object-fit: cover;
        border: 1px solid var(--autolister-arch-line, #e5e7eb);
      }

      #${BATCH_MODAL_ID} .batch-thumb-more {
        min-width: 24px;
        height: 24px;
        border-radius: 5px;
        background: var(--autolister-arch-stone, #f3f4f6);
        color: #4b5563;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 10px;
        font-weight: 850;
      }

      #${BATCH_MODAL_ID} .batch-actions {
        position: sticky;
        bottom: -18px;
        z-index: 2;
        margin: 16px -18px -18px;
        padding: 12px 18px;
        background: var(--autolister-arch-canvas, #fbfcff);
        border-top: 1px solid var(--autolister-arch-line, #e5e7eb);
      }

      #${BATCH_MODAL_ID} .batch-content {
        width: min(820px, calc(100vw - 28px));
        border-radius: 12px;
        padding: 16px 18px 18px;
      }

      #${BATCH_MODAL_ID} .batch-topbar {
        margin-bottom: 14px;
      }

      #${BATCH_MODAL_ID} .batch-title {
        font-size: 18px;
      }

      #${BATCH_MODAL_ID} .batch-subtitle {
        font-size: 12px;
      }

      #${BATCH_MODAL_ID} .batch-qr-placeholder {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 164px;
        height: 164px;
        border-radius: 8px;
        background: linear-gradient(135deg, var(--autolister-arch-canvas, #f8fafc), var(--autolister-arch-tint, #eef2ff));
        overflow: hidden;
        color: var(--autolister-arch-action, #4f46e5);
        font-size: 12px;
        font-weight: 850;
      }

      #${BATCH_MODAL_ID} .batch-qr-placeholder::before {
        content: "";
        position: absolute;
        inset: 0;
        background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.72) 50%, transparent 100%);
        transform: translateX(-100%);
        animation: batchQrShimmer 1.4s ease-in-out infinite;
      }

      #${BATCH_MODAL_ID} .batch-qr-placeholder::after {
        content: "QR";
        position: relative;
        z-index: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 42px;
        height: 42px;
        border: 1px solid var(--autolister-arch-line, #c7d2fe);
        border-radius: 12px;
        background: rgba(255, 255, 255, 0.82);
        box-shadow: 0 8px 18px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.1);
      }

      #${BATCH_MODAL_ID} .batch-qr-placeholder.error {
        background: #fff7ed;
        color: #c2410c;
      }

      #${BATCH_MODAL_ID} .batch-qr-placeholder.error::before {
        display: none;
      }

      #${BATCH_MODAL_ID} .batch-qr-placeholder.error::after {
        content: "QR";
        border-color: #fed7aa;
      }

      @keyframes batchQrShimmer {
        to {
          transform: translateX(100%);
        }
      }

      #${BATCH_MODAL_ID} .batch-wait-panel {
        min-height: 196px;
        border: 1px solid var(--autolister-arch-line, #e5e7eb);
        border-radius: 10px;
        background: #ffffff;
        padding: 16px;
        display: flex;
        flex-direction: column;
        justify-content: center;
      }

      #${BATCH_MODAL_ID} .batch-wait-title {
        color: var(--autolister-arch-ink, #111827);
        font-size: 18px;
        font-weight: 850;
        letter-spacing: 0;
      }

      #${BATCH_MODAL_ID} .batch-count-number {
        display: inline-block;
        min-width: 0.7em;
        text-align: right;
      }

      #${BATCH_MODAL_ID} .batch-count-number.bump {
        animation: batchCountBump 220ms cubic-bezier(0.16, 1, 0.3, 1);
      }

      @keyframes batchCountBump {
        0% {
          opacity: 0.35;
          transform: translateY(7px) scale(0.96);
        }
        100% {
          opacity: 1;
          transform: translateY(0) scale(1);
        }
      }

      #${BATCH_MODAL_ID} .batch-wait-copy,
      #${BATCH_MODAL_ID} .batch-review-subtitle {
        margin-top: 5px;
        color: var(--autolister-arch-muted, #6b7280);
        font-size: 12px;
        line-height: 1.45;
      }

      #${BATCH_MODAL_ID} .batch-status.warning {
        border-color: #fed7aa;
        background: #fff7ed;
        color: #c2410c;
      }

      #${BATCH_MODAL_ID} .batch-review-header,
      #${BATCH_MODAL_ID} .batch-summary-head {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 12px;
      }

      #${BATCH_MODAL_ID} .batch-summary-head {
        margin: 12px 0 7px;
        color: var(--autolister-arch-ink, #374151);
        font-size: 12px;
        font-weight: 850;
      }

      #${BATCH_MODAL_ID} .batch-summary-count {
        color: var(--autolister-arch-muted, #6b7280);
        font-size: 11px;
        font-weight: 750;
      }

      #${BATCH_MODAL_ID} .batch-gallery {
        grid-template-columns: repeat(auto-fill, minmax(62px, 1fr));
        gap: 7px;
        max-height: min(43vh, 344px);
        margin-top: 10px;
        padding: 1px 2px 1px 1px;
      }

      #${BATCH_MODAL_ID} .batch-gallery .batch-photo {
        aspect-ratio: 1 / 1;
        border-width: 1px;
        border-radius: 7px;
        transition: border-color 100ms ease, box-shadow 100ms ease, opacity 100ms ease;
      }

      #${BATCH_MODAL_ID} .batch-gallery .batch-photo.selected {
        border-color: var(--autolister-arch-action, #4f46e5);
        box-shadow: 0 0 0 2px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.22);
        transform: none;
      }

      #${BATCH_MODAL_ID} .batch-gallery .batch-photo.marked {
        opacity: 0.5;
        filter: saturate(0.75);
      }

      #${BATCH_MODAL_ID} .batch-photo-badge {
        left: 5px;
        top: 5px;
        padding: 2px 5px;
        font-size: 9px;
      }

      #${BATCH_MODAL_ID} .batch-select-check {
        right: 5px;
        top: 5px;
        width: 18px;
        height: 18px;
        font-size: 11px;
      }

      #${BATCH_MODAL_ID} .batch-groups {
        gap: 6px;
        max-height: 142px;
      }

      #${BATCH_MODAL_ID} .batch-item-card {
        min-height: 42px;
        flex-direction: row;
        align-items: center;
        border-radius: 7px;
        padding: 7px 10px;
      }

      #${BATCH_MODAL_ID} .batch-item-title {
        min-width: 0;
        flex: 1 1 auto;
        font-size: 12px;
        margin: 0;
      }

      #${BATCH_MODAL_ID} .batch-item-side {
        flex: 0 0 auto;
        display: flex;
        align-items: center;
        gap: 10px;
      }

      #${BATCH_MODAL_ID} .batch-item-photos {
        gap: 4px;
      }

      #${BATCH_MODAL_ID} .batch-ungroup {
        min-height: auto !important;
        width: auto !important;
        padding: 0 !important;
        border: 0 !important;
        background: transparent !important;
        box-shadow: none !important;
        color: var(--autolister-arch-action, #4f46e5) !important;
        font-size: 11px !important;
        line-height: 1 !important;
      }

      #${BATCH_MODAL_ID} .batch-actions {
        align-items: center;
        gap: 8px;
      }

      #${BATCH_MODAL_ID} .batch-actions .batch-selection-count {
        margin-right: auto;
      }

      #${BATCH_MODAL_ID} .batch-actions button {
        min-height: 34px;
        border-radius: 7px;
      }

      #${BATCH_MODAL_ID} {
        background: rgba(var(--autolister-arch-ink-rgb, 17, 24, 39), 0.42);
      }

      #${BATCH_MODAL_ID} .batch-content {
        width: min(620px, calc(100vw - 32px));
        background: #ffffff;
        border-color: var(--autolister-arch-line, #dfe3ea);
        border-radius: 10px;
        box-shadow: 0 18px 42px rgba(var(--autolister-arch-ink-rgb, 17, 24, 39), 0.2);
        padding: 16px 18px 0;
      }

      #${BATCH_MODAL_ID} .batch-topbar {
        align-items: center;
        margin-bottom: 14px;
      }

      #${BATCH_MODAL_ID} .batch-title {
        margin-bottom: 3px;
        font-size: 17px;
      }

      #${BATCH_MODAL_ID} .batch-subtitle {
        max-width: 430px;
        font-size: 12px;
      }

      #${BATCH_MODAL_ID} .batch-close {
        width: 30px;
        height: 30px;
        border: 1px solid var(--autolister-arch-line, #e5e7eb);
        background: #ffffff;
        box-shadow: 0 4px 10px rgba(var(--autolister-arch-ink-rgb, 17, 24, 39), 0.08);
      }

      #${BATCH_MODAL_ID} .batch-layout {
        grid-template-columns: 176px minmax(0, 1fr);
        gap: 14px;
      }

      #${BATCH_MODAL_ID} .batch-qr {
        padding: 12px;
        border-radius: 9px;
        background: #ffffff;
      }

      #${BATCH_MODAL_ID} .batch-qr img,
      #${BATCH_MODAL_ID} .batch-qr-placeholder {
        width: 148px;
        height: 148px;
      }

      #${BATCH_MODAL_ID} .batch-wait-panel {
        min-height: 206px;
        border-radius: 9px;
        padding: 22px 18px;
        justify-content: center;
      }

      #${BATCH_MODAL_ID} .batch-status {
        width: fit-content;
        min-height: 26px;
        margin-bottom: 12px;
        padding: 5px 9px;
        border-radius: 999px;
        font-size: 11px;
      }

      #${BATCH_MODAL_ID} .batch-wait-title {
        font-size: 18px;
        min-height: 22px;
      }

      #${BATCH_MODAL_ID} .batch-wait-copy {
        max-width: 360px;
        min-height: 34px;
      }

      #${BATCH_MODAL_ID} .batch-actions {
        margin: 16px -18px 0;
        padding: 10px 18px 12px;
      }

      #${BATCH_MODAL_ID} .batch-layout + .batch-actions {
        min-height: 58px;
      }

      #${BATCH_MODAL_ID} .batch-actions button[hidden] {
        display: none;
      }

      @keyframes batchCardIn {
        from {
          opacity: 0;
          transform: translateX(14px);
        }
        to {
          opacity: 1;
          transform: translateX(0);
        }
      }

      @media (max-width: 680px) {
        .quickvint-lang-bloom-host > label { min-height: 48px; }
        #${BATCH_MODAL_ID} .batch-layout {
          grid-template-columns: 1fr;
        }

        #${BATCH_MODAL_ID} .batch-qr img {
          width: 150px;
          height: 150px;
        }

        #${BATCH_MODAL_ID} .batch-content {
          padding: 14px;
        }

        #${BATCH_MODAL_ID} .batch-actions {
          bottom: -14px;
          margin: 14px -14px -14px;
          padding: 10px 14px;
        }

        #${BATCH_MODAL_ID} .batch-gallery {
          grid-template-columns: repeat(auto-fill, minmax(58px, 1fr));
          max-height: 42vh;
        }

        #${BATCH_MODAL_ID} .batch-item-card {
          align-items: center;
          flex-direction: row;
        }

        #${BATCH_MODAL_ID} .batch-item-side {
          gap: 7px;
        }

        #${BATCH_MODAL_ID} .batch-actions {
          flex-wrap: wrap;
        }

        #${BATCH_MODAL_ID} .batch-actions .batch-selection-count {
          flex: 1 0 100%;
        }
      }

      #${BATCH_MODAL_ID},
      #${BATCH_MODAL_ID} * {
        box-sizing: border-box;
      }

      html.quickvint-batch-modal-open,
      body.quickvint-batch-modal-open {
        overflow: hidden !important;
        scrollbar-gutter: stable;
      }

      #${BATCH_MODAL_ID} .batch-content {
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }

      #${BATCH_MODAL_ID} .batch-body {
        display: flex;
        flex-direction: column;
        min-height: 0;
      }

      #${BATCH_MODAL_ID} .batch-actions {
        position: static;
        bottom: auto;
        z-index: 1;
        flex: 0 0 auto;
        margin: 16px -18px 0;
        padding: 12px 18px 14px;
        border-top: 1px solid var(--autolister-arch-line, #e5e7eb);
        background: #ffffff;
      }

      #${BATCH_MODAL_ID}.organizing .batch-content {
        width: min(520px, calc(100vw - 24px));
        height: auto;
        max-height: min(860px, calc(100vh - 20px));
        padding: 18px 18px 0;
        border-radius: 16px;
        background: var(--autolister-arch-canvas, #f8fafc);
      }

      #${BATCH_MODAL_ID}.organizing .batch-topbar {
        flex: 0 0 auto;
        align-items: flex-start;
        flex-wrap: wrap;
        margin: -18px -18px 14px;
        padding: 18px 18px 14px;
        border-bottom: 1px solid var(--autolister-arch-line, #e2e8f0);
        background: var(--autolister-arch-canvas, #f8fafc);
        z-index: 2;
      }

      #${BATCH_MODAL_ID}.organizing .batch-heading {
        flex: 1 1 auto;
        min-width: 0;
      }

      #${BATCH_MODAL_ID}.organizing .batch-title {
        margin: 0;
        font-size: 18px;
        line-height: 1.2;
      }

      #${BATCH_MODAL_ID}.organizing .batch-subtitle {
        max-width: none;
        margin: 2px 0 0;
        color: var(--autolister-arch-muted, #64748b);
        font-size: 13px;
        font-weight: 700;
      }

      #${BATCH_MODAL_ID}.organizing .batch-body {
        flex: 0 1 auto;
        max-height: none;
        overflow: clip;
      }

      #${BATCH_MODAL_ID}.organizing .batch-review {
        flex: 0 1 auto;
        min-height: 0;
        max-height: min(650px, calc(100vh - 184px));
        overflow-x: hidden;
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: 0 8px 12px 0;
        scrollbar-gutter: stable;
        scrollbar-color: var(--autolister-arch-action, #b4a9ca) transparent;
        scrollbar-width: thin;
      }

      #${BATCH_MODAL_ID}.organizing .batch-review::-webkit-scrollbar {
        width: 6px;
      }

      #${BATCH_MODAL_ID}.organizing .batch-review::-webkit-scrollbar-track {
        background: transparent;
      }

      #${BATCH_MODAL_ID}.organizing .batch-review::-webkit-scrollbar-thumb {
        border: 0;
        border-radius: 8px;
        background: var(--autolister-arch-action, #b4a9ca);
      }

      #${BATCH_MODAL_ID}.organizing .batch-review::-webkit-scrollbar-button {
        display: none;
      }

      #${BATCH_MODAL_ID}.organizing .organize-progress {
        position: relative;
        width: 100%;
        height: 8px;
        margin: 0;
        border-radius: 999px;
        background: var(--autolister-arch-line, #e5e7eb);
        overflow: hidden;
      }

      #${BATCH_MODAL_ID}.organizing .organize-progress span {
        position: absolute;
        top: 0;
        bottom: 0;
        display: block;
        border-radius: inherit;
        transition: left 180ms ease, width 180ms ease;
      }

      #${BATCH_MODAL_ID}.organizing .organize-status-row {
        flex: 1 0 100%;
        display: grid;
        gap: 8px;
        width: 100%;
        margin: 12px 0 0;
      }

      #${BATCH_MODAL_ID}.organizing .organize-nav {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        width: 100%;
      }

      #${BATCH_MODAL_ID}.organizing .organize-jump-to-photos,
      #${BATCH_MODAL_ID}.organizing .organize-jump-to-groups {
        flex: 0 0 auto;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-height: 30px;
        padding: 0;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: var(--autolister-arch-action, #2563eb);
        cursor: pointer;
        font-size: 13px;
        font-weight: 750;
        line-height: 1.2;
        white-space: nowrap;
      }

      #${BATCH_MODAL_ID}.organizing .batch-direction-icon {
        flex: 0 0 auto;
        width: 18px;
        height: 18px;
      }

      #${BATCH_MODAL_ID}.organizing :is(.organize-jump-to-photos, .organize-jump-to-groups):hover:not(:disabled),
      #${BATCH_MODAL_ID}.organizing :is(.organize-jump-to-photos, .organize-jump-to-groups):focus-visible {
        color: var(--autolister-arch-action, #1d4ed8);
      }

      #${BATCH_MODAL_ID}.organizing .organize-jump-to-photos:disabled {
        color: var(--autolister-arch-positive, #047857);
        cursor: default;
        text-decoration: none;
      }

      #${BATCH_MODAL_ID}.organizing .organize-progress-done {
        left: 0;
        background: var(--autolister-arch-action, #2563eb);
      }

      #${BATCH_MODAL_ID}.organizing .organize-items-count {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 20px;
        height: 20px;
        margin-left: 4px;
        border-radius: 50%;
        background: var(--autolister-arch-tint, #dbeafe);
        color: var(--autolister-arch-action, #1d4ed8);
        font-size: 11px;
        font-weight: 850;
      }

      #${BATCH_MODAL_ID}.organizing .batch-gallery-section {
        padding: 15px;
        border: 1px solid var(--autolister-arch-line, #dbe3ed);
        border-radius: 14px;
        background: #ffffff;
      }

      @keyframes batchGalleryAttention {
        20%, 60% {
          border-color: var(--autolister-arch-action, #2563eb);
          box-shadow:
            0 0 0 5px rgba(var(--autolister-arch-action-rgb, 37, 99, 235), 0.28),
            0 12px 28px rgba(var(--autolister-arch-action-rgb, 37, 99, 235), 0.2);
        }
      }

      @keyframes batchRemainingAttention {
        20%, 60% {
          background: var(--autolister-arch-tint, #dbeafe);
          color: var(--autolister-arch-action, #1d4ed8);
          box-shadow: 0 0 0 6px var(--autolister-arch-tint, #dbeafe);
          transform: scale(1.05);
        }
      }

      #${BATCH_MODAL_ID}.organizing .batch-gallery-section.is-attention {
        animation: batchGalleryAttention 1100ms ease-out;
      }

      #${BATCH_MODAL_ID}.organizing .organize-jump-to-photos.is-attention {
        animation: batchRemainingAttention 1100ms ease-out;
      }

      #${BATCH_MODAL_ID}.organizing .batch-section-head,
      #${BATCH_MODAL_ID}.organizing .batch-summary-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 14px;
      }

      #${BATCH_MODAL_ID}.organizing .batch-section-head {
        margin: 0 0 14px;
      }

      #${BATCH_MODAL_ID}.organizing .batch-section-title {
        margin: 0;
        color: var(--autolister-arch-ink, #0f172a);
        font-size: 15px;
        font-weight: 850;
        line-height: 1.25;
      }

      #${BATCH_MODAL_ID}.organizing .batch-section-copy {
        margin: 3px 0 0;
        color: var(--autolister-arch-muted, #64748b);
        font-size: 12px;
        line-height: 1.35;
      }

      #${BATCH_MODAL_ID}.organizing .batch-gallery-count,
      #${BATCH_MODAL_ID}.organizing .batch-summary-count {
        flex: 0 0 auto;
        color: var(--autolister-arch-muted, #64748b);
        font-size: 12px;
        font-weight: 750;
        line-height: 1.25;
        white-space: nowrap;
      }

      #${BATCH_MODAL_ID}.organizing .batch-gallery {
        display: block;
        max-height: none;
        overflow: visible;
        margin: 0;
        padding: 0;
      }

      #${BATCH_MODAL_ID}.organizing .batch-gallery-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 9px;
      }

      #${BATCH_MODAL_ID}.organizing .batch-gallery-grid {
        min-height: var(--quickvint-batch-gallery-min-height, 0);
        max-height: none;
        overflow: hidden;
        margin: 0;
        padding: 0;
      }

      #${BATCH_MODAL_ID}.organizing .batch-photo-wrap {
        display: block;
        min-width: 0;
      }

      #${BATCH_MODAL_ID}.organizing .batch-photo-wrap.is-grouped {
        pointer-events: none;
      }

      #${BATCH_MODAL_ID}.organizing .batch-gallery-grid.is-empty {
        display: none;
        min-height: 0;
      }

      #${BATCH_MODAL_ID}.organizing .batch-gallery-grid.is-settling {
        display: grid;
      }

      #${BATCH_MODAL_ID}.organizing .batch-gallery-empty {
        padding: 28px 12px;
        color: var(--autolister-arch-positive, #047857);
        text-align: center;
        font-size: 13px;
        font-weight: 750;
      }

      #${BATCH_MODAL_ID}.organizing .batch-gallery-grid .batch-photo {
        width: 100%;
        aspect-ratio: 1 / 1;
        border: 2px solid transparent;
        border-radius: 12px;
        background: var(--autolister-arch-line, #e2e8f0);
        box-shadow: none;
        cursor: pointer;
        transform: translateZ(0);
        transition:
          border-color 180ms ease,
          box-shadow 180ms ease,
          transform 180ms ease;
      }

      #${BATCH_MODAL_ID}.organizing .batch-gallery-grid .batch-photo.tap-target:not(.selected) {
        border-color: rgba(var(--autolister-arch-action-rgb, 99, 102, 241), 0.34);
        border-style: dashed;
        box-shadow: 0 5px 14px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.08);
      }

      #${BATCH_MODAL_ID}.organizing .batch-gallery-grid .batch-photo.tap-target:not(.selected):hover,
      #${BATCH_MODAL_ID}.organizing .batch-gallery-grid .batch-photo.tap-target:not(.selected):focus-visible {
        border-color: rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.48);
        border-style: solid;
        box-shadow: 0 8px 18px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.14);
        outline: none;
        transform: translateY(-1px);
      }

      #${BATCH_MODAL_ID}.organizing .batch-gallery-grid .batch-photo:active:not(.marked) {
        transform: scale(0.96);
      }

      #${BATCH_MODAL_ID}.organizing .batch-gallery-grid .batch-photo.selected {
        border-color: var(--autolister-arch-action, #2563eb);
        border-style: solid;
        box-shadow: 0 0 0 3px rgba(var(--autolister-arch-action-rgb, 37, 99, 235), 0.22);
        transform: scale(0.96);
      }

      #${BATCH_MODAL_ID}.organizing .batch-gallery-grid .batch-photo.selected::after {
        content: "";
        position: absolute;
        inset: 0;
        background: rgba(var(--autolister-arch-action-rgb, 37, 99, 235), 0.22);
        pointer-events: none;
      }

      #${BATCH_MODAL_ID}.organizing .batch-gallery-grid .batch-photo.marked {
        opacity: 1;
      }

      #${BATCH_MODAL_ID}.organizing .batch-photo-badge {
        display: none;
      }

      #${BATCH_MODAL_ID}.organizing .batch-select-check {
        left: 50%;
        right: auto;
        top: 50%;
        z-index: 1;
        width: 24px;
        height: 24px;
        transform: translate(-50%, -50%) scale(0.82);
        border: 0;
        background: var(--autolister-arch-action, #3b82f6);
        color: #ffffff;
        box-shadow: 0 8px 18px rgba(var(--autolister-arch-action-rgb, 37, 99, 235), 0.3);
        opacity: 0;
        transition: opacity 160ms ease, transform 160ms ease;
      }

      #${BATCH_MODAL_ID}.organizing .batch-gallery-grid .batch-photo.selected .batch-select-check {
        opacity: 1;
        transform: translate(-50%, -50%) scale(1);
      }

      #${BATCH_MODAL_ID}.organizing .batch-discard-photo {
        position: absolute;
        right: 7px;
        top: 7px;
        z-index: 2;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        min-height: 24px;
        padding: 0;
        border: 1px solid rgba(255, 255, 255, 0.82);
        border-radius: 999px;
        background: rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.68);
        color: #ffffff;
        box-shadow: 0 6px 14px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.2);
        cursor: pointer;
        font-size: 16px;
        font-weight: 850;
        line-height: 1;
        opacity: 0.82;
        transform: scale(1);
        transition: opacity 140ms ease, transform 140ms ease, background 140ms ease;
      }

      #${BATCH_MODAL_ID}.organizing .batch-gallery-grid .batch-photo:hover .batch-discard-photo,
      #${BATCH_MODAL_ID}.organizing .batch-discard-photo:focus-visible {
        opacity: 1;
      }

      #${BATCH_MODAL_ID}.organizing .batch-discard-photo:hover {
        background: #dc2626;
      }

      #${BATCH_MODAL_ID}.organizing .batch-groups-section {
        margin-top: 20px;
        padding-top: 18px;
        border-top: 2px solid var(--autolister-arch-line, #dbe3ed);
      }

      #${BATCH_MODAL_ID}.organizing .batch-summary-head {
        align-items: center;
        margin: 0 0 12px;
      }

      #${BATCH_MODAL_ID}.organizing .batch-summary-title-row {
        display: flex;
        align-items: center;
        gap: 7px;
      }

      #${BATCH_MODAL_ID}.organizing .batch-summary-title-row .batch-summary-count {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 22px;
        height: 22px;
        padding: 0 5px;
        border-radius: 50%;
        background: var(--autolister-arch-tint, #dbeafe);
        color: var(--autolister-arch-action, #1d4ed8);
        font-size: 11px;
        font-weight: 850;
      }

      #${BATCH_MODAL_ID}.organizing .batch-summary-actions {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      #${BATCH_MODAL_ID}.organizing .batch-summary-reset {
        flex: 0 0 auto;
        width: auto !important;
        max-width: max-content;
        min-height: 30px;
        padding: 0;
        border: 0;
        border-radius: 0;
        background: transparent;
        color: var(--autolister-arch-action, #4f46e5);
        cursor: pointer;
        font-size: 12px;
        font-weight: 850;
        text-decoration: underline;
        text-underline-offset: 3px;
      }

      #${BATCH_MODAL_ID}.organizing .batch-summary-reset:hover:not(:disabled) {
        background: transparent;
        color: var(--autolister-arch-hover, #3730a3);
      }

      #${BATCH_MODAL_ID}.organizing .batch-groups-empty {
        padding: 24px 4px;
        color: var(--autolister-arch-muted, #64748b);
        font-size: 13px;
        text-align: center;
      }

      #${BATCH_MODAL_ID} .batch-capacity-note {
        max-height: 84px;
        margin: 12px 0 14px;
        padding: 10px 12px;
        border: 1px solid var(--autolister-arch-tint, #e0e7ff);
        border-radius: 12px;
        background: var(--autolister-arch-tint, #eef2ff);
        color: var(--autolister-arch-hover, #3730a3);
        font-size: 12.5px;
        font-weight: 750;
        line-height: 1.35;
        opacity: 1;
        overflow: hidden;
        transform: translateY(0);
        transition:
          max-height 120ms ease,
          margin 120ms ease,
          padding 120ms ease,
          border-width 120ms ease,
          opacity 160ms ease,
          transform 160ms ease;
      }

      #${BATCH_MODAL_ID} .batch-capacity-note.is-hidden {
        max-height: 0;
        margin-top: 0;
        margin-bottom: 0;
        padding-top: 0;
        padding-bottom: 0;
        border-width: 0;
        opacity: 0;
        transform: translateY(-4px);
      }

      #${BATCH_MODAL_ID} .batch-capacity-note.warning {
        border-color: #fed7aa;
        background: #fff7ed;
        color: #9a3412;
      }

      #${BATCH_MODAL_ID} .batch-capacity-note.error {
        border-color: #fecaca;
        background: #fef2f2;
        color: #991b1b;
      }

      #${BATCH_MODAL_ID}.organizing .batch-groups {
        display: flex;
        flex-direction: column;
        gap: 12px;
        max-height: none;
        overflow: visible;
        margin: 0;
        padding: 0 0 10px;
      }

      #${BATCH_MODAL_ID}.organizing .batch-item-card {
        display: block;
        min-height: 0;
        padding: 14px 16px 16px;
        border: 1px solid var(--autolister-arch-line, #e5e7eb);
        border-radius: 12px;
        background: #ffffff;
        box-shadow: 0 3px 12px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.05);
        opacity: 1;
        transform: translateX(0);
        overflow: hidden;
        transition:
          border-color 150ms ease,
          box-shadow 150ms ease,
          transform 260ms cubic-bezier(0.16, 1, 0.3, 1);
      }

      #${BATCH_MODAL_ID}.organizing .batch-item-card.is-entering,
      #${BATCH_MODAL_ID}.organizing .batch-item-card.is-leaving {
        transform: translateX(34px);
      }

      #${BATCH_MODAL_ID}.organizing .batch-item-card-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 12px;
      }

      #${BATCH_MODAL_ID}.organizing .batch-item-title {
        display: block;
        min-width: 0;
        margin: 0;
        color: var(--autolister-arch-ink, #0f172a);
        font-size: 14px;
        font-weight: 850;
        line-height: 1.25;
      }

      #${BATCH_MODAL_ID}.organizing .batch-item-count {
        display: block;
        margin-top: 2px;
        color: var(--autolister-arch-muted, #64748b);
        font-size: 12px;
        font-weight: 600;
      }

      #${BATCH_MODAL_ID}.organizing .batch-item-photos {
        display: flex;
        gap: 8px;
        overflow: hidden;
        padding-bottom: 0;
        flex-wrap: nowrap;
      }

      #${BATCH_MODAL_ID}.organizing .batch-thumb-chip,
      #${BATCH_MODAL_ID}.organizing .batch-thumb-more {
        flex: 0 0 auto;
        width: 62px;
        height: 62px;
        border-radius: 8px;
      }

      #${BATCH_MODAL_ID}.organizing .batch-thumb-chip {
        object-fit: cover;
        border: 1px solid var(--autolister-arch-line, #e5e7eb);
        background: var(--autolister-arch-stone, #f1f5f9);
      }

      #${BATCH_MODAL_ID}.organizing .batch-thumb-more {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border: 1px solid var(--autolister-arch-line, #e2e8f0);
        background: var(--autolister-arch-stone, #f1f5f9);
        color: var(--autolister-arch-muted, #64748b);
        font-size: 13px;
        font-weight: 850;
      }

      #${BATCH_MODAL_ID}.organizing .batch-ungroup {
        flex: 0 0 auto;
        width: 32px !important;
        height: 32px !important;
        min-height: 32px !important;
        padding: 0 !important;
        border: 0 !important;
        border-radius: 999px !important;
        background: transparent !important;
        box-shadow: none !important;
        color: var(--autolister-arch-action, #94a3b8) !important;
        font-size: 18px !important;
        line-height: 1 !important;
      }

      #${BATCH_MODAL_ID}.organizing .batch-ungroup:hover {
        background: var(--autolister-arch-stone, #f1f5f9) !important;
        color: #ef4444 !important;
      }

      #${BATCH_MODAL_ID}.organizing .batch-actions {
        position: static;
        left: auto;
        right: auto;
        bottom: auto;
        display: grid;
        align-items: center;
        gap: 10px;
        margin: 0 -18px;
        min-height: 72px;
        padding: 13px 24px 15px;
        background: rgba(255, 255, 255, 0.98);
        box-shadow: 0 -10px 26px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.08);
        border-top: 1px solid var(--autolister-arch-line, #e5e7eb);
      }

      #${BATCH_MODAL_ID}.organizing .batch-selection-count {
        grid-area: status;
        display: inline-flex;
        align-items: center;
        justify-content: flex-start;
        min-width: 0;
        width: auto;
        max-height: none;
        min-height: 40px;
        margin: 0;
        padding: 0 12px;
        border: 1px solid var(--autolister-arch-line, #c7d2fe);
        border-radius: 10px;
        background: var(--autolister-arch-tint, #eef2ff);
        color: var(--autolister-arch-hover, #4338ca);
        cursor: pointer;
        font-size: 12.5px;
        font-weight: 650;
        text-align: left;
        line-height: 1.35;
        opacity: 1;
        overflow: hidden;
        transform: translateY(0);
        white-space: nowrap;
        transition:
          max-width 140ms ease,
          opacity 160ms ease,
          transform 160ms ease,
          color 160ms ease;
      }

      #${BATCH_MODAL_ID}.organizing .batch-selection-count {
        gap: 7px;
      }

      #${BATCH_MODAL_ID}.organizing .batch-selection-count.is-hidden {
        max-width: 0;
        opacity: 0;
        transform: translateY(4px);
      }

      #${BATCH_MODAL_ID}.organizing .batch-secondary-actions {
        grid-area: secondary;
        display: flex;
        justify-content: flex-start;
        align-items: center;
        flex-wrap: nowrap;
        gap: 10px;
        max-width: 100%;
        max-height: 34px;
        min-height: 34px;
        opacity: 1;
        transform: translateY(0);
        overflow: hidden;
        transition: opacity 120ms ease, transform 120ms ease;
      }

      #${BATCH_MODAL_ID}.organizing .batch-actions[data-state="browse"],
      #${BATCH_MODAL_ID}.organizing .batch-actions[data-state="empty"] {
        grid-template-columns: minmax(0, 1fr);
        grid-template-areas: "status";
      }

      #${BATCH_MODAL_ID}.organizing .batch-actions[data-state="browse"] .batch-selection-count,
      #${BATCH_MODAL_ID}.organizing .batch-actions[data-state="empty"] .batch-selection-count {
        width: 100%;
        min-height: 44px;
        justify-content: center;
        font-weight: 800;
      }

      #${BATCH_MODAL_ID}.organizing .batch-actions[data-state="selecting"] {
        grid-template-columns: max-content max-content minmax(180px, 1fr);
        grid-template-areas: "status secondary primary";
      }

      #${BATCH_MODAL_ID}.organizing .batch-actions[data-state="selecting"] .batch-selection-count,
      #${BATCH_MODAL_ID}.organizing .batch-actions[data-state="selecting"] .batch-clear-selection {
        min-height: 42px;
      }

      #${BATCH_MODAL_ID}.organizing .batch-actions[data-state="selecting"] .batch-secondary-actions {
        max-height: 40px;
        min-height: 40px;
      }

      #${BATCH_MODAL_ID}.organizing .batch-actions[data-state="ready"] {
        grid-template-columns: minmax(0, 1fr);
        grid-template-areas: "primary";
      }

      #${BATCH_MODAL_ID}.organizing .batch-actions[data-state="ready"]:has(.batch-photo-cost:not([hidden])) {
        grid-template-areas: "cost" "primary";
        row-gap: 8px;
        padding-top: 8px;
      }

      #${BATCH_MODAL_ID} .batch-photo-cost:not([hidden]) {
        grid-area: cost;
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 4px 12px;
        font-size: 13px;
        font-weight: 650;
        color: #101213;
      }

      #${BATCH_MODAL_ID} .batch-photo-cost label {
        margin: 0;
        padding: 0;
        display: inline-flex;
        align-items: center;
        min-height: 32px;
        gap: 8px;
        cursor: pointer;
        user-select: none;
      }

      #${BATCH_MODAL_ID} #al-batch-back {
        appearance: auto;
        width: 17px;
        height: 17px;
        margin: 0;
        cursor: inherit;
        accent-color: #065f46;
      }

      #${BATCH_MODAL_ID} #al-batch-back:focus-visible {
        outline: 2px solid #065f46;
        outline-offset: 3px;
      }

      #${BATCH_MODAL_ID} .batch-back-cost {
        color: #62666b;
        font-size: 12px;
        font-weight: 500;
      }

      #${BATCH_MODAL_ID}.organizing .batch-actions[data-state="ready"] .batch-selection-count {
        display: none;
      }

      #${BATCH_MODAL_ID}.organizing .batch-secondary-actions.is-hidden {
        max-width: 0;
        max-height: 0;
        min-height: 0;
        gap: 0;
        opacity: 0;
        pointer-events: none;
        transform: translateY(4px);
        visibility: hidden;
      }

      #${BATCH_MODAL_ID}.organizing .batch-actions button {
        min-height: 34px;
        border-radius: 12px;
        transition:
          transform 140ms ease,
          box-shadow 140ms ease,
          opacity 140ms ease,
          background 140ms ease;
      }

      #${BATCH_MODAL_ID}.organizing .batch-actions button:not(:disabled):active {
        transform: scale(0.98);
      }

      #${BATCH_MODAL_ID}.organizing .batch-mark-group,
      #${BATCH_MODAL_ID}.organizing .batch-start {
        grid-area: primary;
        width: 100%;
        max-width: none;
        justify-self: stretch;
        justify-content: center;
        background: ${PRIMARY_BUTTON_BACKGROUND};
        border-color: var(--autolister-arch-action, #4f46e5);
        box-shadow: 0 10px 24px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.28);
      }

      #${BATCH_MODAL_ID}.organizing .batch-actions[data-state="selecting"] .batch-mark-group,
      #${BATCH_MODAL_ID}.organizing .batch-actions[data-state="ready"] .batch-start {
        min-height: 46px;
      }

      #${BATCH_MODAL_ID}.organizing .footer-control.is-hidden {
        max-height: 0;
        max-width: 0;
        min-height: 0;
        margin: 0;
        padding-left: 0;
        padding-right: 0;
        padding-top: 0;
        padding-bottom: 0;
        border-width: 0;
        opacity: 0;
        pointer-events: none;
        transform: translateY(4px);
        overflow: hidden;
      }

      #${BATCH_MODAL_ID}.organizing .batch-summary-reset.is-hidden {
        max-width: 0;
        min-height: 0;
        padding-left: 0;
        padding-right: 0;
        border-width: 0;
        opacity: 0;
        pointer-events: none;
        transform: translateY(4px);
        overflow: hidden;
      }

      #${BATCH_MODAL_ID}.organizing .batch-actions [hidden],
      #${BATCH_MODAL_ID} [hidden] {
        display: none !important;
      }

      #${BATCH_MODAL_ID}.generating .batch-content {
        width: min(620px, calc(100vw - 24px));
        max-height: min(760px, calc(100vh - 24px));
        padding: 18px 18px 0;
        border-radius: 16px;
        background: var(--autolister-arch-canvas, #f8fafc);
        overflow: hidden;
      }

      #${BATCH_MODAL_ID}.generating .batch-topbar {
        align-items: flex-start;
        margin: -18px -18px 0;
        padding: 18px 18px 14px;
        border-bottom: 1px solid var(--autolister-arch-line, #e2e8f0);
        background: var(--autolister-arch-canvas, #f8fafc);
      }

      #${BATCH_MODAL_ID}.generating .batch-heading {
        flex: 1 1 auto;
        min-width: 0;
      }

      #${BATCH_MODAL_ID}.generating .batch-title {
        margin: 0;
        font-size: 18px;
        line-height: 1.2;
      }

      #${BATCH_MODAL_ID}.generating .batch-subtitle {
        margin: 2px 0 0;
        color: var(--autolister-arch-muted, #64748b);
        font-size: 13px;
        font-weight: 750;
      }

      #${BATCH_MODAL_ID}.generating .batch-close:disabled {
        cursor: wait;
        opacity: 0.42;
      }

      #${BATCH_MODAL_ID}.generating .batch-body {
        flex: 1 1 auto;
        min-height: 0;
        margin: 0 -18px;
        overflow: hidden;
      }

      #${BATCH_MODAL_ID}.generating .batch-progress-stage {
        position: relative;
        flex: 1 1 auto;
        min-height: 0;
        padding: 18px;
        overflow: hidden;
      }

      #${BATCH_MODAL_ID}.generating .batch-ambient {
        position: absolute;
        inset: 0;
        pointer-events: none;
        background:
          linear-gradient(115deg, transparent 0%, rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.08) 42%, transparent 68%),
          linear-gradient(180deg, rgba(255, 255, 255, 0.82), rgba(var(--autolister-arch-canvas-rgb, 248, 250, 252), 0));
        opacity: 0.75;
        transform: translateX(-38%);
      }

      #${BATCH_MODAL_ID}.generating .batch-progress-stage.is-live .batch-ambient {
        animation: batchAmbientSweep 3.6s ease-in-out infinite;
      }

      @keyframes batchAmbientSweep {
        0% {
          transform: translateX(-38%);
          opacity: 0.45;
        }
        50% {
          opacity: 0.82;
        }
        100% {
          transform: translateX(38%);
          opacity: 0.45;
        }
      }

      #${BATCH_MODAL_ID}.generating .batch-progress-head {
        position: relative;
        z-index: 1;
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 14px;
        margin-bottom: 14px;
      }

      #${BATCH_MODAL_ID}.generating .batch-progress-head.batch-inline-actions {
        align-items: center;
        flex-wrap: nowrap;
        margin-top: 0;
      }

      #${BATCH_MODAL_ID} .batch-progress-head.batch-inline-actions > div {
        min-width: 0;
      }

      #${BATCH_MODAL_ID} .batch-progress-head.batch-inline-actions .batch-status {
        margin: 0;
        border-radius: 9px;
        font-size: 13px;
        line-height: 1.4;
        overflow-wrap: anywhere;
      }

      #${BATCH_MODAL_ID} .batch-progress-head.batch-inline-actions button {
        flex-shrink: 0;
      }

      #${BATCH_MODAL_ID}.generating .batch-progress-title {
        color: var(--autolister-arch-muted, #475569);
        font-size: 13px;
        font-weight: 700;
      }

      #${BATCH_MODAL_ID}.generating .batch-progress-count {
        min-width: 54px;
        padding: 6px 8px;
        border: 1px solid var(--autolister-arch-line, #e2e8f0);
        border-radius: 999px;
        background: #ffffff;
        color: var(--autolister-arch-ink, #0f172a);
        text-align: center;
        font-size: 12px;
        font-weight: 850;
        box-shadow: 0 5px 14px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.05);
      }

      #${BATCH_MODAL_ID}.generating .batch-live-progress {
        position: relative;
        z-index: 1;
        height: 8px;
        margin-bottom: 16px;
        border-radius: 999px;
        background: var(--autolister-arch-line, #e2e8f0);
        overflow: hidden;
      }

      #${BATCH_MODAL_ID}.generating .batch-live-progress span {
        display: block;
        height: 100%;
        border-radius: inherit;
        background: linear-gradient(90deg, var(--autolister-arch-action, #4f46e5), #22c55e);
        transition: width 360ms ease;
      }

      #${BATCH_MODAL_ID}.generating .batch-progress-list {
        position: relative;
        z-index: 1;
        display: flex;
        flex-direction: column;
        gap: 10px;
        max-height: min(46vh, 420px);
        overflow-y: auto;
        padding: 1px;
        overscroll-behavior: contain;
        scrollbar-width: none;
      }

      #${BATCH_MODAL_ID}.generating .batch-progress-list::-webkit-scrollbar {
        width: 0;
        height: 0;
      }

      #${BATCH_MODAL_ID}.generating .batch-progress-card {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr) auto;
        align-items: center;
        gap: 12px;
        min-height: 76px;
        padding: 11px 12px;
        border: 1px solid var(--autolister-arch-line, #e2e8f0);
        border-radius: 14px;
        background: rgba(255, 255, 255, 0.94);
        box-shadow: 0 5px 16px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.05);
        transition: border-color 180ms ease, transform 180ms ease, box-shadow 180ms ease;
      }

      #${BATCH_MODAL_ID}.generating .batch-progress-card.active {
        border-color: var(--autolister-arch-focus, #818cf8);
        box-shadow: 0 10px 24px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.14);
        transform: translateY(-1px);
      }

      #${BATCH_MODAL_ID}.generating .batch-progress-card.done {
        border-color: var(--autolister-arch-tint, #bbf7d0);
        background: rgba(var(--autolister-arch-tint-rgb, 240, 253, 244), 0.9);
      }

      #${BATCH_MODAL_ID}.generating .batch-progress-card.failed {
        border-color: #fed7aa;
        background: #fff7ed;
      }

      #${BATCH_MODAL_ID}.generating .batch-progress-thumbs {
        display: flex;
        align-items: center;
        min-width: 82px;
      }

      #${BATCH_MODAL_ID}.generating .batch-progress-thumbs img,
      #${BATCH_MODAL_ID}.generating .batch-progress-thumbs span {
        width: 38px;
        height: 44px;
        margin-left: -12px;
        border: 2px solid #ffffff;
        border-radius: 9px;
        object-fit: cover;
        background: var(--autolister-arch-line, #e2e8f0);
        box-shadow: 0 4px 10px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.1);
      }

      #${BATCH_MODAL_ID}.generating .batch-progress-thumbs img:first-child,
      #${BATCH_MODAL_ID}.generating .batch-progress-thumbs span:first-child {
        margin-left: 0;
      }

      #${BATCH_MODAL_ID}.generating .batch-progress-thumbs span {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        color: var(--autolister-arch-muted, #475569);
        font-size: 11px;
        font-weight: 850;
      }

      #${BATCH_MODAL_ID}.generating .batch-progress-meta {
        min-width: 0;
      }

      #${BATCH_MODAL_ID}.generating .batch-progress-meta strong {
        display: block;
        color: var(--autolister-arch-ink, #0f172a);
        font-size: 14px;
        font-weight: 850;
        line-height: 1.2;
      }

      #${BATCH_MODAL_ID}.generating .batch-progress-meta span {
        display: block;
        margin-top: 3px;
        color: var(--autolister-arch-muted, #64748b);
        font-size: 12px;
        font-weight: 650;
      }

      #${BATCH_MODAL_ID}.generating .batch-progress-badge {
        min-width: 86px;
        padding: 6px 8px;
        border-radius: 999px;
        background: var(--autolister-arch-stone, #f1f5f9);
        color: var(--autolister-arch-muted, #475569);
        text-align: center;
        font-size: 11px;
        font-weight: 850;
      }

      #${BATCH_MODAL_ID}.generating .batch-progress-card.active .batch-progress-badge {
        background: var(--autolister-arch-tint, #eef2ff);
        color: var(--autolister-arch-action, #4f46e5);
      }

      #${BATCH_MODAL_ID}.generating .batch-progress-card.done .batch-progress-badge {
        background: var(--autolister-arch-tint, #dcfce7);
        color: var(--autolister-arch-positive, #15803d);
      }

      #${BATCH_MODAL_ID}.generating button.batch-progress-badge {
        min-height: 44px;
        border: 1px solid #b8e3c7;
        cursor: pointer;
        font-family: inherit;
      }

      #${BATCH_MODAL_ID}.generating .batch-progress-card.failed .batch-progress-badge {
        background: #ffedd5;
        color: #c2410c;
      }

      #${BATCH_MODAL_ID}.generating .batch-progress-note {
        position: relative;
        z-index: 1;
        margin-top: 14px;
        color: var(--autolister-arch-muted, #64748b);
        font-size: 12.5px;
        font-weight: 650;
        line-height: 1.45;
      }

      #${BATCH_MODAL_ID}.generating .batch-actions {
        flex: 0 0 auto;
        justify-content: flex-end;
        margin: 0;
        min-height: 86px;
        padding: 18px 32px 22px;
        background: rgba(255, 255, 255, 0.98);
        border-top: 1px solid var(--autolister-arch-line, #e5e7eb);
        box-shadow: 0 -10px 26px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.08);
      }

      #${BATCH_MODAL_ID}.generating .batch-dismiss {
        width: min(100%, 320px);
        justify-content: center;
        background: ${PRIMARY_BUTTON_BACKGROUND} !important;
        border-color: var(--autolister-arch-action, #4f46e5) !important;
        color: #ffffff !important;
        box-shadow: 0 10px 24px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.22) !important;
      }

      #${BATCH_MODAL_ID}.generating .batch-dismiss:hover:not(:disabled) {
        background: ${PRIMARY_BUTTON_BACKGROUND} !important;
        border-color: var(--autolister-arch-hover, #4338ca) !important;
        color: #ffffff !important;
        filter: brightness(1.04);
      }

      #${BATCH_MODAL_ID}.generating .batch-dismiss:disabled {
        background: ${PRIMARY_BUTTON_BACKGROUND} !important;
        border-color: var(--autolister-arch-action, #4f46e5) !important;
        color: #ffffff !important;
        cursor: wait !important;
        opacity: 0.52;
        box-shadow: none !important;
        filter: none !important;
      }

      @media (max-width: 560px) {
        #${BATCH_MODAL_ID}.organizing .batch-content {
          width: calc(100vw - 24px);
          padding: 16px 14px 0;
        }

        #${BATCH_MODAL_ID}.organizing .batch-topbar {
          margin: -16px -14px 12px;
          padding: 16px 14px 14px;
        }

        #${BATCH_MODAL_ID}.organizing .batch-gallery-grid {
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 8px;
        }

        #${BATCH_MODAL_ID}.organizing .batch-actions {
          row-gap: 10px;
          column-gap: 0;
          margin: 0 -14px;
          min-height: 0;
          padding: 14px 18px 18px;
        }

        #${BATCH_MODAL_ID}.organizing .batch-actions[data-state="selecting"] {
          grid-template-columns: minmax(0, 1fr) max-content;
          grid-template-areas:
            "status secondary"
            "primary primary";
        }

        #${BATCH_MODAL_ID}.organizing .batch-actions[data-state="browse"],
        #${BATCH_MODAL_ID}.organizing .batch-actions[data-state="empty"],
        #${BATCH_MODAL_ID}.organizing .batch-actions[data-state="ready"] {
          grid-template-columns: minmax(0, 1fr);
        }

        #${BATCH_MODAL_ID}.organizing .batch-selection-count {
          min-width: 0;
          min-height: 24px;
          white-space: normal;
        }

        #${BATCH_MODAL_ID}.organizing .batch-secondary-actions {
          min-height: 34px;
        }

        #${BATCH_MODAL_ID}.organizing .batch-mark-group,
        #${BATCH_MODAL_ID}.organizing .batch-start {
          max-width: none;
          width: 100%;
        }

        #${BATCH_MODAL_ID}.generating .batch-actions {
          min-height: 84px;
          padding: 16px 22px 20px;
        }

        #${BATCH_MODAL_ID}.generating .batch-dismiss {
          width: 100%;
        }

        #${BATCH_MODAL_ID}.generating .batch-progress-card {
          grid-template-columns: 1fr;
          gap: 8px;
        }

        #${BATCH_MODAL_ID}.generating .batch-progress-badge {
          width: fit-content;
          min-width: 0;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        #${BATCH_MODAL_ID} *,
        #${BATCH_MODAL_ID} *::before,
        #${BATCH_MODAL_ID} *::after {
          animation-duration: 1ms !important;
          transition-duration: 1ms !important;
        }
      }

      #${MODAL_ID} .language-selector {
        margin: 0 0 20px;
        display: flex;
        justify-content: center;
        gap: 10px;
        flex-wrap: wrap;
        position: relative;
      }

      #${MODAL_ID} .language-select-wrapper {
        position: relative;
        flex: 1 1 148px;
        min-width: 0;
        max-width: 180px;
      }

      #${MODAL_ID} .language-select-label {
        display: block;
        margin: 0 0 5px 2px;
        color: var(--autolister-arch-muted, #6b7280);
        font-size: 11px;
        font-weight: 700;
        line-height: 1;
      }

      #${MODAL_ID} .modal-flag-icon {
        position: absolute;
        left: 12px;
        top: 30px;
        pointer-events: none;
        z-index: 1;
        width: 20px;
        height: 14px;
        border-radius: 2px;
        object-fit: cover;
        box-shadow: 0 0 0 1px rgba(var(--autolister-arch-ink-rgb, 17, 24, 39), 0.08);
      }

      #${MODAL_ID} .language-select {
        width: 100%;
        padding: 10px 36px 10px 42px;
        border: 1px solid var(--autolister-arch-line, #e5e7eb);
        border-radius: 12px;
        background: var(--autolister-arch-canvas, #f9fafb);
        font-size: 14px;
        color: var(--autolister-arch-ink, #374151);
        cursor: pointer;
        font-weight: 500;
        outline: none;
        text-align: left;
        appearance: none;
        transition: all 0.2s ease;
        background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%236b7280'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E");
        background-repeat: no-repeat;
        background-position: right 12px center;
        background-size: 16px;
      }

      #${MODAL_ID} .language-select:hover {
        background-color: var(--autolister-arch-stone, #f3f4f6);
        border-color: var(--autolister-arch-line, #d1d5db);
        color: var(--autolister-arch-ink, #111827);
      }

      #${MODAL_ID} .language-select:focus {
        background-color: white;
        border-color: var(--autolister-arch-action, #4f46e5);
        box-shadow: 0 0 0 3px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.1);
      }

      #${MODAL_ID} .disclaimer {
        margin-top: 24px;
        font-size: 11px;
        color: #9ca3af;
        text-align: center;
      }

      #${WARDROBE_REWRITE_STATUS_ID},
      #${WARDROBE_REWRITE_RESULT_ID},
      .quickvint-wardrobe-review-card {
        box-sizing: border-box;
        width: min(100%, 760px);
        margin: 12px 0;
        padding: 12px;
        border: 1px solid var(--autolister-arch-line, #c7d2fe);
        border-radius: 10px;
        background: var(--autolister-arch-canvas, #f8faff);
        color: var(--autolister-arch-ink, #1f2937);
        font: 600 13px/1.4 var(--autolister-font-ui, system-ui, sans-serif);
        overflow-wrap: anywhere;
      }

      #${WARDROBE_REWRITE_STATUS_ID} {
        position: relative;
        display: flex;
        min-height: 54px;
        align-items: center;
        gap: 11px;
        overflow: hidden;
        padding: 14px 16px;
        border-color: var(--autolister-arch-tint, #dfe1ff);
        background:
          radial-gradient(circle at 94% 10%, rgba(45, 212, 191, .16), transparent 30%),
          linear-gradient(135deg, #ffffff 30%, var(--autolister-arch-canvas, #f4f3ff) 100%);
        box-shadow: 0 8px 22px rgba(var(--autolister-arch-hover-rgb, 55, 48, 163), .10);
        color: var(--autolister-arch-action, #312e81);
      }

      #${WARDROBE_REWRITE_STATUS_ID}::before {
        box-sizing: border-box;
        flex: 0 0 20px;
        width: 20px;
        height: 20px;
        border-radius: 50%;
        content: "";
      }

      #${WARDROBE_REWRITE_STATUS_ID}.loading::before {
        border: 2px solid rgba(var(--autolister-arch-action-rgb, 79, 70, 229), .2);
        border-top-color: var(--autolister-arch-action, #4f46e5);
        animation: quickvintSpin 760ms linear infinite;
      }

      #${WARDROBE_REWRITE_STATUS_ID}.loading::after {
        position: absolute;
        right: 100%;
        bottom: 0;
        width: 38%;
        height: 3px;
        border-radius: 999px;
        background: linear-gradient(90deg, transparent, var(--autolister-arch-action, #4f46e5), #2dd4bf, transparent);
        content: "";
        animation: quickvintWardrobeRewriteProgress 1.7s ease-in-out infinite;
      }

      #${WARDROBE_REWRITE_STATUS_ID}.success::before,
      #${WARDROBE_REWRITE_STATUS_ID}.error::before {
        display: grid;
        place-items: center;
        color: #ffffff;
        font-size: 13px;
        font-weight: 900;
      }

      #${WARDROBE_REWRITE_STATUS_ID}.success::before {
        background: var(--autolister-arch-positive, #16a34a);
        content: "✓";
      }

      #${WARDROBE_REWRITE_STATUS_ID}.error::before {
        background: #dc2626;
        content: "!";
      }

      @keyframes quickvintWardrobeRewriteProgress {
        to { transform: translateX(365%); }
      }

      @media (prefers-reduced-motion: reduce) {
        #${WARDROBE_REWRITE_STATUS_ID}.loading::before,
        #${WARDROBE_REWRITE_STATUS_ID}.loading::after {
          animation: none;
        }
      }

      .quickvint-wardrobe-review-card h3 {
        margin: 0 0 8px;
        color: var(--autolister-arch-action, #19164d);
        font-size: 13px;
        font-weight: 800;
      }

      .quickvint-wardrobe-review-card {
        width: min(calc(100% - 24px), 760px);
        margin-right: 12px;
        margin-left: 12px;
      }

      .quickvint-wardrobe-review-card p {
        box-sizing: border-box;
        display: block;
        width: 100%;
        margin: 0;
        padding: 11px 12px;
        border: 1px solid var(--autolister-arch-tint, #e3e4f7);
        border-radius: 8px;
        background: #ffffff;
        line-height: 1.55;
        white-space: pre-wrap;
      }

      .quickvint-wardrobe-review-card:not(.quickvint-wardrobe-review-applied) .quickvint-wardrobe-actions button:first-child {
        border-color: var(--autolister-arch-action, #4f46e5);
        background: var(--autolister-arch-action, #4f46e5);
        color: #ffffff;
      }

      .quickvint-wardrobe-review-card:not(.quickvint-wardrobe-review-applied) .quickvint-wardrobe-actions button {
        transition: background-color 150ms ease, border-color 150ms ease, box-shadow 150ms ease, transform 150ms ease;
      }

      .quickvint-wardrobe-review-card:not(.quickvint-wardrobe-review-applied) .quickvint-wardrobe-actions button:first-child:hover {
        border-color: var(--autolister-arch-hover, #4338ca);
        background: var(--autolister-arch-hover, #4338ca);
        box-shadow: 0 6px 14px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), .22);
        transform: translateY(-1px);
      }

      .quickvint-wardrobe-review-card:not(.quickvint-wardrobe-review-applied) .quickvint-wardrobe-actions button:last-child:hover {
        border-color: var(--autolister-arch-focus, #8b83ff);
        background: var(--autolister-arch-canvas, #f5f3ff);
      }

      .quickvint-wardrobe-review-card:not(.quickvint-wardrobe-review-applied) .quickvint-wardrobe-actions button:active {
        box-shadow: none;
        transform: translateY(0);
      }

      .quickvint-wardrobe-review-applied {
        display: flex;
        min-height: 46px;
        align-items: center;
        gap: 12px;
        padding: 9px 12px;
        background:
          radial-gradient(circle at 94% 10%, rgba(45, 212, 191, .14), transparent 32%),
          linear-gradient(135deg, #ffffff, var(--autolister-arch-canvas, #f4f3ff));
      }

      .quickvint-wardrobe-applied-label {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        color: #166534;
        font-weight: 750;
      }

      .quickvint-wardrobe-applied-label::before {
        display: grid;
        width: 19px;
        height: 19px;
        place-items: center;
        border-radius: 50%;
        background: var(--autolister-arch-positive, #16a34a);
        color: #ffffff;
        content: "✓";
        font-size: 12px;
        font-weight: 900;
      }

      .quickvint-wardrobe-review-card.quickvint-wardrobe-review-applied .quickvint-wardrobe-actions {
        margin: 0 0 0 auto;
      }

      .quickvint-wardrobe-review-applied .quickvint-wardrobe-actions button {
        min-height: 32px;
        padding: 0 4px;
        border: 0;
        background: transparent;
        color: var(--autolister-arch-hover, #4338ca);
        text-decoration: underline;
      }

      #${WARDROBE_REWRITE_RESULT_ID} .quickvint-wardrobe-actions,
      .quickvint-wardrobe-review-card .quickvint-wardrobe-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 10px;
      }

      #${WARDROBE_REWRITE_RESULT_ID} button,
      .quickvint-wardrobe-review-card button {
        min-height: 40px;
        padding: 6px 10px;
        border: 1px solid var(--autolister-arch-action, #4f46e5);
        border-radius: 7px;
        background: #fff;
        color: var(--autolister-arch-hover, #3730a3);
        cursor: pointer;
        font: inherit;
      }

      #${DESCRIPTION_APPLY_PROMPT_ID} {
        position: fixed;
        z-index: 2147483647;
        padding: 12px;
        border: 1px solid var(--autolister-arch-line, #e5e7eb);
        border-radius: 12px;
        background: #ffffff;
        box-shadow: 0 16px 40px rgba(var(--autolister-arch-ink-rgb, 17, 24, 39), 0.18);
        font-family: var(--autolister-font-ui, system-ui, sans-serif);
      }

      #${DESCRIPTION_APPLY_PROMPT_ID} .quickvint-apply-title {
        margin: 0 0 9px;
        color: var(--autolister-arch-ink, #111827);
        font-size: 13px;
        font-weight: 800;
        line-height: 1.35;
      }

      #${DESCRIPTION_APPLY_PROMPT_ID} .quickvint-apply-copy {
        margin: -3px 0 10px;
        color: #4b5563;
        font-size: 12px;
        font-weight: 600;
        line-height: 1.4;
      }

      #${DESCRIPTION_APPLY_PROMPT_ID} .quickvint-apply-copy a {
        color: var(--autolister-arch-action, #4f46e5);
        font-weight: 800;
        text-decoration: underline;
      }

      #${DESCRIPTION_APPLY_PROMPT_ID} .quickvint-apply-actions {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        justify-content: flex-start;
      }

      #${DESCRIPTION_APPLY_PROMPT_ID} button {
        flex: 0 0 auto;
        width: auto !important;
        min-width: 76px;
        min-height: 34px;
        padding: 0 12px;
        border-radius: 8px;
        border: 1px solid var(--autolister-arch-line, #d1d5db);
        background: #ffffff;
        color: var(--autolister-arch-ink, #111827);
        cursor: pointer;
        font: inherit;
        font-size: 12px;
        font-weight: 800;
      }

      #${DESCRIPTION_APPLY_PROMPT_ID} .quickvint-apply-add {
        min-width: 96px;
        border-color: var(--autolister-arch-action, #4f46e5);
        background: ${PRIMARY_BUTTON_BACKGROUND};
        color: #ffffff;
      }

      #${DESCRIPTION_APPLY_PROMPT_ID} .quickvint-apply-settings {
        flex-basis: 100%;
        border-color: var(--autolister-arch-line, #e5e7eb);
        background: var(--autolister-arch-canvas, #f8fafc);
        color: var(--autolister-arch-ink, #374151);
      }

      #${DESCRIPTION_APPLY_PROMPT_ID} button:hover {
        filter: brightness(0.98);
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} {
        position: fixed;
        z-index: 2147483647;
        width: min(410px, calc(100vw - 28px));
        font-family: var(--autolister-font-ui, system-ui, sans-serif);
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-card {
        width: 100%;
        border: 1px solid var(--autolister-arch-line, #ddd6fe);
        border-radius: 16px;
        background: #ffffff;
        color: var(--autolister-arch-ink, #111827);
        box-shadow:
          0 24px 70px rgba(var(--autolister-arch-ink-rgb, 17, 24, 39), 0.24),
          0 0 0 1px rgba(255, 255, 255, 0.72) inset;
        overflow: hidden;
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-body {
        padding: 20px;
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-brand {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 14px;
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-brand-main {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-logo {
        width: 34px;
        height: 34px;
        border-radius: 10px;
        box-shadow: 0 8px 18px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.18);
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-brand-name {
        color: var(--autolister-arch-ink, #111827);
        font-size: 13px;
        font-weight: 850;
        line-height: 1.15;
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-brand-sub {
        margin-top: 2px;
        color: var(--autolister-arch-muted, #64748b);
        font-size: 11px;
        font-weight: 720;
        line-height: 1.2;
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-top {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        margin-bottom: 14px;
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-kicker {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-height: 24px;
        padding: 0 9px;
        border-radius: 999px;
        background: var(--autolister-arch-canvas, #f4f3ff);
        color: var(--autolister-arch-action, #4f46e5);
        font-size: 11px;
        font-weight: 850;
        line-height: 1;
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-close {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 28px;
        height: 28px;
        border: 0;
        border-radius: 8px;
        background: transparent;
        color: var(--autolister-arch-action, #94a3b8);
        cursor: pointer;
        font: inherit;
        font-size: 22px;
        line-height: 1;
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-close:hover {
        background: var(--autolister-arch-canvas, #f8fafc);
        color: var(--autolister-arch-ink, #334155);
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-title {
        margin: 0;
        color: var(--autolister-arch-ink, #111827);
        font-size: 22px;
        font-weight: 850;
        line-height: 1.12;
        letter-spacing: 0;
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-copy {
        margin: 10px 0 0;
        color: var(--autolister-arch-action, #475467);
        font-size: 14px;
        font-weight: 620;
        line-height: 1.48;
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-offer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        margin-top: 16px;
        padding: 14px;
        border: 1px solid var(--autolister-arch-line, #c7d2fe);
        border-radius: 12px;
        background: var(--autolister-arch-canvas, #f8f7ff);
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-offer-main {
        color: var(--autolister-arch-action, #312e81);
        font-size: 15px;
        font-weight: 850;
        line-height: 1.2;
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-offer-sub {
        margin-top: 4px;
        color: var(--autolister-arch-muted, #64748b);
        font-size: 12px;
        font-weight: 700;
        line-height: 1.25;
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-code {
        flex: 0 0 auto;
        padding: 7px 9px;
        border: 1px dashed var(--autolister-arch-action, #8b5cf6);
        border-radius: 9px;
        background: #ffffff;
        color: var(--autolister-arch-hover, #4338ca);
        cursor: pointer;
        font: inherit;
        font-size: 12px;
        font-weight: 900;
        letter-spacing: 0;
        outline: none;
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-code:hover {
        background: var(--autolister-arch-canvas, #f4f3ff);
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-points {
        display: grid;
        gap: 8px;
        margin: 15px 0 0;
        padding: 0;
        list-style: none;
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-points li {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        color: var(--autolister-arch-ink, #334155);
        font-size: 13px;
        font-weight: 680;
        line-height: 1.34;
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-check {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: 0 0 auto;
        width: 18px;
        height: 18px;
        border-radius: 999px;
        background: var(--autolister-arch-tint, #ecfdf5);
        color: var(--autolister-arch-positive, #059669);
        font-size: 12px;
        font-weight: 900;
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-actions {
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 10px;
        margin-top: 18px;
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-primary,
      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-secondary {
        min-height: 42px;
        border-radius: 10px;
        cursor: pointer;
        font: inherit;
        font-size: 13px;
        font-weight: 850;
        outline: none;
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-primary {
        border: 0;
        background: ${PRIMARY_BUTTON_BACKGROUND};
        color: #ffffff;
        box-shadow: 0 14px 28px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.24);
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-secondary {
        min-width: 96px;
        border: 1px solid var(--autolister-arch-line, #dbe3f0);
        background: #ffffff;
        color: var(--autolister-arch-action, #475467);
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-primary:hover,
      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-secondary:hover {
        filter: brightness(0.98);
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-primary:focus-visible,
      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-secondary:focus-visible,
      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-code:focus-visible,
      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-feedback:focus-visible,
      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-close:focus-visible {
        outline: 3px solid rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.18);
        outline-offset: 2px;
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-feedback {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        min-height: 38px;
        margin-top: 10px;
        border: 0;
        border-radius: 9px;
        background: transparent;
        color: var(--autolister-arch-action, #4f46e5);
        cursor: pointer;
        font: inherit;
        font-size: 12px;
        font-weight: 800;
        outline: none;
      }

      #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-feedback:hover {
        background: var(--autolister-arch-canvas, #f8f7ff);
      }

      @media (max-width: 520px) {
        #${LIMIT_FOLLOWUP_MODAL_ID} {
          top: auto !important;
          right: 12px !important;
          bottom: 12px !important;
          left: 12px !important;
          width: auto;
        }

        #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-card {
          border-radius: 14px;
        }

        #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-body {
          padding: 18px;
        }

        #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-actions {
          grid-template-columns: 1fr;
        }

        #${LIMIT_FOLLOWUP_MODAL_ID} .quickvint-limit-secondary {
          width: 100%;
        }
      }

      .quickvint-tools {
        display: grid;
        width: 100%;
        position: relative;
        justify-items: stretch;
        align-items: flex-end;
      }


      .quickvint-tools.is-hydrating {
        opacity: 0;
      }

      .quickvint-tools-expanded-shell {
        display: grid;
        grid-template-rows: 1fr;
        width: 100%;
        opacity: 1;
        transform: translateY(0);
        visibility: visible;
        transition:
          grid-template-rows 320ms cubic-bezier(.22, 1, .36, 1),
          opacity 180ms ease,
          transform 320ms cubic-bezier(.22, 1, .36, 1),
          visibility 0s;
      }

      .quickvint-tools-expanded {
        display: flex;
        min-height: 0;
        flex-direction: column;
        align-items: stretch;
        gap: 8px;
        overflow: visible;
      }

      .quickvint-tools.is-collapsed .quickvint-tools-expanded-shell {
        grid-template-rows: 0fr;
        opacity: 0;
        transform: translateY(-5px);
        visibility: hidden;
        transition:
          grid-template-rows 320ms cubic-bezier(.22, 1, .36, 1),
          opacity 160ms ease,
          transform 320ms cubic-bezier(.22, 1, .36, 1),
          visibility 0s 320ms;
      }

      .quickvint-tools.is-collapsed .quickvint-tools-expanded {
        overflow: hidden;
      }

      .quickvint-tools-collapse {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 38px;
        height: 38px;
        flex: 0 0 38px;
        padding: 0;
        border: 1px solid var(--autolister-arch-line, #d9d8ff);
        border-radius: 11px;
        background: linear-gradient(145deg, #ffffff 10%, var(--autolister-arch-tint, #f1efff) 100%);
        color: var(--autolister-arch-action, #5146e5);
        box-shadow: 0 6px 16px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.10);
        cursor: pointer;
        transition: background 180ms ease, border-color 180ms ease, box-shadow 180ms ease;
      }

      .quickvint-tools-collapse:hover {
        border-color: var(--autolister-arch-line, #aaa5ff);
        background: linear-gradient(145deg, #ffffff 0%, var(--autolister-arch-tint, #e8e5ff) 100%);
        box-shadow: 0 8px 18px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.16);
      }

      .quickvint-tools-collapse svg,
      .quickvint-tools-compact-chevron {
        width: 18px;
        height: 18px;
        fill: none;
        stroke: currentColor;
        stroke-width: 2.2;
        stroke-linecap: round;
        stroke-linejoin: round;
      }

      .quickvint-tools-compact {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        max-height: 0;
        margin-top: 0;
        padding: 0 15px 0 10px;
        border: 1px solid rgba(var(--autolister-arch-action-rgb, 107, 97, 255), 0.24);
        border-radius: 999px;
        background:
          radial-gradient(circle at 16% 20%, rgba(255, 255, 255, 0.95), transparent 32%),
          linear-gradient(115deg, var(--autolister-arch-canvas, #f7f5ff) 0%, #eef8ff 54%, #ecfffb 100%);
        color: var(--autolister-arch-action, #241c73);
        box-shadow: 0 10px 28px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.14);
        font: inherit;
        font-size: 13px;
        font-weight: 800;
        letter-spacing: -0.01em;
        opacity: 0;
        overflow: hidden;
        pointer-events: none;
        transform: translateY(5px) scale(0.97);
        visibility: hidden;
        cursor: pointer;
        transition:
          max-height 320ms cubic-bezier(.22, 1, .36, 1),
          margin-top 320ms cubic-bezier(.22, 1, .36, 1),
          opacity 180ms ease,
          transform 320ms cubic-bezier(.22, 1, .36, 1),
          box-shadow 180ms ease,
          border-color 180ms ease,
          visibility 0s 320ms;
      }

      .quickvint-tools.is-collapsed .quickvint-tools-compact {
        max-height: 46px;
        min-height: 46px;
        margin-top: 2px;
        opacity: 1;
        pointer-events: auto;
        transform: translateY(0) scale(1);
        visibility: visible;
        transition-delay: 80ms, 0s, 80ms, 80ms, 0s, 0s, 0s;
      }

      .quickvint-tools-compact:hover {
        border-color: rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.45);
        box-shadow: 0 13px 32px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.21);
      }

      .quickvint-tools-compact-mark {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 28px;
        height: 28px;
        border-radius: 50%;
        background: linear-gradient(145deg, var(--autolister-arch-action, #756cff), var(--autolister-arch-action, #4f46e5));
        color: #ffffff;
        box-shadow: 0 5px 12px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.28);
      }

      .quickvint-tools-compact-mark svg {
        width: 15px;
        height: 15px;
        fill: currentColor;
      }

      .quickvint-tools-compact-chevron {
        margin-left: 2px;
        color: var(--autolister-arch-action, #5b53d9);
      }

      .quickvint-tools-collapse:focus-visible,
      .quickvint-tools-compact:focus-visible {
        outline: 3px solid rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.22);
        outline-offset: 2px;
      }

      @media (prefers-reduced-motion: reduce) {
        .quickvint-tools,
        .quickvint-tools-expanded-shell,
        .quickvint-tools-compact,
        .quickvint-tools-collapse {
          transition: none !important;
        }
      }

      .quickvint-primary-tools,
      .quickvint-tool-options {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }

      .quickvint-tool-options {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 8px;
        width: 100%;
      }
      .quickvint-preference-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .quickvint-tool-options .quickvint-toggle-label,
      .quickvint-tool-options #${DESCRIPTION_LENGTH_TOGGLE_ID} .quickvint-length-option,
      .quickvint-tool-options #${OUTPUT_SHAPE_TOGGLE_ID} .quickvint-format-option {
        font-size: 13px;
        font-weight: 600;
      }

      #${DESCRIPTION_LENGTH_TOGGLE_ID} {
        display: inline-grid;
        grid-template-columns: repeat(2, minmax(47px, 1fr));
        align-items: center;
        width: 100px;
        height: 38px;
        min-height: 38px;
        padding: 3px;
        border: 1px solid var(--autolister-arch-line, #d9dde8);
        border-radius: 8px;
        background: #ffffff;
        box-shadow: 0 6px 16px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.07);
        transition: border-color 0.22s ease, box-shadow 0.22s ease, transform 0.22s ease;
      }

      #${DESCRIPTION_LENGTH_TOGGLE_ID}:hover {
        border-color: var(--autolister-arch-focus, #b8c0d8);
        box-shadow: 0 8px 18px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.09);
        transform: translateY(-1px);
      }

      #${DESCRIPTION_LENGTH_TOGGLE_ID}[data-loading="true"] {
        pointer-events: none;
        border-color: var(--autolister-arch-line, #e2e8f0);
        background: #ffffff;
        box-shadow: 0 4px 12px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.05);
      }

      #${DESCRIPTION_LENGTH_TOGGLE_ID}[data-loading="true"]:hover {
        border-color: var(--autolister-arch-line, #e2e8f0);
        box-shadow: 0 4px 12px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.05);
        transform: none;
      }

      #${DESCRIPTION_LENGTH_TOGGLE_ID} .quickvint-length-option {
        appearance: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        height: 30px;
        min-width: 0;
        padding: 0 7px;
        border: 0;
        border-radius: 6px;
        background: transparent;
        color: var(--autolister-arch-muted, #64748b);
        cursor: pointer;
        font-family: var(--autolister-font-ui, system-ui, sans-serif);
        font-size: 12px;
        font-weight: 800;
        line-height: 1;
        letter-spacing: 0;
        white-space: nowrap;
        transform: scale(1);
        transition: background 0.22s ease, color 0.22s ease, box-shadow 0.22s ease, transform 0.22s ease;
      }

      #${DESCRIPTION_LENGTH_TOGGLE_ID} .quickvint-length-option:hover {
        color: var(--autolister-arch-hover, #4338ca);
      }

      #${DESCRIPTION_LENGTH_TOGGLE_ID} .quickvint-length-option[aria-pressed="true"] {
        background: ${PRIMARY_BUTTON_BACKGROUND};
        color: #ffffff;
        box-shadow: 0 5px 12px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.2);
        transform: scale(1.015);
      }

      #${DESCRIPTION_LENGTH_TOGGLE_ID}[data-loading="true"] .quickvint-length-option {
        position: relative;
        overflow: hidden;
        background: var(--autolister-arch-stone, #eef2f7);
        color: transparent;
        cursor: wait;
      }

      #${DESCRIPTION_LENGTH_TOGGLE_ID}[data-loading="true"] .quickvint-length-option[aria-pressed="true"] {
        background: var(--autolister-arch-stone, #eef2f7);
        color: transparent;
        box-shadow: none;
        transform: none;
      }

      #${DESCRIPTION_LENGTH_TOGGLE_ID}[data-loading="true"] .quickvint-length-option::after,
      #${OUTPUT_SHAPE_TOGGLE_ID}[data-loading="true"] .format-chip::after,
      .quickvint-binary-toggle[data-loading="true"] .quickvint-toggle-label::after,
      .quickvint-binary-toggle[data-loading="true"] .quickvint-toggle-switch::after {
        content: "";
        position: absolute;
        inset: 0;
        background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.78) 50%, transparent 100%);
        transform: translateX(-100%);
        animation: quickvintSkeletonSweep 1.25s ease-in-out infinite;
      }

      #${OUTPUT_SHAPE_TOGGLE_ID} {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        height: 38px;
        min-height: 38px;
        padding: 3px;
        border: 1px solid var(--autolister-arch-line, #d9dde8);
        border-radius: 8px;
        background: #ffffff;
        box-shadow: 0 6px 16px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.07);
        transition: border-color 0.22s ease, box-shadow 0.22s ease, transform 0.22s ease;
      }

      #${OUTPUT_SHAPE_TOGGLE_ID}:hover {
        border-color: var(--autolister-arch-focus, #b8c0d8);
        box-shadow: 0 8px 18px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.09);
        transform: translateY(-1px);
      }

      #${OUTPUT_SHAPE_TOGGLE_ID}[data-loading="true"] {
        pointer-events: none;
        border-color: var(--autolister-arch-line, #e2e8f0);
        background: #ffffff;
        box-shadow: 0 4px 12px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.05);
      }

      #${OUTPUT_SHAPE_TOGGLE_ID}[data-loading="true"]:hover {
        border-color: var(--autolister-arch-line, #e2e8f0);
        box-shadow: 0 4px 12px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.05);
        transform: none;
      }

      #${OUTPUT_SHAPE_TOGGLE_ID} .quickvint-format-option {
        appearance: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 34px;
        height: 30px;
        padding: 0;
        border: 0;
        background: transparent;
        cursor: pointer;
      }

      #${OUTPUT_SHAPE_TOGGLE_ID} .quickvint-format-option:disabled {
        cursor: wait;
      }

      #${OUTPUT_SHAPE_TOGGLE_ID} .format-chip {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 30px;
        height: 30px;
        overflow: hidden;
        border: 1px solid transparent;
        border-radius: 6px;
        background: transparent;
        transition: background 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease;
      }

      #${OUTPUT_SHAPE_TOGGLE_ID} .quickvint-format-option:hover .format-chip {
        background: var(--autolister-arch-canvas, #f8fafc);
      }

      #${OUTPUT_SHAPE_TOGGLE_ID} .format-icon {
        display: flex;
        flex-direction: column;
        gap: 2px;
        width: 20px;
      }

      #${OUTPUT_SHAPE_TOGGLE_ID} .format-icon-bullet {
        display: flex;
        align-items: center;
        gap: 3px;
      }

      #${OUTPUT_SHAPE_TOGGLE_ID} .format-icon-bullet::before {
        content: "";
        width: 4px;
        height: 4px;
        flex: 0 0 auto;
        border-radius: 50%;
        background: var(--autolister-arch-line, #d1d5db);
        transition: background-color 0.2s;
      }

      #${OUTPUT_SHAPE_TOGGLE_ID} .format-icon-bullet span,
      #${OUTPUT_SHAPE_TOGGLE_ID} .format-icon-para span {
        display: block;
        height: 3px;
        border-radius: 1.5px;
        background: #cccccc;
        transition: background-color 0.2s;
      }

      #${OUTPUT_SHAPE_TOGGLE_ID} .format-icon-bullet span {
        flex: 1;
      }

      #${OUTPUT_SHAPE_TOGGLE_ID} .format-icon-para span {
        width: 100%;
      }

      #${OUTPUT_SHAPE_TOGGLE_ID} .format-icon-para span:last-child {
        width: 60%;
      }

      #${OUTPUT_SHAPE_TOGGLE_ID} .quickvint-format-option[aria-pressed="true"] .format-chip {
        background: var(--autolister-arch-tint, #eef2ff);
        border-color: var(--autolister-arch-action, #667eea);
        box-shadow: 0 0 0 1px var(--autolister-arch-action, #667eea);
      }

      #${OUTPUT_SHAPE_TOGGLE_ID} .quickvint-format-option[aria-pressed="true"] .format-icon-bullet::before {
        background: var(--autolister-arch-action, #667eea);
      }

      #${OUTPUT_SHAPE_TOGGLE_ID} .quickvint-format-option[aria-pressed="true"] .format-icon-bullet span,
      #${OUTPUT_SHAPE_TOGGLE_ID} .quickvint-format-option[aria-pressed="true"] .format-icon-para span {
        background: var(--autolister-arch-line, #a5b4fc);
      }

      #${OUTPUT_SHAPE_TOGGLE_ID}[data-loading="true"] .format-chip {
        background: var(--autolister-arch-stone, #eef2f7);
        border-color: transparent;
        box-shadow: none;
      }

      .quickvint-binary-toggle {
        display: inline-flex;
        align-items: center;
        justify-content: space-between;
        gap: 9px;
        height: 38px;
        min-height: 38px;
        padding: 5px 7px 5px 12px;
        border: 1px solid var(--autolister-arch-line, #d9dde8);
        border-radius: 8px;
        background: #ffffff;
        color: var(--autolister-arch-muted, #475569);
        cursor: pointer;
        font-family: var(--autolister-font-ui, system-ui, sans-serif);
        font-size: 12px;
        font-weight: 800;
        line-height: 1;
        white-space: nowrap;
        box-shadow: 0 6px 16px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.07);
        transition: border-color 0.22s ease, background 0.22s ease, color 0.22s ease, box-shadow 0.22s ease, transform 0.22s ease;
      }

      .quickvint-binary-toggle:hover {
        border-color: var(--autolister-arch-focus, #b8c0d8);
        background: var(--autolister-arch-canvas, #f8fafc);
        transform: translateY(-1px);
      }

      .quickvint-binary-toggle[aria-pressed="true"] {
        border-color: var(--autolister-arch-action, #8b7cf6);
        background: linear-gradient(135deg, var(--autolister-arch-tint, #eef2ff) 0%, var(--autolister-arch-canvas, #f5f3ff) 100%);
        color: var(--autolister-arch-hover, #4338ca);
        box-shadow: 0 8px 20px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.16);
      }

      .quickvint-binary-toggle:disabled {
        cursor: not-allowed;
        opacity: 0.58;
        transform: none;
        box-shadow: 0 3px 8px rgba(var(--autolister-arch-ink-rgb, 17, 24, 39), 0.08);
      }

      .quickvint-binary-toggle[data-loading="true"] {
        cursor: wait;
        opacity: 1;
        pointer-events: none;
        border-color: var(--autolister-arch-line, #e2e8f0);
        background: #ffffff;
        color: transparent;
        box-shadow: 0 4px 12px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.05);
      }

      .quickvint-binary-toggle[data-loading="true"]:hover {
        border-color: var(--autolister-arch-line, #e2e8f0);
        background: #ffffff;
        transform: none;
      }

      .quickvint-binary-toggle:disabled:hover {
        border-color: var(--autolister-arch-line, #d9dde8);
        background: #ffffff;
        transform: none;
      }

      .quickvint-binary-toggle .quickvint-toggle-label {
        position: relative;
        line-height: 1;
      }

      .quickvint-binary-toggle[data-loading="true"] .quickvint-toggle-label {
        width: 48px;
        height: 12px;
        overflow: hidden;
        border-radius: 999px;
        background: var(--autolister-arch-stone, #eef2f7);
        color: transparent;
      }

      .quickvint-binary-toggle .quickvint-toggle-switch {
        position: relative;
        width: 36px;
        height: 20px;
        flex: 0 0 auto;
        border-radius: 999px;
        background: var(--autolister-arch-line, #cbd5e1);
        box-shadow: inset 0 0 0 1px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.06);
        transition: background 0.22s ease, box-shadow 0.22s ease;
      }

      .quickvint-binary-toggle .quickvint-toggle-knob {
        position: absolute;
        top: 3px;
        left: 3px;
        width: 14px;
        height: 14px;
        border-radius: 999px;
        background: #ffffff;
        box-shadow: 0 1px 4px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.28);
        transition: transform 0.22s ease;
      }

      .quickvint-binary-toggle[aria-pressed="true"] .quickvint-toggle-switch,
      .quickvint-binary-toggle[aria-checked="true"] .quickvint-toggle-switch {
        background: ${PRIMARY_BUTTON_BACKGROUND};
        box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.18);
      }

      .quickvint-binary-toggle[aria-pressed="true"] .quickvint-toggle-knob,
      .quickvint-binary-toggle[aria-checked="true"] .quickvint-toggle-knob {
        transform: translateX(16px);
      }

      .quickvint-binary-toggle[data-loading="true"] .quickvint-toggle-switch {
        overflow: hidden;
        background: var(--autolister-arch-line, #e2e8f0);
        box-shadow: inset 0 0 0 1px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.04);
      }

      .quickvint-binary-toggle[data-loading="true"] .quickvint-toggle-knob,
      .quickvint-binary-toggle[data-loading="true"][aria-pressed="true"] .quickvint-toggle-knob {
        transform: translateX(8px);
        box-shadow: 0 1px 3px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.16);
      }

      .quickvint-note-control {
        display: inline-flex;
        align-items: center;
        height: 38px;
        border: 1px solid var(--autolister-arch-line, #d9dde8);
        border-radius: 8px;
        background: #ffffff;
        box-shadow: 0 6px 16px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.07);
        overflow: hidden;
        transition: border-color 0.22s ease, box-shadow 0.22s ease, transform 0.22s ease;
      }

      .quickvint-note-control .quickvint-binary-toggle {
        height: 36px;
        min-height: 36px;
        border: 0;
        border-radius: 0;
        box-shadow: none;
      }

      .quickvint-note-control:hover {
        border-color: var(--autolister-arch-focus, #b8c0d8);
        box-shadow: 0 8px 18px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.09);
        transform: translateY(-1px);
      }

      .quickvint-note-control[data-active="true"] {
        border-color: var(--autolister-arch-action, #8b7cf6);
        background: linear-gradient(135deg, var(--autolister-arch-tint, #eef2ff) 0%, var(--autolister-arch-canvas, #f5f3ff) 100%);
        box-shadow: 0 8px 20px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.16);
      }

      .quickvint-note-control[data-active="true"] .quickvint-binary-toggle,
      .quickvint-note-control[data-active="true"] .quickvint-note-edit {
        background: transparent;
      }

      .quickvint-note-control[data-active="true"] .quickvint-note-edit {
        border-left-color: rgba(var(--autolister-arch-action-rgb, 139, 124, 246), 0.45);
        color: var(--autolister-arch-hover, #4338ca);
      }

      .quickvint-note-control:hover .quickvint-binary-toggle,
      .quickvint-note-control:hover .quickvint-note-edit {
        transform: none;
      }

      .quickvint-note-edit {
        appearance: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 36px;
        height: 36px;
        min-width: 36px;
        padding: 0;
        border: 0;
        border-left: 1px solid var(--autolister-arch-line, #e2e8f0);
        border-radius: 0;
        background: #ffffff;
        color: var(--autolister-arch-muted, #475569);
        cursor: pointer;
        box-shadow: none;
        transition: background 0.22s ease, color 0.22s ease;
      }

      .quickvint-note-edit:hover {
        background: var(--autolister-arch-canvas, #f8fafc);
        color: var(--autolister-arch-hover, #4338ca);
      }

      .quickvint-note-edit:disabled {
        cursor: wait;
        opacity: 0.58;
        transform: none;
      }

      .quickvint-note-edit svg {
        width: 15px;
        height: 15px;
      }

      @keyframes quickvintSkeletonSweep {
        0% {
          transform: translateX(-100%);
        }
        100% {
          transform: translateX(100%);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        #${DESCRIPTION_LENGTH_TOGGLE_ID},
        #${DESCRIPTION_LENGTH_TOGGLE_ID} .quickvint-length-option,
        #${OUTPUT_SHAPE_TOGGLE_ID},
        #${OUTPUT_SHAPE_TOGGLE_ID} .format-chip,
        .quickvint-binary-toggle,
        .quickvint-note-edit,
        .quickvint-binary-toggle .quickvint-toggle-switch,
        .quickvint-binary-toggle .quickvint-toggle-knob {
          transition-duration: 1ms !important;
        }

        #${DESCRIPTION_LENGTH_TOGGLE_ID}:hover,
        #${OUTPUT_SHAPE_TOGGLE_ID}:hover,
        .quickvint-binary-toggle:hover,
        .quickvint-note-control:hover,
        .quickvint-note-edit:hover,
        #${DESCRIPTION_LENGTH_TOGGLE_ID} .quickvint-length-option[aria-pressed="true"] {
          transform: none;
        }

        #${DESCRIPTION_LENGTH_TOGGLE_ID}[data-loading="true"] .quickvint-length-option::after,
        #${OUTPUT_SHAPE_TOGGLE_ID}[data-loading="true"] .format-chip::after,
        .quickvint-binary-toggle[data-loading="true"] .quickvint-toggle-label::after,
        .quickvint-binary-toggle[data-loading="true"] .quickvint-toggle-switch::after {
          animation: none;
        }
      }

      /* TOAST NOTIFICATION */
      #quickvint-toast {
        position: fixed;
        top: 120px;
        right: 24px;
        transform: translateY(-20px);
        background: var(--autolister-arch-action, #4f46e5); /* Brand Purple */
        color: #ffffff;
        padding: 14px 18px; /* Slightly tighter horizontal padding */
        border-radius: 12px; /* Fixed radius instead of pill */
        z-index: 2147483647;
        font-family: var(--autolister-font-ui, system-ui, sans-serif);
        font-size: 14px;
        font-weight: 500;
        line-height: 1.4;
        box-shadow: 0 10px 25px -5px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.4), 0 8px 10px -6px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.2);
        display: flex;
        align-items: flex-start; /* Align to top in case of multiline */
        gap: 12px;
        opacity: 0;
        visibility: hidden;
        transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        pointer-events: auto;
        min-width: 320px; /* Force minimum width */
        max-width: 450px; /* Don't get too wide */
      }

      #quickvint-toast.error {
        background: #dc2626; /* Red for errors */
        box-shadow: 0 10px 25px -5px rgba(220, 38, 38, 0.4), 0 8px 10px -6px rgba(220, 38, 38, 0.2);
      }

      #quickvint-toast.info {
        background: #0891b2; /* Cyan for info/tips */
        box-shadow: 0 10px 25px -5px rgba(8, 145, 178, 0.4), 0 8px 10px -6px rgba(8, 145, 178, 0.2);
      }

      #quickvint-toast.success {
        background: var(--autolister-arch-positive, #059669); /* Green for success */
        box-shadow: 0 10px 25px -5px rgba(var(--autolister-arch-positive-rgb, 5, 150, 105), 0.4), 0 8px 10px -6px rgba(var(--autolister-arch-positive-rgb, 5, 150, 105), 0.2);
      }

      #quickvint-toast.paywall {
        box-sizing: border-box;
        background: linear-gradient(180deg, #ffffff 0%, var(--autolister-arch-canvas, #fbfcff) 100%);
        color: var(--autolister-arch-ink, #111827);
        border: 1px solid rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.14);
        border-radius: 18px;
        padding: 17px;
        min-width: 390px;
        max-width: 450px;
        gap: 10px;
        box-shadow: 0 26px 80px rgba(var(--autolister-arch-ink-rgb, 17, 24, 39), 0.2), 0 10px 26px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.14);
        max-height: calc(100dvh - 32px);
        transition-property: opacity, transform;
        overflow-y: auto;
      }

      #quickvint-toast.paywall.combined-pricing {
        max-width: 640px;
        background: white;
        min-width: 0;
      }
      #quickvint-toast.combined-pricing .paywall-options {
        display: grid;
        grid-template-columns: 1.15fr 1fr;
        gap: 16px;
      }
      #quickvint-toast.combined-pricing .paywall-group {
        min-width: 0;
      }
      #quickvint-toast.combined-pricing .paywall-group h3 {
        margin: 0;
        font: 650 16px/1.25 var(--autolister-font-ui, system-ui, sans-serif);
        color: var(--autolister-arch-action, #182034);
      }
      #quickvint-toast.combined-pricing .paywall-group p {
        margin: 3px 0 9px;
        font-family: inherit;
        font-size: 13px;
        font-weight: 400;
        line-height: 1.35;
        color: var(--autolister-arch-action, #526079);
      }
      #quickvint-toast.combined-pricing .paywall-group-items {
        display: grid;
        gap: 6px;
      }
      #quickvint-toast.combined-pricing .paywall-option {
        margin: 0;
        min-height: 53px;
        border: 1px solid var(--autolister-arch-line, #d9ddea);
        background: white;
        padding: 9px;
        gap: 6px;
      }
      #quickvint-toast.combined-pricing .paywall-option-name {
        overflow-wrap: anywhere;
      }
      #quickvint-toast.paywall .paywall-option-side:has(.paywall-renewal) {
        min-width: 0;
        white-space: normal;
        overflow-wrap: break-word;
      }
      #quickvint-toast.paywall.combined-pricing .paywall-option-side {
        min-width: 0;
        max-width: 100%;
        white-space: normal;
      }
      #quickvint-toast.paywall.combined-pricing .monthly .paywall-option {
        grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
      }
      #quickvint-toast.paywall.combined-pricing .paywall-group-items {
        grid-auto-rows: minmax(58px, auto);
      }
      #quickvint-toast.paywall.combined-pricing .paywall-secondary-action {
        min-height: 32px;
        display: flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        border-top: 1px solid var(--autolister-arch-line, #e2e5ed);
        padding-top: 8px;
        margin-top: 4px;
        color: var(--autolister-arch-action, #4046a6);
        font-size: 13px;
        font-weight: 550;
        text-decoration: underline;
        text-underline-offset: 3px;
      }
      #quickvint-toast.paywall.combined-pricing .paywall-option-name,
      #quickvint-toast.paywall.combined-pricing .paywall-option-price {
        font-weight: 700;
      }
      #quickvint-toast .paywall-renewal {
        display: block;
        color: var(--autolister-arch-action, #526079);
        font: 400 12px/1.35 system-ui;
      }
      @media (max-width: 799px) {
        #quickvint-toast.combined-pricing .paywall-options {
          grid-template-columns: minmax(0, 1fr);
        }
        #quickvint-toast.combined-pricing .once .paywall-group-items {
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }
        #quickvint-toast.combined-pricing .once .paywall-option {
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          grid-template-rows: 1fr auto;
          align-items: start;
          align-content: center;
          justify-items: start;
          padding: 9px 8px;
          gap: 4px;
        }
        #quickvint-toast.combined-pricing .once .paywall-option-side {
          text-align: start;
        }
      }
      #quickvint-toast.paywall.combined-pricing .paywall-title {
        font-size: 20px;
        font-weight: 680;
        line-height: 1.2;
        letter-spacing: -0.3px;
      }
      #quickvint-toast.paywall.combined-pricing .paywall-header {
        margin: 1px 28px 14px 0;
      }
      #quickvint-toast.paywall.combined-pricing .toast-close {
        width: 40px;
        height: 40px;
        top: 2px;
        right: 2px;
        margin: 0;
      }
      #quickvint-toast.paywall.combined-pricing .paywall-option-limits {
        color: #586378;
        font-size: 12px;
        font-weight: 500;
        line-height: 1.3;
      }
      #quickvint-toast.paywall.combined-pricing .once .paywall-option {
        background: var(--autolister-arch-canvas, #f8f9fc);
      }
      #quickvint-toast.paywall.combined-pricing .once .paywall-option:hover:not(:disabled) {
        background: var(--autolister-arch-tint, #f0f1fc);
      }
      @media (min-width: 800px) {
        #quickvint-toast.paywall.combined-pricing .paywall-options {
          row-gap: 0;
          column-gap: 20px;
        }
        #quickvint-toast.combined-pricing .paywall-group {
          display: grid;
          grid-row: span 3;
          grid-template-rows: subgrid;
        }
        #quickvint-toast.combined-pricing .paywall-group-items {
          grid-auto-rows: minmax(58px, 1fr);
        }
        #quickvint-toast.paywall.combined-pricing .paywall-secondary-action {
          justify-content: flex-end;
        }
      }
      @media (max-width: 520px) {
        #quickvint-toast.paywall {
          min-width: 0;
        }
      }
      #quickvint-toast.paywall::before {
        content: "";
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 3px;
        background: linear-gradient(90deg, var(--autolister-arch-positive, #10b981), #38bdf8, var(--autolister-arch-action, #4f46e5));
        pointer-events: none;
        z-index: 0;
      }

      #quickvint-toast.visible {
        opacity: 1;
        visibility: visible;
        transform: translateY(0);
      }

      #quickvint-toast .toast-icon {
        flex-shrink: 0; /* Don't squash icon */
        margin-top: 1px; /* Align slightly with text */
      }

      #quickvint-toast .toast-image {
        display: block;
        width: 32px;
        height: 32px;
        object-fit: contain;
      }

      #quickvint-toast .toast-content {
        flex: 1;
        /* Allow wrapping normally */
      }

      #quickvint-toast.has-actions .toast-content {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      #quickvint-toast .toast-message-text {
        display: block;
      }

      #quickvint-toast .toast-actions {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 7px;
        margin-top: 2px;
      }

      #quickvint-toast .toast-link {
        box-sizing: border-box;
        appearance: none;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        width: auto;
        min-width: 190px;
        max-width: 100%;
        min-height: 34px;
        padding: 8px 12px;
        border-radius: 9px;
        border: 1px solid rgba(255, 255, 255, 0.28);
        background: rgba(255, 255, 255, 0.13);
        color: inherit;
        cursor: pointer;
        font: inherit;
        text-decoration: none;
        font-size: 13px;
        font-weight: 850;
        line-height: 1.2;
      }

      #quickvint-toast .toast-link.primary {
        background: rgba(255, 255, 255, 0.2);
        border-color: rgba(255, 255, 255, 0.42);
      }

      #quickvint-toast .toast-link:hover {
        background: rgba(255, 255, 255, 0.26);
        text-decoration: none;
      }

      #quickvint-toast .toast-action-button:not(.toast-link) {
        appearance: none;
        border: 0;
        background: transparent;
        color: inherit;
        cursor: pointer;
        font: inherit;
        font-weight: 700;
        margin-left: 12px;
        padding: 0;
        text-decoration: underline;
        white-space: nowrap;
      }

      #quickvint-toast .toast-action-button:not(.toast-link):hover {
        opacity: 0.86;
      }

      #quickvint-toast.account-paused {
        box-sizing: border-box;
        width: min(420px, calc(100vw - 24px));
        min-width: 0;
        max-width: 420px;
        padding: 14px;
        gap: 12px;
        background: #ffffff;
        color: var(--autolister-arch-muted, #475569);
        border: 1px solid var(--autolister-arch-line, #e2e8f0);
        box-shadow: 0 8px 28px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.12);
        font-weight: 400;
      }

      #quickvint-toast.account-paused .toast-content {
        min-width: 0;
        gap: 4px;
      }

      #quickvint-toast.account-paused .toast-title {
        color: var(--autolister-arch-ink, #0f172a);
        font-size: 15px;
        font-weight: 650;
        padding-right: 24px;
      }

      #quickvint-toast.account-paused .toast-actions {
        flex-direction: row;
        gap: 8px;
        margin-top: 8px;
      }

      #quickvint-toast.account-paused .toast-link {
        flex: 1;
        justify-content: center;
        min-width: 0;
        min-height: 36px;
        padding: 8px 10px;
        border-radius: 7px;
        border-color: var(--autolister-arch-line, #cbd5e1);
        background: #ffffff;
        color: var(--autolister-arch-ink, #334155);
        font-weight: 600;
        text-align: center;
      }

      #quickvint-toast.account-paused .toast-link.primary {
        background: var(--autolister-arch-action, #4f46e5);
        border-color: var(--autolister-arch-action, #4f46e5);
        color: #ffffff;
      }

      #quickvint-toast.account-paused .toast-link:hover { background: var(--autolister-arch-stone, #f1f5f9); }
      #quickvint-toast.account-paused .toast-link.primary:hover { background: var(--autolister-arch-hover, #4338ca); }
      #quickvint-toast.account-paused .toast-link:focus-visible { outline: 2px solid var(--autolister-arch-action, #4f46e5); outline-offset: 2px; }
      #quickvint-toast.account-paused .toast-link > span:last-child { display: none; }
      #quickvint-toast.account-paused .toast-close { position: absolute; top: 12px; right: 12px; margin: 0; color: var(--autolister-arch-muted, #64748b); }
      #quickvint-toast.account-paused .toast-close:hover { color: var(--autolister-arch-ink, #0f172a); background: var(--autolister-arch-stone, #f1f5f9); }
      @media (max-width: 480px) {
        #quickvint-toast.account-paused .toast-link { min-height: 44px; }
      }
      @media (max-width: 360px) {
        #quickvint-toast.account-paused .toast-actions { flex-direction: column; align-items: stretch; }
        #quickvint-toast.account-paused .toast-link { flex: none; width: 100%; }
      }

      #quickvint-toast.paywall .paywall-logo {
        flex: 0 0 auto;
        width: 38px;
        height: 38px;
        border-radius: 12px;
        display: block;
        background: #ffffff;
        border: 1px solid rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.12);
        box-shadow: 0 6px 14px rgba(var(--autolister-arch-ink-rgb, 17, 24, 39), 0.08);
      }

      #quickvint-toast.paywall .paywall-body {
        position: relative;
        z-index: 1;
        flex: 1;
        min-width: 0;
      }

      #quickvint-toast.paywall .paywall-header {
        display: flex;
        align-items: center;
        gap: 11px;
        margin: 1px 28px 10px 0;
      }

      #quickvint-toast.paywall .paywall-kicker {
        color: #667085;
        font-size: 11px;
        font-weight: 760;
        line-height: 1.1;
        margin-bottom: 3px;
      }

      #quickvint-toast.paywall .paywall-title {
        margin: 0;
        color: var(--autolister-arch-ink, #111827);
        font-size: 16px;
        font-weight: 800;
        letter-spacing: 0;
        line-height: 1.2;
      }

      #quickvint-toast.paywall .paywall-message {
        color: #5b6472;
        font-size: 13px;
        line-height: 1.5;
        margin: 0 0 11px;
      }

      #quickvint-toast.paywall .paywall-options {
        display: grid;
        gap: 9px;
        margin: 2px 0 13px;
      }
      #quickvint-toast.paywall [hidden] { display: none !important; }
      #quickvint-toast.paywall .paywall-billing-toggle { display: flex; gap: 4px; margin: 10px 0; padding: 3px; background: var(--autolister-arch-tint, #f1f3f7); border-radius: 9px; }
      #quickvint-toast.paywall .paywall-billing-toggle button { flex: 1; min-width: 0; min-height: 44px; padding: 8px; border: 0; border-radius: 7px; background: transparent; color: var(--autolister-arch-ink, #374151); font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; overflow-wrap: anywhere; }
      #quickvint-toast.paywall .paywall-billing-toggle button[aria-selected="true"] { background: white; color: var(--autolister-arch-hover, #4338ca); box-shadow: 0 1px 3px #0001; }
      #quickvint-toast.paywall .paywall-billing-toggle button:focus-visible { outline: 2px solid var(--autolister-arch-action, #4f46e5); }
      #quickvint-toast.paywall .paywall-unit-price { color: #525e70; font-size: 12px; line-height: 1.4; white-space: normal; }
      #quickvint-toast.paywall .paywall-unit-note { color: #525e70; font-size: 12px; line-height: 1.5; margin: 6px 0; }

      #quickvint-toast.paywall .paywall-option {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        align-items: center;
        gap: 10px;
        width: 100%;
        min-height: 52px;
        padding: 10px 11px;
        border: 1px solid var(--autolister-arch-line, #e5e7eb);
        border-radius: 12px;
        background: #ffffff;
        box-shadow: 0 1px 2px rgba(var(--autolister-arch-ink-rgb, 17, 24, 39), 0.04);
        cursor: pointer;
        font-family: inherit;
        text-align: left;
        transition: border-color 140ms ease, background 140ms ease, box-shadow 140ms ease, transform 140ms ease;
      }

      #quickvint-toast.paywall .paywall-option:hover:not(:disabled) {
        border-color: var(--autolister-arch-line, #c7d2fe);
        background: var(--autolister-arch-canvas, #fbfbff);
        box-shadow: 0 7px 18px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.12);
        transform: translateY(-1px);
      }

      #quickvint-toast.paywall .paywall-option:focus-visible {
        outline: 2px solid rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.45);
        outline-offset: 2px;
      }

      #quickvint-toast.paywall .paywall-option.muted {
        background: var(--autolister-arch-canvas, #f8fafc);
      }

      #quickvint-toast.paywall .paywall-option:disabled {
        cursor: default;
        opacity: 0.74;
        transform: none;
      }

      #quickvint-toast.paywall .paywall-option[data-checkout-pending="true"] {
        cursor: wait;
        opacity: 0.86;
      }

      #quickvint-toast.paywall .paywall-option-main {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 7px;
        min-width: 0;
      }

      #quickvint-toast.paywall .paywall-option-name {
        color: var(--autolister-arch-ink, #111827);
        font-size: 13px;
        font-weight: 850;
        line-height: 1.2;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: normal;
      }

      #quickvint-toast.paywall .paywall-option-badge {
        flex: 0 0 auto;
        padding: 3px 6px;
        border-radius: 999px;
        background: var(--autolister-arch-tint, #ecfdf5);
        color: var(--autolister-arch-positive, #047857);
        border: 1px solid var(--autolister-arch-tint, #bbf7d0);
        font-size: 10px;
        font-weight: 850;
        line-height: 1;
        white-space: nowrap;
      }

      #quickvint-toast.paywall .paywall-option-badge.most-popular {
        background: var(--autolister-arch-canvas, #f4f2ff);
        color: var(--autolister-arch-action, #4f46e5);
        border-color: var(--autolister-arch-line, #ddd6fe);
      }

      #quickvint-toast.paywall .paywall-option-side {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 2px;
        text-align: right;
        white-space: nowrap;
      }

      #quickvint-toast.paywall .paywall-option-price {
        color: var(--autolister-arch-ink, #111827);
        font-size: 13px;
        font-weight: 850;
        line-height: 1.1;
      }

      #quickvint-toast.paywall .paywall-option-limits {
        flex-basis: 100%;
        white-space: normal;
        color: #667085;
        font-size: 11px;
        font-weight: 720;
        line-height: 1.15;
      }

      #quickvint-toast.paywall .paywall-action {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        width: 100%;
        min-height: 38px;
        padding: 0 14px;
        border-radius: 10px;
        background: var(--autolister-arch-ink, #111827);
        color: #ffffff;
        border: 0;
        cursor: pointer;
        font-family: inherit;
        text-decoration: none;
        font-size: 13px;
        font-weight: 800;
        box-shadow: 0 10px 22px rgba(var(--autolister-arch-ink-rgb, 17, 24, 39), 0.18);
      }

      #quickvint-toast.paywall .paywall-action:hover:not(:disabled) {
        background: var(--autolister-arch-ink, #1f2937);
      }

      #quickvint-toast.paywall .paywall-action:disabled {
        cursor: wait;
        opacity: 0.78;
      }

      #quickvint-toast.paywall .paywall-secondary-action {
        display: inline-flex;
        justify-content: center;
        width: 100%;
        margin-top: 9px;
        color: var(--autolister-arch-action, #4f46e5);
        text-decoration: none;
        font-size: 12px;
        font-weight: 800;
      }

      #quickvint-toast.paywall .paywall-secondary-action:hover {
        text-decoration: underline;
      }

      #quickvint-toast.paywall .paywall-trust {
        margin-top: 9px;
        color: #778196;
        font-size: 11px;
        font-weight: 650;
        line-height: 1.35;
        text-align: center;
      }

      #quickvint-toast.paywall.two-plans {
        inset: 0;
        margin: auto;
        min-width: 0;
        width: min(430px, calc(100vw - 24px));
        height: fit-content;
        max-height: calc(100dvh - 24px);
        overscroll-behavior: contain;
        box-shadow: 0 16px 52px #14271e29, 0 0 0 100vmax #14271e38;
      }
      #quickvint-toast .al-checkout-host {width:100%;height:var(--field-height);--field-height:66px;}
      #quickvint-toast .al-checkout-auth {height:calc(var(--field-height) + 62px);}
      #quickvint-toast .al-offer .seller-submit[hidden] {display:none;}
      @media (max-width: 430px) {
        /* Reserve a second line for longer receipt and recovery labels. */
        #quickvint-toast .al-checkout-host {--field-height:84px;}
      }
      #quickvint-toast .al-offer .al-buy[data-duplicate=true] {cursor:not-allowed;}
      #quickvint-toast .al-checkout-error:not([hidden]) {color:#96341c;font-size:13px;line-height:1.35;margin-top:-7px;}
      #quickvint-toast .al-existing-account {
        display:block; margin:10px auto 0; padding:6px; border:0; color:#116449;
        background:none; cursor:pointer; font:inherit; font-size:13px; font-weight:600;
      }
      #quickvint-toast .al-verify {padding:11px 16px;border:0;border-radius:8px;color:white;
        background:#151917;cursor:pointer;font-size:14px;font-weight:600;margin-top:12px}
      #quickvint-toast.two-plans .al-host{margin-top:16px;padding:3px;}
      #quickvint-toast.two-plans .paywall-header>div{display:flex;flex-direction:column-reverse;gap:4px}
      #quickvint-toast.two-plans .paywall-kicker{font-size:13px;color:#5c5f66;font-weight:500;margin:0;text-transform:none;letter-spacing:normal}
      #quickvint-toast.two-plans .paywall-title{font-size:21px;letter-spacing:-.4px;font-weight:670;margin:0}
      #quickvint-toast.two-plans .paywall-title:focus{outline:none}
      #quickvint-toast.two-plans button {user-select:none;-webkit-user-select:none;}
      #quickvint-toast .toast-close {
        background: transparent;
        border: none;
        color: rgba(255,255,255,0.7);
        cursor: pointer;
        font-size: 20px;
        line-height: .8;
        padding: 4px;
        margin: -2px -4px 0 0;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s;
        flex-shrink: 0;
        border-radius: 4px;
        width: 24px;
        height: 24px;
      }

      #quickvint-toast .toast-close:hover {
        background: rgba(255,255,255,0.15);
        color: #ffffff;
      }

      #quickvint-toast.paywall .toast-close {
        position: absolute;
        top: 12px;
        right: 12px;
        color: #9ca3af;
        z-index: 2;
      }

      #quickvint-toast.paywall .toast-close:hover {
        background: var(--autolister-arch-stone, #f3f4f6);
        color: var(--autolister-arch-ink, #111827);
      }

      /* Icons are emojis, but if we use text/svg later, ensure they pop */
      #quickvint-toast.error .toast-icon { text-shadow: 0 0 10px rgba(220, 38, 38, 0.5); }
      #quickvint-toast.success .toast-icon { text-shadow: 0 0 10px rgba(var(--autolister-arch-positive-rgb, 5, 150, 105), 0.5); }
      #quickvint-toast.info .toast-icon { text-shadow: 0 0 10px rgba(8, 145, 178, 0.5); }

      @media (min-width: 681px) {
        #${BATCH_MODAL_ID}:not(.organizing):not(.generating) .batch-content {
          height:auto; min-height:0;
        }
        #${BATCH_MODAL_ID}:not(.organizing):not(.generating) .batch-body {min-height:0;flex:auto}
        #${BATCH_MODAL_ID}:not(.organizing):not(.generating) .batch-actions:has(.batch-group[hidden]) {display:none}
        #${BATCH_MODAL_ID}:not(.organizing):not(.generating) .batch-source-grid {margin-bottom:18px}
      }
      #${BATCH_MODAL_ID} .batch-source-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }

      #${BATCH_MODAL_ID} .batch-phone-receiving {
        display: flex;
        flex: 1 1 auto;
        min-height: 278px;
        align-items: center;
        justify-content: center;
        text-align: center;
      }

      #${BATCH_MODAL_ID} .batch-phone-receiving-content {
        display: flex;
        width: min(260px, 100%);
        flex-direction: column;
        align-items: center;
      }

      #${BATCH_MODAL_ID} .batch-phone-receiving .batch-wait-title {
        font-size: 18px;
      }

      #${BATCH_MODAL_ID} .batch-phone-receiving .batch-wait-copy {
        margin-top: 6px;
        font-size: 13px;
      }

      #${BATCH_MODAL_ID} .quickvint-treadmill {
        --quickvint-treadmill-size: 76px;
        --quickvint-treadmill-cube: calc(var(--quickvint-treadmill-size) * .2);
        display: inline-flex;
        width: var(--quickvint-treadmill-size);
        height: calc(var(--quickvint-treadmill-size) * .59);
        margin-bottom: 18px;
        align-items: center;
        justify-content: center;
        color: var(--autolister-arch-action, #4f46e5);
        flex-shrink: 0;
      }

      #${BATCH_MODAL_ID} .quickvint-treadmill-track {
        display: flex;
        width: 100%;
        height: calc(100% - var(--quickvint-treadmill-cube) / 2);
        padding-bottom: calc(var(--quickvint-treadmill-cube) / 2);
        align-items: flex-end;
        justify-content: center;
      }

      #${BATCH_MODAL_ID} .quickvint-treadmill-cube {
        --quickvint-treadmill-height: calc(var(--quickvint-treadmill-size) * .8);
        display: flex;
        width: var(--quickvint-treadmill-cube);
        height: var(--quickvint-treadmill-height);
        align-items: center;
        transform: rotate(-90deg);
        transform-origin: center bottom;
        animation: quickvintTreadmillMove 1.25s linear infinite;
      }

      #${BATCH_MODAL_ID} .quickvint-treadmill-cube::after {
        width: var(--quickvint-treadmill-cube);
        height: var(--quickvint-treadmill-cube);
        border-radius: 25%;
        background: currentColor;
        content: "";
        transform-origin: center left;
        animation: quickvintTreadmillMorph 1.25s linear infinite;
      }

      @keyframes quickvintTreadmillMove {
        0%, 100% { transform: rotate(-90deg); }
        50% { transform: rotate(90deg); }
        50.001% { transform: translateX(var(--quickvint-treadmill-height)) rotate(-90deg); }
      }

      @keyframes quickvintTreadmillMorph {
        15% { transform: scaleX(1.2) scaleY(.8); }
        30%, 50% { transform: scaleX(1); }
        55% { transform: scaleX(.8) scaleY(1.2); }
        65%, 80% { transform: scaleX(1); }
        90%, 95% { transform: scaleX(.65) scaleY(1.3); }
      }

      #${BATCH_MODAL_ID} .batch-phone-receiving.is-stale .quickvint-treadmill-cube,
      #${BATCH_MODAL_ID} .batch-phone-receiving.is-stale .quickvint-treadmill-cube::after {
        animation-play-state: paused;
      }

      @media (prefers-reduced-motion: reduce) {
        #${BATCH_MODAL_ID} .quickvint-treadmill-cube,
        #${BATCH_MODAL_ID} .quickvint-treadmill-cube::after {
          animation-play-state: paused;
        }
      }

      #${BATCH_MODAL_ID} .batch-source-panel {
        min-width: 0;
        min-height: 278px;
        padding: 16px;
        border: 1px solid var(--autolister-arch-line, #e2e8f0);
        border-radius: 14px;
        background: #ffffff;
        box-shadow: 0 7px 20px rgba(var(--autolister-arch-ink-rgb, 15, 23, 42), 0.045);
      }

      #${BATCH_MODAL_ID} .batch-source-kicker {
        margin-bottom: 13px;
        color: var(--autolister-arch-muted, #64748b);
        font-size: 11px;
        font-weight: 850;
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }

      #${BATCH_MODAL_ID} .batch-source-phone-content {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
      }

      #${BATCH_MODAL_ID} .batch-source-phone.batch-wait-panel {
        display: block;
        min-height: 278px;
        padding: 16px;
      }

      #${BATCH_MODAL_ID} .batch-source-phone .batch-qr {
        display: flex;
        justify-content: center;
        padding: 0;
        border: 0;
        background: transparent;
      }

      #${BATCH_MODAL_ID} .batch-source-phone .batch-qr img,
      #${BATCH_MODAL_ID} .batch-source-phone .batch-qr-placeholder {
        width: 138px;
        height: 138px;
      }

      #${BATCH_MODAL_ID} .batch-source-phone .batch-wait-title {
        margin-top: 11px;
        min-height: 0;
        font-size: 15px;
      }

      #${BATCH_MODAL_ID} .batch-source-phone .batch-wait-copy {
        min-height: 0;
        margin-top: 4px;
        font-size: 11.5px;
      }

      #${BATCH_MODAL_ID} .batch-source-phone.is-computer-locked .batch-qr {
        opacity: 0.22;
        filter: grayscale(1);
      }

      #${BATCH_MODAL_ID} .batch-computer-dropzone {
        display: flex;
        min-height: 168px;
        padding: 18px 14px;
        border: 1.5px dashed var(--autolister-arch-line, #cbd5e1);
        border-radius: 12px;
        background: var(--autolister-arch-canvas, #f8fafc);
        color: var(--autolister-arch-muted, #64748b);
        cursor: pointer;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        transition: border-color 150ms ease, background 150ms ease, box-shadow 150ms ease;
      }

      #${BATCH_MODAL_ID} .batch-computer-dropzone:hover,
      #${BATCH_MODAL_ID} .batch-computer-dropzone:focus-within,
      #${BATCH_MODAL_ID} .batch-computer-dropzone.is-dragging {
        border-color: var(--autolister-arch-focus, #818cf8);
        background: var(--autolister-arch-canvas, #f5f7ff);
        box-shadow: 0 0 0 3px rgba(var(--autolister-arch-action-rgb, 99, 102, 241), 0.1);
      }

      #${BATCH_MODAL_ID} .batch-computer-files-input {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        padding: 0;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
        border: 0;
      }

      #${BATCH_MODAL_ID} .batch-computer-icon {
        display: inline-flex;
        width: 40px;
        height: 40px;
        margin-bottom: 10px;
        border-radius: 12px;
        background: ${PRIMARY_BUTTON_BACKGROUND};
        align-items: center;
        justify-content: center;
        box-shadow: 0 8px 18px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.2);
      }

      #${BATCH_MODAL_ID} .batch-computer-icon svg {
        width: 21px;
        height: 21px;
      }

      #${BATCH_MODAL_ID} .batch-computer-dropzone strong {
        color: var(--autolister-arch-ink, #0f172a);
        font-size: 14px;
        font-weight: 850;
      }

      #${BATCH_MODAL_ID} .batch-computer-actions {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        gap: 8px;
        margin-top: 10px;
      }

      #${BATCH_MODAL_ID} .batch-computer-actions button {
        min-height: 44px;
        padding: 0 13px;
        border: 1px solid var(--autolister-arch-line, #d7dce5);
        border-radius: 9px;
        background: #ffffff;
        color: var(--autolister-arch-ink, #334155);
        cursor: pointer;
        font: inherit;
        font-size: 12px;
        font-weight: 800;
      }

      #${BATCH_MODAL_ID} .batch-computer-actions .primary {
        border-color: var(--autolister-arch-action, #4f46e5);
        background: ${PRIMARY_BUTTON_BACKGROUND};
        color: #ffffff;
        box-shadow: 0 7px 16px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.18);
      }

      #${BATCH_MODAL_ID} .batch-computer-actions button:hover {
        border-color: var(--autolister-arch-focus, #818cf8);
      }

      #${BATCH_MODAL_ID} .batch-computer-actions button:disabled {
        border-color: var(--autolister-arch-line, #e2e8f0);
        background: var(--autolister-arch-stone, #f1f5f9);
        color: var(--autolister-arch-action, #94a3b8);
        box-shadow: none;
        cursor: not-allowed;
      }

      #${BATCH_MODAL_ID} .batch-computer-actions button:focus-visible,
      #${BATCH_MODAL_ID} .batch-close:focus-visible,
      #${BATCH_MODAL_ID} .batch-actions button:focus-visible {
        outline: 3px solid rgba(var(--autolister-arch-action-rgb, 99, 102, 241), 0.26);
        outline-offset: 2px;
      }

      #${BATCH_MODAL_ID} .batch-source-computer.is-uploading .batch-computer-dropzone,
      #${BATCH_MODAL_ID} .batch-source-computer.is-uploading .batch-computer-actions {
        display: none;
      }

      #${BATCH_MODAL_ID} .batch-computer-progress {
        display: flex;
        min-height: 216px;
        padding: 20px;
        border: 1px solid var(--autolister-arch-tint, #e0e7ff);
        border-radius: 12px;
        background: linear-gradient(145deg, var(--autolister-arch-canvas, #fafaff) 0%, var(--autolister-arch-canvas, #f3f4ff) 100%);
        color: var(--autolister-arch-muted, #64748b);
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        font-size: 11.5px;
      }

      #${BATCH_MODAL_ID} .batch-computer-progress-icon {
        display: inline-flex;
        width: 42px;
        height: 42px;
        margin-bottom: 11px;
        border-radius: 13px;
        background: ${PRIMARY_BUTTON_BACKGROUND};
        align-items: center;
        justify-content: center;
        box-shadow: 0 9px 20px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), 0.22);
      }

      #${BATCH_MODAL_ID} .batch-computer-progress-icon svg {
        width: 22px;
        height: 22px;
      }

      #${BATCH_MODAL_ID} .batch-computer-progress strong {
        margin-bottom: 3px;
        color: var(--autolister-arch-ink, #0f172a);
        font-size: 14px;
        font-weight: 850;
      }

      #${BATCH_MODAL_ID} .batch-computer-progress-track {
        display: block;
        width: min(180px, 100%);
        height: 6px;
        margin-top: 14px;
        border-radius: 999px;
        background: var(--autolister-arch-line, #dfe3f6);
        overflow: hidden;
      }

      #${BATCH_MODAL_ID} .batch-computer-progress-track > span {
        display: block;
        height: 100%;
        border-radius: inherit;
        background: ${PRIMARY_BUTTON_BACKGROUND};
        transition: width 180ms ease;
      }

      #${BATCH_MODAL_ID} .batch-computer-error {
        margin: 0 0 10px;
        padding: 9px 10px;
        border: 1px solid #fecaca;
        border-radius: 9px;
        background: #fef2f2;
        color: #b91c1c;
        font-size: 11.5px;
        font-weight: 750;
        line-height: 1.35;
        text-align: center;
      }

      #${BATCH_MODAL_ID} .batch-computer-error + .batch-source-kicker {
        margin-top: 2px;
      }

      @media (min-width: 681px) {
        #${BATCH_MODAL_ID} .batch-content,
        #${BATCH_MODAL_ID}.organizing .batch-content,
        #${BATCH_MODAL_ID}.generating .batch-content {
          width: min(620px, calc(100vw - 32px));
          height: min(780px, calc(100dvh - 32px));
          min-height: min(680px, calc(100dvh - 32px));
          max-height: min(780px, calc(100dvh - 32px));
        }

        #${BATCH_MODAL_ID}.generating .batch-progress-stage:has(.batch-progress-list:last-child) {
          display: flex;
          flex-direction: column;
        }
        #${BATCH_MODAL_ID}.generating .batch-progress-list:last-child {
          min-height: 0;
          max-height: none;
        }

        #${BATCH_MODAL_ID}.generating.batch-summary .batch-content {
          height: auto;
          min-height: 0;
        }

        #${BATCH_MODAL_ID} .batch-body,
        #${BATCH_MODAL_ID}.organizing .batch-body {
          flex: 1 1 auto;
        }

        #${BATCH_MODAL_ID}.organizing.batch-preview:has(.is-all-grouped) .batch-content {
          height:auto; min-height:0; width:min(520px,calc(100vw - 32px));
        }
        #${BATCH_MODAL_ID}.organizing.batch-preview:has(.is-all-grouped) .organize-status-row {display:none}
        #${BATCH_MODAL_ID}.organizing.batch-preview .is-all-grouped .batch-groups-section {
          margin-top:0; padding-top:0; border-top:0;
        }
        #${BATCH_MODAL_ID}.organizing.batch-preview .batch-review.is-all-grouped {
          min-height:0; height:auto; padding-right:0; scrollbar-gutter:auto;
        }
        #${BATCH_MODAL_ID}.organizing .batch-review {
          flex: 1 1 auto;
          max-height: none;
        }

        #${BATCH_MODAL_ID} .batch-source-grid {
          flex: 1 1 auto;
          min-height: 0;
          align-content: safe center;
          align-items: stretch;
          overflow-y: auto;
          scrollbar-gutter: stable;
        }

        #${BATCH_MODAL_ID} .batch-source-panel {
          height: 370px;
          min-height: 370px;
          max-height: 370px;
        }

        #${BATCH_MODAL_ID} .batch-source-phone.batch-wait-panel,
        #${BATCH_MODAL_ID} .batch-source-computer {
          display: flex;
          flex-direction: column;
        }

        #${BATCH_MODAL_ID} .batch-source-phone-content,
        #${BATCH_MODAL_ID} .batch-computer-dropzone,
        #${BATCH_MODAL_ID} .batch-computer-progress {
          flex: 1 1 auto;
          min-height: 0;
        }

        #${BATCH_MODAL_ID} .batch-source-phone-content {
          justify-content: center;
        }
      }

      @media (max-width: 680px) {
        .quickvint-tools {
          width: 100%;
          align-items: stretch;
        }

        .quickvint-primary-tools {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr)) 44px 40px;
          width: 100%;
          gap: 6px;
        }

        #${BTN_ID} {
          grid-column: 1 / -1;
        }

        #${PHONE_BTN_ID} { grid-column: 1; }
        #${BATCH_BTN_ID} { grid-column: 2; }
        #${REPORT_BTN_ID} { grid-column: 3; }
        .quickvint-tools-collapse { grid-column: 4; }

        #${BTN_ID}, #${PHONE_BTN_ID}, #${BATCH_BTN_ID} {
          width: 100%;
          min-width: 0;
          min-height: 44px;
          padding: 10px 6px;
        }

        #${REPORT_BTN_ID} {
          width: 44px;
          height: 44px;
          min-width: 44px;
        }

        .quickvint-tool-options {
          justify-content: flex-start;
          gap: 10px;
        }
        .quickvint-preference-row { gap: 6px; }
        .quickvint-preference-row > * { box-sizing: border-box; }

        #${DESCRIPTION_LENGTH_TOGGLE_ID},
        #${OUTPUT_SHAPE_TOGGLE_ID} {
          height: 46px;
          min-height: 46px;
          padding: 1px;
        }

        #${DESCRIPTION_LENGTH_TOGGLE_ID} .quickvint-length-option,
        #${OUTPUT_SHAPE_TOGGLE_ID} .quickvint-format-option {
          height: 42px;
        }

        .quickvint-binary-toggle {
          height: 44px;
          min-height: 44px;
        }

        .quickvint-note-control {
          height: 46px;
          min-height: 46px;
        }

        .quickvint-note-control .quickvint-binary-toggle,
        .quickvint-note-edit {
          height: 44px;
          min-height: 44px;
        }

        .quickvint-lang-trigger,
        .quickvint-lang-option {
          min-height: 44px;
        }

        .quickvint-lang-trigger {
          min-width: 44px;
          justify-content: center;
        }

        .quickvint-lang-menu {
          max-width: calc(100vw - 16px);
          max-height: min(240px, calc(100dvh - 16px));
        }

        #${REPORT_MODAL_ID},
        #${DESCRIPTION_FOOTER_MODAL_ID},
        #${MODAL_ID},
        #${BATCH_MODAL_ID} {
          box-sizing: border-box;
          top: max(12px, env(safe-area-inset-top));
          bottom: 0;
          height: auto;
          align-items: flex-end;
          padding: 0;
        }

        #${REPORT_MODAL_ID} .quickvint-report-card,
        #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-card,
        #${MODAL_ID} .modal-content,
        #${BATCH_MODAL_ID} .batch-content {
          box-sizing: border-box;
          width: 100%;
          max-width: none;
          max-height: 100%;
          margin: 0;
          border-radius: 18px 18px 0 0;
        }

        #${REPORT_MODAL_ID} .quickvint-report-card,
        #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-card,
        #${MODAL_ID} .modal-content {
          overflow-y: auto;
          padding: 20px 18px max(18px, env(safe-area-inset-bottom));
        }

        #${REPORT_MODAL_ID} .quickvint-report-close,
        #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-close,
        #${MODAL_ID} .close-x,
        #${BATCH_MODAL_ID} .batch-close {
          width: 44px;
          height: 44px;
          min-width: 44px;
        }

        #${REPORT_MODAL_ID} .quickvint-report-select {
          height: 44px;
        }

        #${REPORT_MODAL_ID} .quickvint-report-secondary,
        #${REPORT_MODAL_ID} .quickvint-report-submit,
        #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-secondary,
        #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-clear,
        #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-save,
        #${MODAL_ID} .close-btn,
        #${MODAL_ID} .generate-btn,
        #${BATCH_MODAL_ID} .batch-actions button,
        #${BATCH_MODAL_ID} .batch-inline-actions button {
          min-height: 44px;
          height: auto;
        }

        #${REPORT_MODAL_ID} .quickvint-report-actions,
        #${DESCRIPTION_FOOTER_MODAL_ID} .quickvint-footer-actions,
        #${MODAL_ID} .modal-buttons {
          position: sticky;
          bottom: 0;
          z-index: 2;
          padding-top: 12px;
          background: #ffffff;
        }

        #${MODAL_ID} .modal-content {
          text-align: center;
        }

        #${MODAL_ID} .subtitle {
          margin-bottom: 20px;
        }

        #${MODAL_ID} .qr-container {
          margin-bottom: 16px;
        }

        #${MODAL_ID} #qr-code {
          width: min(180px, 48vw);
          height: min(180px, 48vw);
        }

        #${MODAL_ID} .modal-buttons {
          margin-top: 20px;
        }

        #${BATCH_MODAL_ID} .batch-content {
          height: 100%;
          min-height: 100%;
          border-radius: 18px 18px 0 0;
        }

        #${BATCH_MODAL_ID}.organizing .batch-content,
        #${BATCH_MODAL_ID}.generating .batch-content {
          height: 100%;
          min-height: 100%;
          max-height: 100%;
        }

        #${BATCH_MODAL_ID} .batch-body,
        #${BATCH_MODAL_ID}.organizing .batch-body {
          flex: 1 1 auto;
        }

        #${BATCH_MODAL_ID}.organizing .batch-review {
          flex: 1 1 auto;
          max-height: none;
        }

        #${BATCH_MODAL_ID}.organizing .organize-status-row {
          gap: 6px;
        }

        #${BATCH_MODAL_ID}.organizing .organize-jump-to-photos,
        #${BATCH_MODAL_ID}.organizing .organize-jump-to-groups {
          min-height: 44px;
        }

        #${BATCH_MODAL_ID} .batch-actions {
          margin-right: -14px;
          margin-left: -14px;
          padding-bottom: max(12px, env(safe-area-inset-bottom));
        }

        #${BATCH_MODAL_ID}.organizing .batch-actions {
          padding-bottom: max(18px, env(safe-area-inset-bottom));
        }

        #${BATCH_MODAL_ID}.generating .batch-actions {
          padding-bottom: max(20px, env(safe-area-inset-bottom));
        }

        #${BATCH_MODAL_ID} .batch-source-grid {
          flex: 1 1 auto;
          min-height: 0;
          grid-template-columns: 1fr;
          gap: 9px;
          align-content: start;
          overflow-y: auto;
        }

        #${BATCH_MODAL_ID} .batch-source-panel,
        #${BATCH_MODAL_ID} .batch-source-phone.batch-wait-panel {
          min-height: 0;
          padding: 12px;
        }

        #${BATCH_MODAL_ID} .batch-source-kicker {
          margin-bottom: 9px;
        }

        #${BATCH_MODAL_ID} .batch-source-phone-content {
          flex-direction: row;
          gap: 14px;
          text-align: left;
        }

        #${BATCH_MODAL_ID} .batch-source-phone .batch-qr img,
        #${BATCH_MODAL_ID} .batch-source-phone .batch-qr-placeholder {
          width: 104px;
          height: 104px;
        }

        #${BATCH_MODAL_ID} .batch-source-phone .batch-wait-title {
          margin-top: 0;
        }

        #${BATCH_MODAL_ID} .batch-computer-dropzone {
          min-height: 116px;
          padding: 12px;
        }

        #${BATCH_MODAL_ID} .batch-computer-icon {
          width: 34px;
          height: 34px;
          margin-bottom: 7px;
          border-radius: 10px;
        }

        #${BATCH_MODAL_ID} .batch-computer-actions button {
          min-height: 44px;
        }

        #${BATCH_MODAL_ID} .batch-computer-progress {
          min-height: 184px;
        }
      }

      @media (max-width: 520px) {
        #quickvint-toast {
          top: max(16px, env(safe-area-inset-top));
          right: 12px;
          left: 12px;
          min-width: 0;
          max-width: none;
        }

        #quickvint-toast.paywall {
          min-width: 0;
          max-width: none;
        }

      }

      .quickvint-wardrobe-rewrite-host,
      .quickvint-wardrobe-rewrite-host * {
        box-sizing: border-box;
      }

      .quickvint-wardrobe-rewrite-shell {
        position: relative;
        min-width: 0;
        padding-top: 13px;
      }

      .quickvint-wardrobe-rewrite-capacity {
        position: absolute;
        top: 0;
        left: 50%;
        z-index: 4;
        display: inline-flex;
        min-height: 26px;
        align-items: center;
        justify-content: center;
        margin: 0;
        padding: 4px 11px;
        transform: translateX(-50%);
        border: 1px solid var(--autolister-arch-tint, #dfe1ff);
        border-radius: 999px;
        background: #fff;
        box-shadow: 0 5px 14px rgba(var(--autolister-arch-hover-rgb, 55, 48, 163), .12);
        color: #4b4a68;
        font-size: 12px;
        font-weight: 700;
        line-height: 1.3;
        text-align: center;
        white-space: nowrap;
      }

      .quickvint-wardrobe-rewrite-capacity[hidden] {
        display: none;
      }

      .quickvint-wardrobe-rewrite-capacity-retry {
        margin-left: 8px;
        border: 0;
        background: transparent;
        color: var(--autolister-arch-hover, #4338ca);
        cursor: pointer;
        font-size: inherit;
        font-weight: 800;
        text-decoration: underline;
      }

      .quickvint-wardrobe-selection-controller {
        position: sticky;
        top: 8px;
        z-index: 10;
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 10px;
        margin: 0 0 12px;
        padding: 10px 12px;
        border: 1px solid var(--autolister-arch-tint, #dfe1ff);
        border-radius: 14px;
        background:
          radial-gradient(circle at 94% 10%, rgba(45, 212, 191, .16), transparent 27%),
          radial-gradient(circle at 83% 130%, rgba(var(--autolister-arch-action-rgb, 79, 70, 229), .09), transparent 32%),
          linear-gradient(135deg, rgba(255, 255, 255, .98) 30%, rgba(var(--autolister-arch-canvas-rgb, 244, 243, 255), .98) 100%);
        box-shadow: 0 8px 20px rgba(var(--autolister-arch-hover-rgb, 55, 48, 163), .12);
        color: var(--autolister-arch-action, #19164d);
        font: 600 13px/1.3 var(--autolister-font-ui, system-ui, sans-serif);
      }

      .quickvint-wardrobe-selection-main {
        display: flex;
        min-width: 0;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px 18px;
      }

      .quickvint-wardrobe-selection-controller.quickvint-wardrobe-selection-pending {
        opacity: 0;
      }

      .quickvint-wardrobe-selection-count {
        padding: 6px 18px 6px 2px;
        border-right: 1px solid var(--autolister-arch-tint, #e7e7f5);
        font-weight: 800;
        white-space: nowrap;
      }

      .quickvint-wardrobe-selection-languages,
      .quickvint-wardrobe-selection-language,
      .quickvint-wardrobe-selection-actions {
        display: flex;
        align-items: center;
      }

      .quickvint-wardrobe-selection-languages {
        gap: 14px;
      }

      .quickvint-wardrobe-selection-language {
        gap: 7px;
      }

      .quickvint-wardrobe-selection-language > span {
        color: #555272;
        font-size: 12px;
        font-weight: 700;
      }

      .quickvint-wardrobe-selection-controller .quickvint-lang-field {
        display: inline-flex;
      }

      .quickvint-wardrobe-selection-controller .quickvint-lang-trigger {
        justify-content: center;
        width: 48px;
        height: 40px;
        padding: 0 8px;
        border-color: var(--autolister-arch-line, #d7d5ff);
        background: var(--autolister-arch-canvas, #fafaff);
      }

      .quickvint-wardrobe-selection-controller .quickvint-lang-trigger span {
        display: none;
      }

      .quickvint-wardrobe-selection-controller .quickvint-lang-trigger::before {
        display: none;
      }

      .quickvint-wardrobe-selection-controller .quickvint-lang-trigger img {
        width: 20px;
        height: 14px;
      }

      .quickvint-wardrobe-selection-controller .quickvint-lang-trigger:hover,
      .quickvint-wardrobe-selection-controller .quickvint-lang-trigger:focus-visible {
        border-color: var(--autolister-arch-focus, #8b83ff);
        background: var(--autolister-arch-canvas, #f5f3ff);
      }

      .quickvint-wardrobe-selection-actions {
        gap: 8px;
        margin-left: auto;
      }

      .quickvint-wardrobe-selection-preferences {
        display: flex;
        min-width: 0;
        align-items: center;
        gap: 10px;
        padding-top: 10px;
        border-top: 1px solid rgba(var(--autolister-arch-line-rgb, 215, 213, 255), .72);
      }

      .quickvint-wardrobe-selection-preferences-label {
        flex: 0 0 auto;
        color: #555272;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: .04em;
        text-transform: uppercase;
      }

      .quickvint-wardrobe-selection-preferences-controls {
        display: flex;
        min-width: 0;
        flex: 1 1 auto;
        flex-wrap: wrap;
        align-items: center;
        gap: 7px;
      }

      .quickvint-wardrobe-selection-controller #${DESCRIPTION_LENGTH_TOGGLE_ID},
      .quickvint-wardrobe-selection-controller #${OUTPUT_SHAPE_TOGGLE_ID},
      .quickvint-wardrobe-selection-controller .quickvint-binary-toggle,
      .quickvint-wardrobe-selection-controller .quickvint-note-control {
        box-shadow: none;
      }

      .quickvint-wardrobe-selection-controller #${DESCRIPTION_LENGTH_TOGGLE_ID}:hover,
      .quickvint-wardrobe-selection-controller #${OUTPUT_SHAPE_TOGGLE_ID}:hover,
      .quickvint-wardrobe-selection-controller .quickvint-binary-toggle:hover,
      .quickvint-wardrobe-selection-controller .quickvint-note-control:hover {
        box-shadow: 0 4px 10px rgba(var(--autolister-arch-hover-rgb, 55, 48, 163), .09);
        transform: none;
      }

      .quickvint-wardrobe-selection-actions button {
        min-height: 40px;
        padding: 0 15px;
        border: 1px solid var(--autolister-arch-line, #d7d5ff);
        border-radius: 9px;
        background: #ffffff;
        color: var(--autolister-arch-hover, #3730a3);
        font: inherit;
        cursor: pointer;
        transition: background-color 150ms ease, border-color 150ms ease, box-shadow 150ms ease, transform 150ms ease;
      }

      .quickvint-wardrobe-selection-start:not(:disabled) {
        border-color: var(--autolister-arch-action, #4f46e5);
        background: var(--autolister-arch-action, #4f46e5);
        color: #ffffff;
        box-shadow: 0 5px 12px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), .2);
      }

      .quickvint-wardrobe-selection-start:not(:disabled):hover {
        border-color: var(--autolister-arch-hover, #4338ca);
        background: var(--autolister-arch-hover, #4338ca);
        box-shadow: 0 8px 17px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), .26);
        transform: translateY(-1px);
      }

      .quickvint-wardrobe-selection-cancel:not(:disabled):hover {
        border-color: var(--autolister-arch-focus, #8b83ff);
        background: var(--autolister-arch-canvas, #f5f3ff);
      }

      .quickvint-wardrobe-selection-actions button:not(:disabled):active {
        box-shadow: none;
        transform: translateY(0);
      }

      .quickvint-wardrobe-selection-controller button:disabled {
        cursor: default;
        opacity: .55;
      }

      .quickvint-wardrobe-selection-feedback {
        position: relative;
        display: flex;
        width: 100%;
        min-height: 38px;
        align-items: center;
        gap: 9px;
        margin: 0;
        padding: 8px 11px;
        border: 1px solid var(--autolister-arch-tint, #dfe1ff);
        border-radius: 9px;
        background:
          radial-gradient(circle at 94% 10%, rgba(45, 212, 191, .12), transparent 32%),
          linear-gradient(135deg, rgba(255, 255, 255, .92), rgba(var(--autolister-arch-canvas-rgb, 244, 243, 255), .92));
        color: var(--autolister-arch-hover, #3730a3);
      }

      .quickvint-wardrobe-selection-feedback:empty {
        display: none;
      }

      .quickvint-wardrobe-selection-feedback::before {
        display: grid;
        box-sizing: border-box;
        flex: 0 0 18px;
        width: 18px;
        height: 18px;
        place-items: center;
        border-radius: 50%;
        font-size: 12px;
        font-weight: 900;
      }

      .quickvint-wardrobe-selection-feedback[data-state="loading"]::before {
        border: 2px solid rgba(var(--autolister-arch-action-rgb, 79, 70, 229), .2);
        border-top-color: var(--autolister-arch-action, #4f46e5);
        content: "";
        animation: quickvintSpin 760ms linear infinite;
      }

      .quickvint-wardrobe-selection-feedback[data-state="success"]::before {
        background: var(--autolister-arch-positive, #16a34a);
        color: #ffffff;
        content: "✓";
      }

      .quickvint-wardrobe-selection-feedback[data-state="error"] {
        border-color: #fecaca;
        color: #991b1b;
      }

      .quickvint-wardrobe-selection-feedback[data-state="error"]::before {
        background: #dc2626;
        color: #ffffff;
        content: "!";
      }

      @media (prefers-reduced-motion: reduce) {
        .quickvint-wardrobe-selection-feedback[data-state="loading"]::before {
          animation: none;
        }
      }

      @media (max-width: 760px) {
        .quickvint-wardrobe-selection-main {
          gap: 10px 12px;
        }

        .quickvint-wardrobe-selection-count {
          flex: 1 1 auto;
        }

        .quickvint-wardrobe-selection-actions {
          flex-basis: 100%;
          justify-content: flex-end;
        }
      }

      @media (max-width: 520px) {
        .quickvint-wardrobe-selection-preferences {
          align-items: flex-start;
          flex-direction: column;
          gap: 7px;
        }

        .quickvint-wardrobe-selection-preferences-label,
        .quickvint-wardrobe-selection-preferences-controls {
          width: 100%;
        }

        .quickvint-wardrobe-selection-preferences-controls {
          gap: 6px;
        }

        .quickvint-wardrobe-selection-controller #${DESCRIPTION_LENGTH_TOGGLE_ID},
        .quickvint-wardrobe-selection-controller #${OUTPUT_SHAPE_TOGGLE_ID},
        .quickvint-wardrobe-selection-controller .quickvint-binary-toggle,
        .quickvint-wardrobe-selection-controller .quickvint-note-control {
          height: 40px;
          min-height: 40px;
        }

        .quickvint-wardrobe-selection-controller .quickvint-note-control .quickvint-binary-toggle,
        .quickvint-wardrobe-selection-controller .quickvint-note-edit {
          height: 38px;
          min-height: 38px;
        }
      }

      .quickvint-wardrobe-selection-item {
        position: relative;
        border-radius: 8px;
      }

      .quickvint-wardrobe-select-item {
        position: absolute;
        inset: 0;
        z-index: 2;
        display: flex;
        align-items: flex-start;
        justify-content: flex-end;
        padding: 9px;
        border: 0;
        border-radius: inherit;
        background: transparent;
        box-shadow: inset 0 0 0 2px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), .72);
        cursor: pointer;
        transition: background-color 160ms ease, box-shadow 160ms ease;
      }

      .quickvint-wardrobe-select-item:hover {
        background: rgba(var(--autolister-arch-action-rgb, 79, 70, 229), .06);
        box-shadow: inset 0 0 0 2px var(--autolister-arch-action, #5b4ff5);
      }

      .quickvint-wardrobe-item-selected .quickvint-wardrobe-select-item {
        background: rgba(var(--autolister-arch-action-rgb, 79, 70, 229), .09);
        box-shadow: inset 0 0 0 3px var(--autolister-arch-action, #5b4ff5);
      }

      .quickvint-wardrobe-select-check {
        display: grid;
        width: 28px;
        height: 28px;
        place-items: center;
        border: 2px solid var(--autolister-arch-action, #5b4ff5);
        border-radius: 50%;
        background: rgba(255, 255, 255, .96);
        box-shadow: 0 2px 8px rgba(var(--autolister-arch-ink-rgb, 17, 24, 39), .16);
        color: transparent;
        font-size: 16px;
        font-weight: 900;
        line-height: 1;
        transition: border-color 160ms ease, background-color 160ms ease, transform 160ms ease;
      }

      .quickvint-wardrobe-selection-item.quickvint-wardrobe-item-selected .quickvint-wardrobe-select-check {
        border-color: var(--autolister-arch-action, #5b4ff5);
        background: var(--autolister-arch-action, #4f46e5);
        color: #fff;
        transform: scale(1.04);
      }

      #${WARDROBE_REWRITE_WIDGET_ID} {
        position: relative;
        width: 100%;
        height: 176px;
        overflow: hidden;
        border: 1px solid var(--autolister-arch-tint, #dfe1ff);
        border-radius: 16px;
        background:
          radial-gradient(circle at 94% 16%, rgba(45, 212, 191, .19), transparent 34%),
          linear-gradient(135deg, #fff 30%, var(--autolister-arch-canvas, #f4f3ff) 100%);
        box-shadow: 0 14px 34px rgba(var(--autolister-arch-hover-rgb, 55, 48, 163), .10);
        color: var(--autolister-arch-action, #19164d);
        isolation: isolate;
      }

      #${WARDROBE_REWRITE_WIDGET_ID}.is-animating {
        pointer-events: none;
      }

      #${WARDROBE_REWRITE_WIDGET_ID}.quickvint-wardrobe-rewrite-pending {
        visibility: hidden;
      }

      #${WARDROBE_REWRITE_WIDGET_ID}::before {
        position: absolute;
        right: -32px;
        bottom: -54px;
        z-index: -1;
        width: 190px;
        height: 190px;
        border-radius: 50%;
        background: rgba(var(--autolister-arch-action-rgb, 79, 70, 229), .08);
        content: "";
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-expanded {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        padding: 10px 166px 18px 21px;
        opacity: 1;
        visibility: visible;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-brand {
        margin: 0;
        color: var(--autolister-arch-action, #4f46e5);
        font-size: 10px;
        font-weight: 850;
        letter-spacing: .09em;
        line-height: 1.2;
        text-transform: uppercase;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} h2 {
        max-width: 280px;
        margin: 4px 0 5px;
        color: var(--autolister-arch-action, #19164d);
        font-size: 21px;
        font-weight: 700;
        line-height: 1.08;
        letter-spacing: -.025em;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-copy {
        max-width: 245px;
        margin: 0 0 10px;
        color: #686783;
        font-size: 12px;
        line-height: 1.35;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-intro {
        display: flex;
        height: 100%;
        flex-direction: column;
        align-items: flex-start;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-preference,
      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-instruction {
        height: 100%;
        padding: 18px 54px 16px 22px;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-preference {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-instruction {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-preference fieldset {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        column-gap: 9px;
        row-gap: 14px;
        min-width: 0;
        margin: 0;
        padding: 0;
        border: 0;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-preference legend {
        grid-column: 1 / -1;
        margin-bottom: 0;
        color: var(--autolister-arch-action, #19164d);
        font-size: 17px;
        font-weight: 700;
        line-height: 1.15;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-preference label {
        display: inline-flex;
        width: auto;
        height: 44px;
        align-items: center;
        margin: 0;
        padding: 0 12px;
        border: 1px solid var(--autolister-arch-line, #d8d7f5);
        border-radius: 10px;
        background: rgba(255, 255, 255, .82);
        color: #4b4a68;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-preference label:has(input:checked) {
        border-color: var(--autolister-arch-action, #6d63ee);
        background: var(--autolister-arch-tint, #eeecff);
        color: var(--autolister-arch-action, #312e81);
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-preference input {
        margin: 0 8px 0 0;
        accent-color: var(--autolister-arch-action, #4f46e5);
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-option-replace {
        border-color: #ead7b3;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-option-replace:has(input:checked) {
        border-color: #d97706;
        background: #fff7ed;
        color: #7c2d12;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-option-replace input {
        accent-color: #d97706;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-info {
        position: relative;
        display: grid;
        width: 20px;
        height: 20px;
        place-items: center;
        margin-left: auto;
        border: 0;
        border-radius: 50%;
        background: #fff7ed;
        box-shadow: inset 0 0 0 1px #f1b86b;
        color: #a94f08;
        cursor: help;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-info svg {
        width: 14px;
        height: 14px;
        fill: none;
        stroke: currentColor;
        stroke-linecap: round;
        stroke-linejoin: round;
        stroke-width: 2;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-info::after {
        position: absolute;
        top: calc(100% + 7px);
        right: -7px;
        z-index: 20;
        width: 205px;
        padding: 8px 10px;
        border-radius: 8px;
        background: var(--autolister-arch-action, #27234f);
        box-shadow: 0 8px 20px rgba(var(--autolister-arch-action-rgb, 25, 22, 77), .22);
        color: #ffffff;
        content: attr(data-tooltip);
        font-size: 11px;
        font-weight: 600;
        line-height: 1.35;
        opacity: 0;
        pointer-events: none;
        text-align: left;
        transform: translateY(-3px);
        transition: opacity 100ms ease, transform 100ms ease;
        white-space: normal;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-info:hover::after,
      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-info:focus-visible::after {
        opacity: 1;
        transform: translateY(0);
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-info:focus-visible {
        outline: 2px solid rgba(217, 119, 6, .35);
        outline-offset: 2px;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 0;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-preference button,
      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-instruction button {
        height: 40px;
        margin: 0;
        padding: 0 16px;
        border: 0;
        border-radius: 9px;
        background: var(--autolister-arch-action, #4f46e5);
        box-shadow: 0 6px 14px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), .18);
        color: #fff;
        cursor: pointer;
        font-family: var(--autolister-font-ui, system-ui, sans-serif);
        font-size: 13px;
        font-weight: 700;
        letter-spacing: .01em;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-back {
        min-width: 84px;
        border: 1px solid var(--autolister-arch-line, #d8d7f5) !important;
        background: #fff !important;
        box-shadow: none !important;
        color: var(--autolister-arch-hover, #4338ca) !important;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-continue {
        min-width: 112px;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-continue:disabled {
        cursor: default;
        opacity: .55;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-instruction h2 {
        max-width: none;
        margin: 0 0 7px;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-mode-copy {
        max-width: 330px;
        margin: 0;
        color: #686783;
        font-size: 12px;
        line-height: 1.35;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-exit {
        min-width: 112px;
        margin-top: auto !important;
        border: 1px solid var(--autolister-arch-line, #d8d7f5) !important;
        background: #ffffff !important;
        box-shadow: none !important;
        color: var(--autolister-arch-hover, #4338ca) !important;
      }

      #${WARDROBE_REWRITE_WIDGET_ID}.quickvint-wardrobe-rewrite-step-active .quickvint-wardrobe-rewrite-character {
        display: none;
      }

      #${WARDROBE_REWRITE_WIDGET_ID}.quickvint-wardrobe-rewrite-step-active .quickvint-wardrobe-rewrite-expanded {
        padding: 0;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} button {
        font: inherit;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} [hidden] {
        display: none !important;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-cta {
        min-width: 158px;
        height: 42px;
        margin-top: auto;
        padding: 0 16px;
        border: 0;
        border-radius: 9px;
        background: var(--autolister-arch-action, #4f46e5);
        box-shadow: 0 7px 16px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), .22);
        color: #fff;
        cursor: pointer;
        font-family: var(--autolister-font-ui, system-ui, sans-serif);
        font-size: 13px;
        font-weight: 700;
        letter-spacing: .012em;
        line-height: 1;
        transition: background-color 160ms ease, box-shadow 160ms ease, transform 160ms ease;
        white-space: nowrap;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-cta:not(:disabled):hover {
        background: var(--autolister-arch-hover, #4338ca);
        box-shadow: 0 10px 20px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), .28);
        transform: translateY(-1px);
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-cta:not(:disabled):active {
        box-shadow: 0 5px 12px rgba(var(--autolister-arch-action-rgb, 79, 70, 229), .2);
        transform: translateY(0);
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-cta:focus-visible,
      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-capacity-retry:focus-visible {
        outline: 3px solid rgba(var(--autolister-arch-action-rgb, 79, 70, 229), .3);
        outline-offset: 2px;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-character {
        position: absolute;
        right: -3px;
        bottom: -9px;
        width: 169px;
        height: auto;
        filter: drop-shadow(0 12px 12px rgba(var(--autolister-arch-action-rgb, 30, 41, 59), .15));
        pointer-events: none;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-minimize {
        position: absolute;
        top: 7px;
        right: 7px;
        z-index: 3;
        display: grid;
        width: 40px;
        height: 40px;
        padding: 0;
        place-items: center;
        border: 1px solid var(--autolister-arch-line, #c7c5ff);
        border-radius: 50%;
        background: #fff;
        color: var(--autolister-arch-hover, #3730a3);
        box-shadow: 0 5px 14px rgba(var(--autolister-arch-action-rgb, 49, 46, 129), .18);
        cursor: pointer;
        transition: background-color 160ms ease, box-shadow 160ms ease, transform 160ms ease;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-minimize svg {
        width: 19px;
        height: 19px;
        stroke: currentColor;
        stroke-width: 2.25;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-minimize:hover,
      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-minimize:focus-visible {
        background: var(--autolister-arch-canvas, #f5f3ff);
        box-shadow: 0 8px 18px rgba(var(--autolister-arch-action-rgb, 49, 46, 129), .22);
        color: var(--autolister-arch-action, #312e81);
        transform: translateY(-1px);
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-minimize:focus-visible,
      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-compact:focus-visible {
        outline: 3px solid rgba(var(--autolister-arch-action-rgb, 79, 70, 229), .3);
        outline-offset: 2px;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-compact {
        position: absolute;
        inset: 0;
        display: flex;
        width: 100%;
        height: 100%;
        align-items: center;
        gap: 10px;
        padding: 4px 13px 4px 6px;
        border: 0;
        background: transparent;
        color: var(--autolister-arch-action, #312e81);
        cursor: pointer;
        font-family: var(--autolister-font-ui, system-ui, sans-serif);
        font-size: 14px;
        font-weight: 700;
        letter-spacing: .01em;
        opacity: 0;
        visibility: hidden;
        white-space: nowrap;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-compact img {
        width: 42px;
        height: 42px;
        object-fit: contain;
      }

      #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-chevron {
        margin-left: auto;
        font-size: 17px;
        line-height: 1;
      }

      #${WARDROBE_REWRITE_WIDGET_ID}.is-collapsed {
        width: 220px;
        height: 52px;
        border-radius: 999px;
        box-shadow: 0 8px 22px rgba(var(--autolister-arch-hover-rgb, 55, 48, 163), .10);
      }

      #${WARDROBE_REWRITE_WIDGET_ID}.is-collapsed::before {
        display: none;
      }

      #${WARDROBE_REWRITE_WIDGET_ID}.is-collapsed .quickvint-wardrobe-rewrite-expanded {
        opacity: 0;
        visibility: hidden;
      }

      #${WARDROBE_REWRITE_WIDGET_ID}.is-collapsed .quickvint-wardrobe-rewrite-compact {
        opacity: 1;
        visibility: visible;
      }

      #${WARDROBE_REWRITE_WIDGET_ID}.is-animating .quickvint-wardrobe-rewrite-expanded,
      #${WARDROBE_REWRITE_WIDGET_ID}.is-animating .quickvint-wardrobe-rewrite-compact {
        visibility: visible;
      }

      @media (min-width: 1101px) {
        .quickvint-wardrobe-rewrite-host {
          display: grid !important;
          grid-template-columns: minmax(0, 1fr) minmax(360px, 440px);
          gap: 20px;
          align-items: start;
        }

        .quickvint-wardrobe-rewrite-host:has(#${WARDROBE_REWRITE_WIDGET_ID}.is-collapsed) {
          grid-template-columns: minmax(0, 1fr) auto;
        }

        .quickvint-wardrobe-rewrite-host:has(#${WARDROBE_REWRITE_WIDGET_ID}.is-collapsed) .quickvint-wardrobe-rewrite-shell {
          width: 220px;
        }

        .quickvint-wardrobe-rewrite-host > .web_ui__Cell__content {
          min-width: 0;
        }
      }

      @media (max-width: 1100px) {
        .quickvint-wardrobe-rewrite-host {
          display: block !important;
        }

        .quickvint-wardrobe-rewrite-shell {
          max-width: 520px;
          margin: 16px 0 0 auto;
        }

        #${WARDROBE_REWRITE_WIDGET_ID} {
          margin: 0;
        }
      }

      @media (max-width: 640px) {
        #${WARDROBE_REWRITE_WIDGET_ID}:not(.is-collapsed) {
          height: 148px;
          border-radius: 14px;
        }

        #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-expanded {
          padding: 17px 104px 15px 17px;
        }

        #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-preference,
        #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-instruction {
          padding: 14px 48px 12px 17px;
        }

        #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-preference legend {
          margin-bottom: 0;
          font-size: 14px;
        }

        #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-preference label {
          height: 40px;
          margin: 0;
          padding: 0 9px;
        }

        #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-preference button,
        #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-instruction button {
          height: 40px;
        }

        #${WARDROBE_REWRITE_WIDGET_ID} h2 {
          max-width: 230px;
          margin-top: 3px;
          font-size: 19px;
        }

        #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-copy {
          display: none;
        }

        #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-cta {
          min-width: 150px;
          height: 42px;
          padding: 0 14px;
          font-size: 12px;
        }

        #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-character {
          right: -10px;
          bottom: -5px;
          width: 118px;
        }

        #${WARDROBE_REWRITE_WIDGET_ID} .quickvint-wardrobe-rewrite-minimize {
          top: 4px;
          right: 4px;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        #${WARDROBE_REWRITE_WIDGET_ID},
        #${WARDROBE_REWRITE_WIDGET_ID} * {
          transition: none !important;
        }
      }

      #${RELEASE_UPDATE_WIDGET_ID} {
        position: fixed;
        right: 22px;
        bottom: 22px;
        z-index: 2147483000;
        width: min(310px, calc(100vw - 32px));
        color: var(--autolister-arch-action, #29265d);
        font-family: var(--autolister-font-ui, system-ui, sans-serif);
      }

      #${RELEASE_UPDATE_WIDGET_ID} button {
        font: inherit;
      }

      #${RELEASE_UPDATE_WIDGET_ID} .quickvint-update-trigger {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-left: auto;
        padding: 10px 13px 10px 17px;
        border: 1px solid rgba(var(--autolister-arch-action-rgb, 79, 70, 229), .2);
        border-radius: 999px;
        background: linear-gradient(120deg, var(--autolister-arch-tint, #efedff), #eefdfa);
        box-shadow: 0 12px 32px rgba(var(--autolister-arch-action-rgb, 65, 55, 166), .16);
        color: var(--autolister-arch-action, #29265d);
        cursor: pointer;
        text-align: left;
      }

      #${RELEASE_UPDATE_WIDGET_ID} .quickvint-update-trigger::before {
        width: 4px;
        height: 31px;
        border-radius: 4px;
        background: linear-gradient(var(--autolister-arch-action, #4f46e5), #2dd4bf);
        content: "";
      }

      #${RELEASE_UPDATE_WIDGET_ID} .quickvint-update-trigger-copy {
        display: flex;
        flex-direction: column;
        gap: 3px;
      }

      #${RELEASE_UPDATE_WIDGET_ID} .quickvint-update-trigger strong {
        font-size: 13px;
        line-height: 1.1;
      }

      #${RELEASE_UPDATE_WIDGET_ID} .quickvint-update-trigger small {
        color: var(--autolister-arch-action, #5149c9);
        font-size: 9px;
        font-weight: 750;
        letter-spacing: .02em;
      }

      #${RELEASE_UPDATE_WIDGET_ID} .quickvint-update-chevron {
        color: var(--autolister-arch-action, #5a55a2);
        font-size: 17px;
      }

      #${RELEASE_UPDATE_WIDGET_ID} .quickvint-update-panel {
        overflow: hidden;
        border: 1px solid rgba(var(--autolister-arch-action-rgb, 79, 70, 229), .15);
        border-radius: 18px;
        background: rgba(255, 255, 255, .98);
        box-shadow: 0 22px 55px rgba(var(--autolister-arch-action-rgb, 31, 28, 90), .18);
      }

      #${RELEASE_UPDATE_WIDGET_ID} .quickvint-update-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        padding: 17px 17px 13px;
        border-top: 3px solid var(--autolister-arch-action, #635bdf);
        background: linear-gradient(120deg, var(--autolister-arch-canvas, #f4f3ff), #effdfa);
      }

      #${RELEASE_UPDATE_WIDGET_ID} .quickvint-update-kicker,
      #${RELEASE_UPDATE_WIDGET_ID} .quickvint-update-date {
        color: var(--autolister-arch-action, #625db0);
        font-size: 10px;
        font-weight: 750;
      }

      #${RELEASE_UPDATE_WIDGET_ID} h2 {
        margin: 2px 0 1px;
        color: var(--autolister-arch-action, #29265d);
        font-size: 18px;
        line-height: 1.2;
      }

      #${RELEASE_UPDATE_WIDGET_ID} .quickvint-update-close {
        display: grid;
        width: 28px;
        height: 28px;
        place-items: center;
        border: 0;
        border-radius: 50%;
        background: rgba(255, 255, 255, .85);
        color: #625e87;
        cursor: pointer;
        font-size: 18px;
      }

      #${RELEASE_UPDATE_WIDGET_ID} .quickvint-update-notes {
        display: grid;
        gap: 14px;
        padding: 15px 17px 18px;
      }

      #${RELEASE_UPDATE_WIDGET_ID} .quickvint-update-note {
        position: relative;
        padding-left: 17px;
      }

      #${RELEASE_UPDATE_WIDGET_ID} .quickvint-update-note::before {
        position: absolute;
        top: 6px;
        left: 0;
        width: 5px;
        height: 5px;
        border-radius: 50%;
        background: var(--autolister-arch-action, #5b52df);
        content: "";
      }

      #${RELEASE_UPDATE_WIDGET_ID} h3 {
        margin: 0;
        color: var(--autolister-arch-action, #2b2859);
        font-size: 13px;
        line-height: 1.35;
      }

      #${RELEASE_UPDATE_WIDGET_ID} p {
        margin: 2px 0 0;
        color: #72708d;
        font-size: 12px;
        line-height: 1.4;
      }

      #${RELEASE_UPDATE_WIDGET_ID} button:focus-visible {
        outline: 3px solid rgba(var(--autolister-arch-action-rgb, 79, 70, 229), .3);
        outline-offset: 3px;
      }

      @media (max-width: 640px) {
        #${RELEASE_UPDATE_WIDGET_ID} {
          position: static;
          margin: 24px 16px;
        }
      }

      #${BATCH_RECOVERY_NUDGE_ID} {
        position: fixed;
        inset: 0;
        z-index: 2147483001;
        display: grid;
        place-items: center;
        box-sizing: border-box;
        padding: 24px;
        background: rgba(var(--autolister-arch-action-rgb, 35, 33, 63), .48);
        color: var(--autolister-arch-action, #29265d);
        font-family: var(--autolister-font-ui, system-ui, sans-serif);
      }

      #${BATCH_RECOVERY_NUDGE_ID}.batch-credit-return {
        inset: auto 16px 16px auto;
        padding: 0;
        background: none;
      }

      #${BATCH_RECOVERY_NUDGE_ID} .quickvint-batch-recovery-dialog {
        position: relative;
        width: min(430px, 100%);
        overflow: hidden;
        border: 1px solid rgba(var(--autolister-arch-action-rgb, 91, 82, 223), .18);
        border-radius: 18px;
        background: #fff;
        box-shadow: 0 26px 80px rgba(var(--autolister-arch-action-rgb, 24, 21, 67), .34);
      }

      #${BATCH_RECOVERY_NUDGE_ID} .quickvint-batch-recovery-accent {
        height: 5px;
        background: linear-gradient(90deg, var(--autolister-arch-action, #5b52df), var(--autolister-arch-action, #7168ed));
      }

      #${BATCH_RECOVERY_NUDGE_ID} .quickvint-batch-recovery-close {
        position: absolute;
        top: 17px;
        right: 16px;
        width: 32px;
        height: 32px;
        padding: 0;
        border: 0;
        border-radius: 9px;
        background: var(--autolister-arch-tint, #f5f4fa);
        color: #65627c;
        cursor: pointer;
        font: 400 20px/1 var(--autolister-font-ui, system-ui, sans-serif);
      }

      #${BATCH_RECOVERY_NUDGE_ID} .quickvint-batch-recovery-content {
        padding: 34px 30px 28px;
      }

      #${BATCH_RECOVERY_NUDGE_ID} .quickvint-batch-recovery-heading {
        display: flex;
        align-items: center;
        gap: 11px;
        margin-right: 20px;
      }

      #${BATCH_RECOVERY_NUDGE_ID} .quickvint-batch-recovery-heading > span {
        display: grid;
        flex: 0 0 28px;
        width: 28px;
        height: 28px;
        place-items: center;
        border-radius: 9px;
        background: var(--autolister-arch-tint, #eeecff);
        color: var(--autolister-arch-action, #5b52df);
        font-size: 17px;
        font-weight: 800;
      }

      #${BATCH_RECOVERY_NUDGE_ID} h2 {
        margin: 0;
        color: var(--autolister-arch-action, #29265d);
        font-size: 23px;
        line-height: 1.25;
      }

      #${BATCH_RECOVERY_NUDGE_ID} p {
        margin: 11px 0 0;
        color: #68667f;
        font-size: 15px;
        line-height: 1.55;
      }

      #${BATCH_RECOVERY_NUDGE_ID} .quickvint-batch-recovery-return {
        width: 100%;
        min-height: 46px;
        margin-top: 23px;
        padding: 0 18px;
        border: 0;
        border-radius: 11px;
        background: var(--autolister-arch-action, #5b52df);
        box-shadow: 0 8px 20px rgba(var(--autolister-arch-action-rgb, 91, 82, 223), .24);
        color: #fff;
        cursor: pointer;
        font: 700 15px/1 var(--autolister-font-ui, system-ui, sans-serif);
      }

      #${BATCH_RECOVERY_NUDGE_ID} button:focus-visible {
        outline: 3px solid rgba(var(--autolister-arch-action-rgb, 79, 70, 229), .32);
        outline-offset: 3px;
      }

      #${BATCH_RECOVERY_NUDGE_ID} .quickvint-batch-recovery-return:disabled {
        cursor: wait;
        opacity: .65;
      }

      @media (max-width: 480px) {
        #${BATCH_RECOVERY_NUDGE_ID} {
          padding: 16px;
        }

        #${BATCH_RECOVERY_NUDGE_ID} .quickvint-batch-recovery-content {
          padding: 30px 22px 24px;
        }

        #${BATCH_RECOVERY_NUDGE_ID} h2 {
          font-size: 20px;
        }
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function createButton() {
    const btn = document.createElement("button");
    btn.id = BTN_ID;
    btn.type = "button";
    btn.className = "quickvint-generation-action";
    btn.innerHTML = `
        <span class="icon">${WAND_ICON_SVG}</span>
        ${mirageLoaderSvg("quickvint-mirage-main")}
        <span class="label" data-al-copy="Generate">Generate</span>
        <span class="al-gen-cost"></span>
    `;
    btn.addEventListener("click", onGenerateClick);
    return btn;
  }

  function isListingEditPage() {
    return /\/items\/[^/]+\/edit\/?$/i.test(window.location.pathname || "");
  }

  function focusUploadDialog(modal) {
    const title = modal.querySelector("h2, h3");
    const trigger = modal.id === BATCH_MODAL_ID ? batchBtn : phoneBtn;
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    title.id ||= modal.id + "-title";
    modal.setAttribute("aria-labelledby", title.id);
    title.tabIndex = -1;
    title.style.outline = "none";
    title.focus({ preventScroll: true });
    modal.addEventListener("keydown", event => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        event.preventDefault();
        modal.querySelector(".batch-close, .close-x")?.click();
      }
      if (event.key !== "Tab" || event.defaultPrevented) return;
      const controls = [...modal.querySelectorAll("button, input, select, a[href], [tabindex]")].filter(
        el => !el.disabled && el.tabIndex >= 0 && el.getClientRects().length && getComputedStyle(el).visibility !== "hidden");
      const at = controls.indexOf(document.activeElement);
      if (at === -1 || (event.shiftKey ? at === 0 : at === controls.length - 1)) {
        event.preventDefault();
        (event.shiftKey ? controls.at(-1) : controls[0])?.focus();
      }
    });
    const removed = new MutationObserver(() => {
      if (modal.isConnected) return;
      removed.disconnect();
      if (document.activeElement === document.body && trigger?.isConnected) trigger.focus({ preventScroll: true });
    });
    removed.observe(document.body, { childList: true });
  }

  let openingUpload = false;
  async function openUpload(mode) {
    if (openingUpload || isBusy) return;
    const guest = guestListing();
    if (!isAuthenticated && !guest) return openSignInPopup("signed_out_cta");
    if (guest && guestDraftUsed) return showGuestPlans(mode);
    const owner = batchAuthUserId;
    const trigger = mode === "batch" ? batchBtn : phoneBtn;
    openingUpload = true;
    trigger.disabled = true;
    trigger.setAttribute("aria-busy", "true");
    try {
      if (mode === "batch" && !guest && await maybeShowSavedBatchRecovery()) return;
      const capacity = guest ? { allowed:true, available:1, requiresPaidBatch:true } :
        await fetchBatchGenerationCapacity();
      if (owner !== batchAuthUserId || !trigger.isConnected) return;
      if (!capacity.allowed || capacity.available <= 0) return await showBatchCapacityBlocked(capacity);
      trackGrowthEvent("phone_upload_choice_select", {
        mode, listingHasPhotos: getVisibleUploadedPhotoCount() > 0, isEditPage: isListingEditPage(),
      });
      if (mode === "batch" && !isListingEditPage()) {
        const saved = await sendMessage({type:"BATCH_PREVIEW_LOAD", ownerId:owner});
        if (owner !== batchAuthUserId || !trigger.isConnected) return;
        if (saved?.groups?.length) return await openGroupedPreview(saved, capacity);
      }
      if (mode === "batch") await onBatchUploadClick(capacity);
      else await onPhoneUploadClick(capacity);
    } catch (error) {
      showToast(error?.message || listingText("Could not start upload. Try again."), "error");
    } finally {
      openingUpload = false;
      trigger.removeAttribute("aria-busy");
      trigger.disabled = isBusy;
    }
  }

  function createUploadButton(mode) {
    const batch = mode === "batch";
    const btn = document.createElement("button");
    btn.id = batch ? BATCH_BTN_ID : PHONE_BTN_ID;
    btn.type = "button";
    btn.disabled = true;
    btn.setAttribute("aria-haspopup", "dialog");
    const drawing = batch
      ? '<path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/>'
      : '<rect x="5.5" y="2" width="13" height="20" rx="3"/><path d="M11 18.5h2"/>';
    const key = batch ? "Batch" : "Phone";
    btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${drawing}</svg><span class="al-upload-copy" data-al-copy="${key}">${escapeHtml(listingText(key))}</span>`;
    btn.addEventListener("click", () => void openUpload(mode));
    return btn;
  }

  function createReportButton() {
    const btn = document.createElement("button");
    btn.id = REPORT_BTN_ID;
    btn.type = "button";
    btn.title = "Report an issue or send feedback";
    btn.setAttribute("aria-label", "Report an issue or send feedback");
    btn.innerHTML = `<span class="icon">${REPORT_ICON_SVG}</span>`;
    btn.addEventListener("click", openReportModal);
    return btn;
  }

  function getOrCreateReportModal() {
    let modal = document.getElementById(REPORT_MODAL_ID);
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = REPORT_MODAL_ID;
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-labelledby", "quickvint-report-title");
    modal.innerHTML = `
      <div class="quickvint-report-card">
        <div class="quickvint-report-head">
          <div>
            <h2 id="quickvint-report-title" class="quickvint-report-title">Report an issue</h2>
            <p class="quickvint-report-copy">Tell me what went wrong or what should improve. 🎁 Helpful reports have a chance to get <strong>up to 10 free extra listings</strong>.</p>
          </div>
          <button type="button" class="quickvint-report-close" aria-label="Close report form">&times;</button>
        </div>

        <label class="quickvint-report-label" for="quickvint-report-category">What is it about?</label>
        <select id="quickvint-report-category" class="quickvint-report-select">
          <option value="result_quality">Generated result</option>
          <option value="tool_bug">Tool bug</option>
          <option value="billing_account">Billing or account</option>
          <option value="idea">Idea or improvement</option>
          <option value="other">Other</option>
        </select>

        <label class="quickvint-report-label" for="quickvint-report-message">Short note</label>
        <textarea id="quickvint-report-message" class="quickvint-report-textarea" placeholder="What happened?"></textarea>

        <div class="quickvint-report-actions">
          <button type="button" class="quickvint-report-secondary">Cancel</button>
          <button type="button" class="quickvint-report-submit">Send report</button>
        </div>
      </div>
    `;

    modal.addEventListener("click", (event) => {
      if (event.target === modal) closeReportModal();
    });
    modal
      .querySelector(".quickvint-report-close")
      ?.addEventListener("click", closeReportModal);
    modal
      .querySelector(".quickvint-report-secondary")
      ?.addEventListener("click", closeReportModal);
    modal
      .querySelector(".quickvint-report-submit")
      ?.addEventListener("click", submitReportFeedback);

    document.body.appendChild(modal);
    return modal;
  }

  function openReportModal(options = {}) {
    const modal = getOrCreateReportModal();
    modal.classList.add("visible");
    const categorySelect = modal.querySelector(".quickvint-report-select");
    if (categorySelect && options.category) {
      categorySelect.value = options.category;
    }
    const textarea = modal.querySelector(".quickvint-report-textarea");
    if (textarea) {
      textarea.value = "";
      if (options.placeholder) {
        textarea.placeholder = options.placeholder;
      } else {
        textarea.placeholder = "What happened?";
      }
      setTimeout(() => textarea.focus(), 0);
    }
    trackGrowthEvent("listing_report_opened", {
      source: options.source || "listing_tools",
      path: window.location.pathname,
    });
  }

  function closeReportModal() {
    document.getElementById(REPORT_MODAL_ID)?.classList.remove("visible");
  }

  async function submitReportFeedback() {
    const modal = document.getElementById(REPORT_MODAL_ID);
    if (!modal) return;
    const category = modal.querySelector(".quickvint-report-select")?.value || "other";
    const message = modal.querySelector(".quickvint-report-textarea")?.value?.trim() || "";
    const submitButton = modal.querySelector(".quickvint-report-submit");

    if (message.length < 4) {
      showToast("Add a few words so I can understand the report.", "info");
      return;
    }

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Sending...";
    }

    const titleInput = document.querySelector(SELECTORS.title);
    const descriptionInput = document.querySelector(SELECTORS.description);

    try {
      await sendImmediateGrowthEvent("listing_report_submitted", {
        source: "listing_tools",
        category,
        message,
        path: window.location.pathname,
        titleValue: titleInput?.value?.slice(0, 160) || "",
        descriptionLength: descriptionInput?.value?.length || 0,
        visiblePhotoCount: getVisibleUploadedPhotoCount(),
      });
      closeReportModal();
      showToast("Thanks - report sent.", "success");
    } catch (error) {
      showToast("Could not send the report. Please try again.", "error");
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = "Send report";
      }
    }
  }

  function updateDescriptionFooterModalState(modal, { allowed, text, status = "" }) {
    const copy = modal.__descriptionFooterCopy || getDescriptionFooterCopy("en");
    const textarea = modal.querySelector(".quickvint-footer-textarea");
    const counter = modal.querySelector(".quickvint-footer-count");
    const statusEl = modal.querySelector(".quickvint-footer-status");
    const saveButton = modal.querySelector(".quickvint-footer-save");
    const clearButton = modal.querySelector(".quickvint-footer-clear");
    const currentText = typeof text === "string" ? text : textarea?.value || "";
    const validation = validateDescriptionFooterText(currentText);

    if (textarea) {
      textarea.disabled = !allowed;
      textarea.maxLength = DESCRIPTION_FOOTER_MAX_LENGTH;
    }
    if (counter) {
      counter.textContent = `${currentText.length}/${DESCRIPTION_FOOTER_MAX_LENGTH}`;
    }
    if (statusEl) {
      const message = !allowed
        ? copy.locked
        : validation.ok
          ? status
          : validation.error;
      statusEl.textContent = message;
      statusEl.dataset.state = validation.ok || !allowed ? "default" : "error";
    }
    if (saveButton) {
      saveButton.disabled = !allowed || !validation.ok;
    }
    if (clearButton) {
      clearButton.disabled = !allowed || currentText.length === 0;
    }
  }

  function getOrCreateDescriptionFooterModal() {
    let modal = document.getElementById(DESCRIPTION_FOOTER_MODAL_ID);
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = DESCRIPTION_FOOTER_MODAL_ID;
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-labelledby", "quickvint-footer-title");
    modal.innerHTML = `
      <div class="quickvint-footer-card">
        <div class="quickvint-footer-head">
          <div>
            <h2 id="quickvint-footer-title" class="quickvint-footer-title">Saved note</h2>
            <ul class="quickvint-footer-copy">
              <li></li>
              <li></li>
              <li></li>
            </ul>
          </div>
          <button type="button" class="quickvint-footer-close" aria-label="Close saved note form">&times;</button>
        </div>

        <label class="quickvint-footer-label" for="quickvint-footer-text">Description note</label>
        <textarea id="quickvint-footer-text" class="quickvint-footer-textarea" placeholder="Smoke-free home. Happy to bundle items."></textarea>
        <div class="quickvint-footer-meta">
          <span class="quickvint-footer-status"></span>
          <span class="quickvint-footer-count">0/${DESCRIPTION_FOOTER_MAX_LENGTH}</span>
        </div>

        <div class="quickvint-footer-actions">
          <button type="button" class="quickvint-footer-clear">Clear</button>
          <button type="button" class="quickvint-footer-secondary">Cancel</button>
          <button type="button" class="quickvint-footer-save">Save</button>
        </div>
      </div>
    `;

    const close = () => closeDescriptionFooterModal();
    modal.addEventListener("click", (event) => {
      if (event.target === modal) close();
    });
    modal.querySelector(".quickvint-footer-close")?.addEventListener("click", close);
    modal
      .querySelector(".quickvint-footer-secondary")
      ?.addEventListener("click", close);
    modal
      .querySelector(".quickvint-footer-save")
      ?.addEventListener("click", saveDescriptionFooterFromModal);
    modal
      .querySelector(".quickvint-footer-clear")
      ?.addEventListener("click", clearDescriptionFooterFromModal);
    modal
      .querySelector(".quickvint-footer-textarea")
      ?.addEventListener("input", () => {
        const textarea = modal.querySelector(".quickvint-footer-textarea");
        const allowed = modal.dataset.allowed === "true";
        updateDescriptionFooterModalState(modal, {
          allowed,
          text: textarea?.value || "",
        });
      });

    document.body.appendChild(modal);
    return modal;
  }

  function applyDescriptionFooterModalCopy(modal, copy) {
    modal.__descriptionFooterCopy = copy;
    const title = modal.querySelector(".quickvint-footer-title");
    const label = modal.querySelector(".quickvint-footer-label");
    const textarea = modal.querySelector(".quickvint-footer-textarea");
    const closeButton = modal.querySelector(".quickvint-footer-close");
    const clearButton = modal.querySelector(".quickvint-footer-clear");
    const cancelButton = modal.querySelector(".quickvint-footer-secondary");
    const saveButton = modal.querySelector(".quickvint-footer-save");

    if (title) title.textContent = copy.title;
    if (label) label.textContent = copy.label;
    if (textarea) textarea.placeholder = copy.placeholder;
    if (closeButton) closeButton.setAttribute("aria-label", copy.close);
    if (clearButton) clearButton.textContent = copy.clear;
    if (cancelButton) cancelButton.textContent = copy.cancel;
    if (saveButton) saveButton.textContent = copy.save;

    modal.querySelectorAll(".quickvint-footer-copy li").forEach((item, index) => {
      item.textContent = copy.bullets[index] || "";
    });
  }

  async function openDescriptionFooterModal() {
    const modal = getOrCreateDescriptionFooterModal();
    const storage =
      await new Promise((resolve) => {
        chrome.storage.local.get(
          {
            [DESCRIPTION_FOOTER_STORAGE_KEY]: "",
            userProfile: null,
            selectedLanguage: null,
            selectedTitleLanguage: null,
            selectedDescriptionLanguage: null,
            [LANGUAGE_PREFERENCE_TOUCHED_KEY]: false,
          },
          (result) => resolve(result),
        );
      });
    const {
      [DESCRIPTION_FOOTER_STORAGE_KEY]: storedText = "",
      userProfile = null,
    } = storage;
    const languageProfile = resolveLanguageProfile(storage);
    const copy = getDescriptionFooterCopy(languageProfile.uiLanguageCode);
    const allowed = canUseDescriptionFooterSetting(userProfile);
    const text = typeof storedText === "string" ? storedText : "";
    const textarea = modal.querySelector(".quickvint-footer-textarea");

    applyDescriptionFooterModalCopy(modal, copy);
    modal.dataset.allowed = allowed ? "true" : "false";
    modal.dataset.hadText = /\S/.test(text) ? "true" : "false";
    if (textarea) {
      textarea.value = text;
    }
    updateDescriptionFooterModalState(modal, { allowed, text });
    modal.classList.add("visible");
    if (allowed) {
      setTimeout(() => textarea?.focus(), 0);
    }
    trackGrowthEvent("description_footer_opened", {
      source: "listing_tools",
      allowed,
      languageCode: languageProfile.uiLanguageCode,
      hasDescriptionFooter: /\S/.test(text),
      descriptionFooterLength: text.length,
    });
  }

  function closeDescriptionFooterModal() {
    document
      .getElementById(DESCRIPTION_FOOTER_MODAL_ID)
      ?.classList.remove("visible");
  }

  async function saveDescriptionFooterFromModal() {
    const modal = document.getElementById(DESCRIPTION_FOOTER_MODAL_ID);
    if (!modal || modal.dataset.allowed !== "true") return;
    const copy = modal.__descriptionFooterCopy || getDescriptionFooterCopy("en");
    const textarea = modal.querySelector(".quickvint-footer-textarea");
    const text = textarea?.value || "";
    const validation = validateDescriptionFooterText(text);

    if (!validation.ok) {
      updateDescriptionFooterModalState(modal, {
        allowed: true,
        text,
      });
      return;
    }

    await chrome.storage.local.set({
      [DESCRIPTION_FOOTER_STORAGE_KEY]: validation.text,
    });
    ensureDescriptionFooterListingState();
    if (/\S/.test(validation.text) && modal.dataset.hadText !== "true") {
      descriptionFooterIncludeForListing = true;
    }
    syncDescriptionFooterButtonState();
    closeDescriptionFooterModal();
    showToast(
      /\S/.test(validation.text) ? copy.saved : copy.cleared,
      "success",
    );
    trackGrowthEvent("description_footer_saved", {
      source: "listing_tools",
      hasDescriptionFooter: /\S/.test(validation.text),
      descriptionFooterLength: validation.text.length,
    });
  }

  async function clearDescriptionFooterFromModal() {
    const modal = document.getElementById(DESCRIPTION_FOOTER_MODAL_ID);
    if (!modal || modal.dataset.allowed !== "true") return;
    const textarea = modal.querySelector(".quickvint-footer-textarea");
    if (textarea) textarea.value = "";
    await chrome.storage.local.set({ [DESCRIPTION_FOOTER_STORAGE_KEY]: "" });
    ensureDescriptionFooterListingState();
    descriptionFooterIncludeForListing = DESCRIPTION_FOOTER_INCLUDE_DEFAULT;
    modal.dataset.hadText = "false";
    updateDescriptionFooterModalState(modal, {
      allowed: true,
      text: "",
      status: "Cleared.",
    });
    syncDescriptionFooterButtonState();
    trackGrowthEvent("description_footer_cleared", {
      source: "listing_tools",
    });
  }

  function normalizeDescriptionLength(value) {
    return value === "short" ? "short" : "long";
  }

  function setPreferenceLoadingState(control, isLoading) {
    if (!control) return;
    control.dataset.loading = isLoading ? "true" : "false";
    control.setAttribute("aria-busy", isLoading ? "true" : "false");
  }

  function setDescriptionLengthLoadingState(isLoading) {
    if (!descriptionLengthToggle) return;
    setPreferenceLoadingState(descriptionLengthToggle, isLoading);
    descriptionLengthToggle
      .querySelectorAll(".quickvint-length-option")
      .forEach((option) => {
        option.disabled = isLoading;
        if (isLoading) {
          option.setAttribute("aria-pressed", "false");
        }
      });
  }

  function setBinaryToggleLoadingState(button, isLoading) {
    if (!button) return;
    setPreferenceLoadingState(button, isLoading);
    button.disabled = isLoading;
    if (isLoading) {
      button.setAttribute("aria-pressed", "mixed");
    }
  }

  function setDescriptionLengthToggleState(value) {
    if (!descriptionLengthToggle) return;
    const normalizedValue = normalizeDescriptionLength(value);
    setDescriptionLengthLoadingState(false);
    descriptionLengthToggle.dataset.value = normalizedValue;
    descriptionLengthToggle
      .querySelectorAll(".quickvint-length-option")
      .forEach((option) => {
        option.disabled = false;
        option.setAttribute(
          "aria-pressed",
          option.dataset.length === normalizedValue ? "true" : "false",
        );
      });
  }

  async function getStoredDescriptionLength() {
    const storage = await chrome.storage.local.get({
      [DESCRIPTION_LENGTH_STORAGE_KEY]: "long",
    });
    return normalizeDescriptionLength(storage[DESCRIPTION_LENGTH_STORAGE_KEY]);
  }

  async function syncDescriptionLengthToggleState() {
    if (!descriptionLengthToggle || extensionContextInvalidated) return;
    if (descriptionLengthToggle.dataset.loading !== "false") {
      setDescriptionLengthLoadingState(true);
    }
    try {
      setDescriptionLengthToggleState(await getStoredDescriptionLength());
    } catch (error) {
      if (handleExtensionContextInvalidated(error)) return;
      console.warn("AutoLister AI: failed to load description length", error);
      setDescriptionLengthToggleState("long");
    }
  }

  function createDescriptionLengthToggle() {
    const group = document.createElement("div");
    group.id = DESCRIPTION_LENGTH_TOGGLE_ID;
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", "Description length");
    group.setAttribute("aria-busy", "true");
    group.dataset.loading = "true";
    group.title = "Description length";
    group.innerHTML = `
      <button type="button" class="quickvint-length-option" data-length="short" aria-pressed="false" disabled>Short</button>
      <button type="button" class="quickvint-length-option" data-length="long" aria-pressed="false" disabled>Long</button>
    `;

    group.addEventListener("click", async (event) => {
      if (group.dataset.loading === "true") return;
      const option =
        event.target instanceof Element
          ? event.target.closest(".quickvint-length-option")
          : null;
      if (!option || option.disabled) return;
      const descriptionLength = normalizeDescriptionLength(option.dataset.length);
      await chrome.storage.local.set({
        [DESCRIPTION_LENGTH_STORAGE_KEY]: descriptionLength,
      });
      setDescriptionLengthToggleState(descriptionLength);
      trackGrowthEvent("description_length_changed", {
        source: "listing_tools",
        descriptionLength,
      });
    });

    syncDescriptionLengthToggleState();
    startDescriptionLengthToggleSync();
    return group;
  }

  function startDescriptionLengthToggleSync() {
    if (descriptionLengthSyncTimer) return;
    descriptionLengthSyncTimer = window.setInterval(() => {
      if (
        extensionContextInvalidated ||
        !descriptionLengthToggle ||
        !document.body.contains(descriptionLengthToggle)
      ) {
        window.clearInterval(descriptionLengthSyncTimer);
        descriptionLengthSyncTimer = null;
        return;
      }
      syncDescriptionLengthToggleState();
    }, 1000);
  }

  function setEmojiToggleState(enabled) {
    if (!emojiToggleBtn) return;
    setPreferenceLoadingState(emojiToggleBtn, false);
    emojiToggleBtn.setAttribute("aria-pressed", enabled ? "true" : "false");
  }

  function setHashtagsToggleState(enabled) {
    if (!hashtagsToggleBtn) return;
    setPreferenceLoadingState(hashtagsToggleBtn, false);
    hashtagsToggleBtn.disabled = false;
    hashtagsToggleBtn.setAttribute("aria-pressed", enabled ? "true" : "false");
    hashtagsToggleBtn.title = enabled
      ? "Hashtags are on for generated descriptions"
      : "Hashtags are off for generated descriptions";
    globalThis.AutoListerListingTools?.refreshControlText(hashtagsToggleBtn);
  }

  async function syncHashtagsToggleState() {
    if (!hashtagsToggleBtn || extensionContextInvalidated) return;
    if (hashtagsToggleBtn.dataset.loading !== "false") {
      setBinaryToggleLoadingState(hashtagsToggleBtn, true);
    }
    try {
      const storage = await chrome.storage.local.get({
        [HASHTAGS_STORAGE_KEY]: true,
      });
      setHashtagsToggleState(storage[HASHTAGS_STORAGE_KEY] !== false);
    } catch (error) {
      if (handleExtensionContextInvalidated(error)) return;
      console.warn("AutoLister AI: failed to load hashtag setting", error);
      setHashtagsToggleState(true);
    }
  }

  function createBinaryToggleMarkup(label) {
    return `
      <span class="quickvint-toggle-label">${label}</span>
      <span class="quickvint-toggle-switch" aria-hidden="true">
        <span class="quickvint-toggle-knob"></span>
      </span>
    `;
  }

  function setOutputShapeToggleState(useBulletPoints) {
    if (!outputShapeToggleBtn) return;
    setPreferenceLoadingState(outputShapeToggleBtn, false);
    outputShapeToggleBtn.dataset.value = useBulletPoints ? "bullets" : "paragraphs";
    outputShapeToggleBtn
      .querySelectorAll(".quickvint-format-option")
      .forEach((option) => {
        const selected =
          option.dataset.format === (useBulletPoints ? "bullets" : "paragraphs");
        option.disabled = false;
        option.setAttribute("aria-pressed", selected ? "true" : "false");
      });
    outputShapeToggleBtn.title = useBulletPoints
      ? "Generated descriptions use bullet points"
      : "Generated descriptions use paragraphs";
    globalThis.AutoListerListingTools?.refreshControlText(outputShapeToggleBtn);
  }

  async function syncOutputShapeToggleState() {
    if (!outputShapeToggleBtn || extensionContextInvalidated) return;
    if (outputShapeToggleBtn.dataset.loading !== "false") {
      setPreferenceLoadingState(outputShapeToggleBtn, true);
    }
    try {
      const storage = await chrome.storage.local.get({
        [OUTPUT_SHAPE_STORAGE_KEY]: true,
      });
      setOutputShapeToggleState(storage[OUTPUT_SHAPE_STORAGE_KEY] !== false);
    } catch (error) {
      if (handleExtensionContextInvalidated(error)) return;
      console.warn("AutoLister AI: failed to load output shape setting", error);
      setOutputShapeToggleState(true);
    }
  }

  function createOutputShapeToggleButton() {
    const btn = document.createElement("div");
    btn.id = OUTPUT_SHAPE_TOGGLE_ID;
    btn.setAttribute("role", "group");
    btn.setAttribute("aria-label", "Description format");
    btn.setAttribute("aria-busy", "true");
    btn.dataset.loading = "true";
    btn.innerHTML = `
      <button type="button" class="quickvint-format-option" data-format="paragraphs" aria-label="Paragraphs" aria-pressed="false" disabled>
        <span class="format-chip">
          <span class="format-icon format-icon-para" aria-hidden="true">
            <span></span>
            <span></span>
            <span></span>
            <span></span>
          </span>
        </span>
      </button>
      <button type="button" class="quickvint-format-option" data-format="bullets" aria-label="Bullet points" aria-pressed="false" disabled>
        <span class="format-chip">
          <span class="format-icon" aria-hidden="true">
            <span class="format-icon-bullet"><span></span></span>
            <span class="format-icon-bullet"><span></span></span>
            <span class="format-icon-bullet"><span></span></span>
          </span>
        </span>
      </button>
    `;
    btn.addEventListener("click", async (event) => {
      if (btn.dataset.loading === "true") return;
      const option = event.target.closest(".quickvint-format-option");
      if (!option || option.disabled) return;
      const nextValue = option.dataset.format === "bullets";
      const storage = await chrome.storage.local.get({
        [OUTPUT_SHAPE_STORAGE_KEY]: true,
      });
      if ((storage[OUTPUT_SHAPE_STORAGE_KEY] !== false) === nextValue) return;
      await chrome.storage.local.set({ [OUTPUT_SHAPE_STORAGE_KEY]: nextValue });
      setOutputShapeToggleState(nextValue);
      trackGrowthEvent("output_shape_toggle_changed", {
        source: "listing_tools",
        useBulletPoints: nextValue,
      });
    });
    syncOutputShapeToggleState();
    startOutputShapeToggleSync();
    return btn;
  }

  function startOutputShapeToggleSync() {
    if (outputShapeToggleSyncTimer) return;
    outputShapeToggleSyncTimer = window.setInterval(() => {
      if (
        extensionContextInvalidated ||
        !outputShapeToggleBtn ||
        !document.body.contains(outputShapeToggleBtn)
      ) {
        window.clearInterval(outputShapeToggleSyncTimer);
        outputShapeToggleSyncTimer = null;
        return;
      }
      syncOutputShapeToggleState();
    }, 1000);
  }

  function getCurrentDescriptionFooterListingKey() {
    return `${window.location.origin}${window.location.pathname}${window.location.search}`;
  }

  function ensureDescriptionFooterListingState() {
    const listingKey = getCurrentDescriptionFooterListingKey();
    if (listingKey !== descriptionFooterListingKey) {
      descriptionFooterListingKey = listingKey;
      descriptionFooterIncludeForListing = DESCRIPTION_FOOTER_INCLUDE_DEFAULT;
    }
  }

  function createHashtagsToggleButton() {
    const btn = document.createElement("button");
    btn.id = HASHTAGS_TOGGLE_ID;
    btn.type = "button";
    btn.className = "quickvint-binary-toggle";
    btn.setAttribute("aria-label", "Toggle hashtags in generated descriptions");
    btn.setAttribute("aria-pressed", "mixed");
    btn.setAttribute("aria-busy", "true");
    btn.dataset.loading = "true";
    btn.disabled = true;
    btn.innerHTML = createBinaryToggleMarkup("# Tags");
    btn.addEventListener("click", async () => {
      if (btn.dataset.loading === "true" || btn.disabled) return;
      const storage = await chrome.storage.local.get({
        [HASHTAGS_STORAGE_KEY]: true,
      });
      const nextValue = storage[HASHTAGS_STORAGE_KEY] === false;
      await chrome.storage.local.set({ [HASHTAGS_STORAGE_KEY]: nextValue });
      setHashtagsToggleState(nextValue);
      trackGrowthEvent("hashtags_toggle_changed", {
        source: "listing_tools",
        enabled: nextValue,
      });
    });
    syncHashtagsToggleState();
    startHashtagsToggleSync();
    return btn;
  }

  function startHashtagsToggleSync() {
    if (hashtagsToggleSyncTimer) return;
    hashtagsToggleSyncTimer = window.setInterval(() => {
      if (
        extensionContextInvalidated ||
        !hashtagsToggleBtn ||
        !document.body.contains(hashtagsToggleBtn)
      ) {
        window.clearInterval(hashtagsToggleSyncTimer);
        hashtagsToggleSyncTimer = null;
        return;
      }
      syncHashtagsToggleState();
    }, 1000);
  }

  function setDescriptionFooterButtonState({ enabled, hasText, copy }) {
    if (!descriptionFooterBtn) return;
    ensureDescriptionFooterListingState();
    const includeForListing =
      enabled && hasText && descriptionFooterIncludeForListing;
    setPreferenceLoadingState(descriptionFooterBtn, false);
    descriptionFooterBtn.disabled = false;
    descriptionFooterBtn.setAttribute(
      "aria-pressed",
      includeForListing ? "true" : "false",
    );
    descriptionFooterBtn
      .closest(".quickvint-note-control")
      ?.setAttribute("data-active", includeForListing ? "true" : "false");
    descriptionFooterBtn.setAttribute(
      "aria-label",
      hasText
        ? copy?.includeLabel || "Use saved note on this listing"
        : "Add a saved note before hashtags",
    );
    descriptionFooterBtn.title = enabled
      ? hasText
        ? includeForListing
          ? "Saved note will be added before hashtags"
          : copy?.skipped || "Saved note is off for this listing."
        : "Add a saved note before hashtags"
      : "Saved notes are available during the free trial and on Starter, Pro or Business.";
    setDescriptionFooterEditButtonState({ enabled });
    globalThis.AutoListerListingTools?.refreshControlText(descriptionFooterBtn);
  }

  function setDescriptionFooterEditButtonState({ enabled }) {
    if (!descriptionFooterEditBtn) return;
    descriptionFooterEditBtn.disabled = false;
    descriptionFooterEditBtn.title = enabled
      ? "Edit saved note"
      : "Saved notes are available during the free trial and on Starter, Pro or Business.";
    descriptionFooterEditBtn.setAttribute("aria-label", "Edit saved note");
    globalThis.AutoListerListingTools?.refreshControlText(descriptionFooterEditBtn);
  }

  async function syncDescriptionFooterButtonState() {
    if (!descriptionFooterBtn || extensionContextInvalidated) return;
    if (descriptionFooterBtn.dataset.loading !== "false") {
      setBinaryToggleLoadingState(descriptionFooterBtn, true);
      if (descriptionFooterEditBtn) {
        descriptionFooterEditBtn.disabled = true;
      }
    }
    try {
      const storage = await new Promise((resolve) => {
        chrome.storage.local.get(
          {
            [DESCRIPTION_FOOTER_STORAGE_KEY]: "",
            userProfile: null,
            selectedLanguage: null,
            selectedTitleLanguage: null,
            selectedDescriptionLanguage: null,
            [LANGUAGE_PREFERENCE_TOUCHED_KEY]: false,
          },
          (result) => resolve(result),
        );
      });
      const {
        [DESCRIPTION_FOOTER_STORAGE_KEY]: storedText = "",
        userProfile = null,
      } = storage;
      const languageProfile = resolveLanguageProfile(storage);
      setDescriptionFooterButtonState({
        enabled: canUseDescriptionFooterSetting(userProfile),
        hasText: /\S/.test(typeof storedText === "string" ? storedText : ""),
        copy: getDescriptionFooterCopy(languageProfile.uiLanguageCode),
      });
    } catch (error) {
      if (handleExtensionContextInvalidated(error)) return;
      console.warn("AutoLister AI: failed to load saved note setting", error);
      setDescriptionFooterButtonState({ enabled: false, hasText: false });
    }
  }

  function createDescriptionFooterControl() {
    const wrapper = document.createElement("div");
    wrapper.className = "quickvint-note-control";

    const btn = document.createElement("button");
    btn.id = DESCRIPTION_FOOTER_BTN_ID;
    btn.type = "button";
    btn.className = "quickvint-binary-toggle";
    btn.setAttribute("aria-label", "Edit saved note for generated descriptions");
    btn.setAttribute("aria-pressed", "mixed");
    btn.setAttribute("aria-busy", "true");
    btn.dataset.loading = "true";
    btn.disabled = true;
    btn.innerHTML = createBinaryToggleMarkup("Note");
    btn.addEventListener("click", async () => {
      if (btn.dataset.loading === "true" || btn.disabled) return;
      ensureDescriptionFooterListingState();
      const { [DESCRIPTION_FOOTER_STORAGE_KEY]: storedText = "", userProfile = null } =
        await chrome.storage.local.get({
          [DESCRIPTION_FOOTER_STORAGE_KEY]: "",
          userProfile: null,
        });
      const enabled = canUseDescriptionFooterSetting(userProfile);
      const hasText = /\S/.test(
        typeof storedText === "string" ? storedText : "",
      );
      if (!enabled || !hasText) {
        openDescriptionFooterModal();
        return;
      }
      descriptionFooterIncludeForListing = !descriptionFooterIncludeForListing;
      syncDescriptionFooterButtonState();
      trackGrowthEvent("description_footer_include_changed", {
        source: "listing_tools",
        enabled: descriptionFooterIncludeForListing,
      });
    });

    const editBtn = document.createElement("button");
    editBtn.id = DESCRIPTION_FOOTER_EDIT_BTN_ID;
    editBtn.type = "button";
    editBtn.className = "quickvint-note-edit";
    editBtn.setAttribute("aria-label", "Edit saved note");
    editBtn.title = "Edit saved note";
    editBtn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5Z" />
      </svg>
    `;
    editBtn.addEventListener("click", () => {
      if (btn.dataset.loading === "true") return;
      openDescriptionFooterModal();
    });

    wrapper.appendChild(btn);
    wrapper.appendChild(editBtn);
    descriptionFooterBtn = btn;
    descriptionFooterEditBtn = editBtn;
    syncDescriptionFooterButtonState();
    startDescriptionFooterSync();
    return wrapper;
  }

  function startDescriptionFooterSync() {
    if (descriptionFooterSyncTimer) return;
    descriptionFooterSyncTimer = window.setInterval(() => {
      if (
        extensionContextInvalidated ||
        !descriptionFooterBtn ||
        !document.body.contains(descriptionFooterBtn)
      ) {
        window.clearInterval(descriptionFooterSyncTimer);
        descriptionFooterSyncTimer = null;
        return;
      }
      syncDescriptionFooterButtonState();
    }, 1000);
  }

  async function syncEmojiToggleState() {
    if (!emojiToggleBtn || extensionContextInvalidated) return;
    if (emojiToggleBtn.dataset.loading !== "false") {
      setBinaryToggleLoadingState(emojiToggleBtn, true);
    }
    try {
      const { useEmojis = true, userProfile = null } = await new Promise((resolve) => {
        chrome.storage.local.get(
          { useEmojis: true, userProfile: null },
          (result) => resolve(result),
        );
      });
      const emojiAccess = canUseEmojiSetting(userProfile);
      setEmojiToggleState(emojiAccess && useEmojis !== false);
      emojiToggleBtn.disabled = !emojiAccess;
      emojiToggleBtn.title = emojiAccess
        ? useEmojis !== false
          ? "Emojis are on for generated descriptions"
          : "Emojis are off for generated descriptions"
        : "Emoji support is available during the free trial and on Starter, Pro or Business.";
      globalThis.AutoListerListingTools?.refreshControlText(emojiToggleBtn);
    } catch (error) {
      if (handleExtensionContextInvalidated(error)) return;
      console.warn("AutoLister AI: failed to load emoji setting", error);
      setEmojiToggleState(false);
      emojiToggleBtn.disabled = true;
      emojiToggleBtn.title = "Emoji setting could not be loaded.";
      globalThis.AutoListerListingTools?.refreshControlText(emojiToggleBtn);
    }
  }

  function createEmojiToggleButton() {
    const btn = document.createElement("button");
    btn.id = EMOJI_TOGGLE_ID;
    btn.type = "button";
    btn.className = "quickvint-binary-toggle";
    btn.setAttribute("aria-label", "Toggle emojis in generated descriptions");
    btn.setAttribute("aria-pressed", "mixed");
    btn.setAttribute("aria-busy", "true");
    btn.dataset.loading = "true";
    btn.disabled = true;
    btn.innerHTML = createBinaryToggleMarkup("😊 Emoji");
    btn.addEventListener("click", async () => {
      if (btn.dataset.loading === "true" || btn.disabled) return;
      const { useEmojis = true, userProfile = null } = await new Promise((resolve) => {
        chrome.storage.local.get(
          { useEmojis: true, userProfile: null },
          (result) => resolve(result),
        );
      });
      if (!canUseEmojiSetting(userProfile)) {
        setEmojiToggleState(false);
        return;
      }
      const nextValue = useEmojis === false;
      await chrome.storage.local.set({ useEmojis: nextValue });
      setEmojiToggleState(nextValue);
      trackGrowthEvent("emoji_toggle_changed", {
        source: "listing_tools",
        enabled: nextValue,
      });
    });
    syncEmojiToggleState();
    startEmojiToggleSync();
    return btn;
  }

  function startEmojiToggleSync() {
    if (emojiToggleSyncTimer) return;
    emojiToggleSyncTimer = window.setInterval(() => {
      if (
        extensionContextInvalidated ||
        !emojiToggleBtn ||
        !document.body.contains(emojiToggleBtn)
      ) {
        window.clearInterval(emojiToggleSyncTimer);
        emojiToggleSyncTimer = null;
        return;
      }
      syncEmojiToggleState();
    }, 1000);
  }

  function setActionButtonLoading(button, labelText) {
    if (!button) return () => {};

    const label = button.querySelector(".label");
    const previousLabel = label?.textContent || button.textContent || "";
    const previousChildren = label ? null : Array.from(button.childNodes);
    const previousDisabled = button.disabled;
    const previousCursor = button.style.cursor;
    const previousBackground = button.style.background;

    button.classList.add("is-loading");
    button.disabled = true;
    button.style.cursor = "progress";
    button.style.background = PRIMARY_BUTTON_BACKGROUND;
    if (label) {
      label.textContent = labelText;
    } else {
      button.textContent = labelText;
    }

    return () => {
      button.classList.remove("is-loading");
      button.disabled = previousDisabled;
      button.style.cursor = previousCursor;
      button.style.background = previousBackground;
      if (label) {
        label.textContent = previousLabel;
      } else {
        button.replaceChildren(...previousChildren);
      }
    };
  }

  function createInlineLanguageField(label, title, selectId, storageKey) {
    const field = document.createElement("div");
    field.className = "quickvint-lang-field";
    field.title = title;
    chrome.storage.local.get(INLINE_LANGUAGE_HINT_DONE_KEY, (result) => {
      if (!result[INLINE_LANGUAGE_HINT_DONE_KEY]) {
        field.classList.add("quickvint-lang-hint");
      }
    });

    const trigger = document.createElement("button");
    trigger.id = selectId;
    trigger.type = "button";
    trigger.className = "quickvint-lang-trigger";
    trigger.dataset.storageKey = storageKey;
    trigger.setAttribute("aria-label", title);
    trigger.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      markInlineLanguageHintDone();
      document.querySelectorAll(".quickvint-lang-field.open").forEach((openField) => {
        if (openField !== field) openField.classList.remove("open");
      });
      field.classList.toggle("open");
      if (field.classList.contains("open")) {
        positionInlineLanguageMenu(trigger, menu);
      }
    });

    const menu = document.createElement("div");
    menu.className = "quickvint-lang-menu";
    menu.addEventListener("mousedown", (event) => event.stopPropagation());
    menu.addEventListener("click", (event) => event.stopPropagation());
    menu.addEventListener("wheel", (event) => event.stopPropagation());
    LANGUAGE_OPTIONS.forEach((lang) => {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "quickvint-lang-option";
      option.dataset.value = lang.code;
      option.title = lang.name;
      option.innerHTML = `<img src="https://flagcdn.com/w40/${lang.flag}.png" alt="${lang.flagAlt}"><span>${lang.shortName}</span>`;
      option.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        markInlineLanguageHintDone();
        updateInlineLanguageControl(trigger, lang.code);
        field.classList.remove("open");
        chrome.storage.local.set({
          [storageKey]: lang.code,
          [LANGUAGE_PREFERENCE_TOUCHED_KEY]: true,
        });
      });
      menu.appendChild(option);
    });

    field.appendChild(trigger);
    field.appendChild(menu);
    bindInlineLanguageGlobalListeners();
    return field;
  }

  function bindInlineLanguageGlobalListeners() {
    if (inlineLanguageListenersBound) return;
    inlineLanguageListenersBound = true;

    document.addEventListener("click", closeInlineLanguageMenus);
    window.addEventListener("scroll", closeInlineLanguageMenus, true);
    window.addEventListener("resize", closeInlineLanguageMenus);
  }

  function closeInlineLanguageMenus(event) {
    const target = event?.target;
    if (
      target instanceof Element &&
      target.closest(".quickvint-lang-field")
    ) {
      return;
    }
    document.querySelectorAll(".quickvint-lang-field.open").forEach((field) => {
      field.classList.remove("open");
    });
  }

  function positionInlineLanguageMenu(trigger, menu) {
    const rect = trigger.getBoundingClientRect();
    menu.style.minWidth = `${Math.round(rect.width)}px`;
    if (!window.matchMedia("(max-width: 680px)").matches) {
      menu.style.left = `${Math.round(rect.left)}px`;
      menu.style.top = `${Math.round(rect.bottom + 4)}px`;
      return;
    }

    const margin = 8;
    const menuWidth = menu.offsetWidth || rect.width;
    const menuHeight = menu.offsetHeight;
    const left = Math.max(
      margin,
      Math.min(rect.left, window.innerWidth - menuWidth - margin),
    );
    const below = rect.bottom + 4;
    const top =
      below + menuHeight <= window.innerHeight - margin
        ? below
        : Math.max(margin, rect.top - menuHeight - 4);
    menu.style.left = `${Math.round(left)}px`;
    menu.style.top = `${Math.round(top)}px`;
  }

  function updateInlineLanguageControl(trigger, languageCode) {
    const selectedOption = LANGUAGE_OPTIONS.find(
      (lang) =>
        lang.code === languageDefaults.normalizeLanguageCode(languageCode),
    );
    if (!selectedOption) return;
    trigger.dataset.value = selectedOption.code;
    trigger.innerHTML = `<img src="https://flagcdn.com/w40/${selectedOption.flag}.png" alt="${selectedOption.flagAlt}"><span>${selectedOption.shortName}</span>`;
    trigger
      .closest(".quickvint-lang-field")
      ?.querySelectorAll(".quickvint-lang-option")
      .forEach((option) => {
        option.classList.toggle("active", option.dataset.value === selectedOption.code);
      });
  }

  function injectFieldLanguageControls() {
    const titleInput = document.querySelector(SELECTORS.title);
    const descriptionInput = document.querySelector(SELECTORS.description);

    injectFieldLanguageControl(
      titleInput,
      "T",
      "Title language",
      TITLE_LANGUAGE_SELECT_ID,
      "selectedTitleLanguage",
    );
    injectFieldLanguageControl(
      descriptionInput,
      "D",
      "Description language",
      DESCRIPTION_LANGUAGE_SELECT_ID,
      "selectedDescriptionLanguage",
    );
    syncInlineLanguageControls();
  }

  function injectFieldLanguageControl(input, label, title, selectId, storageKey) {
    if (!input || document.getElementById(selectId)) return;
    const fieldLabel = input.labels?.[0] || input.closest("label");
    const titleNode =
      fieldLabel?.querySelector('[data-testid$="--title"]') ||
      fieldLabel?.querySelector('[class*="Input__title"]');
    if (!titleNode) {
      const linkedLabel = Array.from(input.labels || []).find(node => !node.contains(input));
      if (!linkedLabel?.parentElement) return;
      const host = linkedLabel.parentElement;
      host.classList.add('quickvint-lang-bloom-host');
      host.appendChild(createInlineLanguageField(label, title, selectId, storageKey));
      return;
    }
    titleNode.classList.add("quickvint-lang-title-host");
    titleNode.appendChild(
      createInlineLanguageField(label, title, selectId, storageKey),
    );
  }

  async function syncInlineLanguageControls(root = document) {
    const storage = await chrome.storage.local.get([
      "selectedLanguage",
      "selectedTitleLanguage",
      "selectedDescriptionLanguage",
    ]);
    const languagePreferences = resolveListingLanguagePreferences(storage);
    for (const trigger of root.querySelectorAll(
      ".quickvint-lang-trigger[data-storage-key]",
    )) {
      updateInlineLanguageControl(
        trigger,
        trigger.dataset.storageKey === "selectedTitleLanguage"
          ? languagePreferences.titleLanguageCode
          : languagePreferences.descriptionLanguageCode,
      );
    }
  }

  function createSignInComponent() {
    const btn = document.createElement("button");
    btn.id = SIGN_IN_BTN_ID;
    btn.hidden = true;
    btn.type = "button";
    btn.dataset.alCopy = "Sign in";
    btn.textContent = globalThis.AutoListerListingCopy?.text("Sign in") || "Sign in";

    btn.addEventListener("click", (e) => {
      e.preventDefault();
      trackGrowthEvent("signin_cta_click", {
        path: window.location.pathname,
      });
      openSignInPopup("signed_out_cta");
    });

    return btn;
  }

  function updateButtonUI() {
    const titleLanguageField = document
      .getElementById(TITLE_LANGUAGE_SELECT_ID)
      ?.closest(".quickvint-lang-field");
    const descriptionLanguageField = document
      .getElementById(DESCRIPTION_LANGUAGE_SELECT_ID)
      ?.closest(".quickvint-lang-field");
    const descriptionFooterControl = descriptionFooterBtn?.closest(
      ".quickvint-note-control",
    );
    document.querySelector(".quickvint-tools")?.__quickvintSyncCollapse?.();
    for (const id of ["quickvint-style-btn", "quickvint-more-btn"]) {
      const button = document.getElementById(id);
      if (button) button.style.display = isAuthenticated === true || guestListing() ? "inline-flex" : "none";
    }

    if (isAuthenticated === null) {
      if (signInBtn) signInBtn.hidden = true;
      if (generateBtn) generateBtn.style.display = "none";
      if (phoneBtn) phoneBtn.style.display = "none";
      if (batchBtn) batchBtn.style.display = "none";
      if (reportBtn) reportBtn.style.display = "none";
      if (emojiToggleBtn) emojiToggleBtn.style.display = "none";
      if (hashtagsToggleBtn) hashtagsToggleBtn.style.display = "none";
      if (outputShapeToggleBtn) outputShapeToggleBtn.style.display = "none";
      if (descriptionFooterControl) {
        descriptionFooterControl.style.display = "none";
      }
      if (descriptionLengthToggle) descriptionLengthToggle.style.display = "none";
      if (titleLanguageField) titleLanguageField.style.display = "none";
      if (descriptionLanguageField) descriptionLanguageField.style.display = "none";
      return;
    }

    if (!isAuthenticated && !guestListing()) {
      if (signInBtn) signInBtn.hidden = false;
      if (generateBtn) generateBtn.style.display = "none";
      if (phoneBtn) phoneBtn.style.display = "none";
      if (batchBtn) batchBtn.style.display = "none";
      if (reportBtn) reportBtn.style.display = "none";
      if (emojiToggleBtn) emojiToggleBtn.style.display = "none";
      if (hashtagsToggleBtn) hashtagsToggleBtn.style.display = "none";
      if (outputShapeToggleBtn) outputShapeToggleBtn.style.display = "none";
      if (descriptionFooterControl) {
        descriptionFooterControl.style.display = "none";
      }
      if (descriptionLengthToggle) descriptionLengthToggle.style.display = "none";
      if (titleLanguageField) titleLanguageField.style.display = "none";
      if (descriptionLanguageField) descriptionLanguageField.style.display = "none";
      maybeTrackSignedOutToolsReady();
      return;
    }

    // A guest and a member share the same listing toolbar and preferences.
    if (signInBtn) signInBtn.hidden = !guestListing();
    if (generateBtn) generateBtn.style.display = "flex";
    if (phoneBtn) phoneBtn.style.display = "flex";
    if (batchBtn) batchBtn.style.display = "flex";
    if (reportBtn) reportBtn.style.display = "inline-flex";
    if (descriptionLengthToggle) descriptionLengthToggle.style.display = "inline-grid";
    if (outputShapeToggleBtn) outputShapeToggleBtn.style.display = "inline-flex";
    if (hashtagsToggleBtn) hashtagsToggleBtn.style.display = "inline-flex";
    if (descriptionFooterControl) {
      descriptionFooterControl.style.display = "inline-flex";
    }
    if (emojiToggleBtn) emojiToggleBtn.style.display = "inline-flex";
    if (titleLanguageField) titleLanguageField.style.display = "inline-flex";
    if (descriptionLanguageField) {
      descriptionLanguageField.style.display = "inline-flex";
    }

    if (!generateBtn) return;
    syncBackOption();
    if (guestListing()) maybeTrackSignedOutToolsReady();
    else {
      if (!listingToolsReadyTracked) void offerLastDraft().catch(() => {});
      maybeTrackListingToolsReady();
    }
    const label = generateBtn.querySelector(".label");
    const icon = generateBtn.querySelector(".icon");

    if (phoneBtn) {
      phoneBtn.classList.remove("is-loading");
      phoneBtn.disabled = isBusy;
      phoneBtn.style.background = "#ffffff";
      phoneBtn.style.cursor = isBusy ? "not-allowed" : "pointer";
    }
    if (batchBtn) {
      batchBtn.classList.remove("is-loading");
      batchBtn.disabled = isBusy;
      batchBtn.style.background = "#ffffff";
      batchBtn.style.cursor = isBusy ? "not-allowed" : "pointer";
    }
    if (reportBtn) {
      reportBtn.disabled = false;
      reportBtn.style.cursor = "pointer";
    }

    if (!label || !icon) return;

    const incompletePhoneUpload = getIncompletePhoneUploadState();
    const manualPhotosPreparing = hasManualCapturedFilesMissingStorageUrls();

    if (isBusy || incompletePhoneUpload || manualPhotosPreparing) {
      // The progress indicator replaces the icon and price without shifting adjacent controls.
      if (!generateBtn.disabled && generateBtn.getClientRects().length) {
        generateBtn.style.width = generateBtn.getBoundingClientRect().width + "px";
      }
      generateBtn.classList.add("is-loading");
      generateBtn.disabled = true;
      icon.style.display = "";
      const busyText =
        incompletePhoneUpload || manualPhotosPreparing
          ? "Preparing..."
          : generateBusyLabel;
      label.dataset.alCopy = busyText;
      label.textContent = globalThis.AutoListerListingCopy?.text(busyText) || busyText;
      generateBtn.style.cursor = "progress";
      generateBtn.style.background = GENERATE_BUTTON_BACKGROUND;
    } else {
      generateBtn.classList.remove("is-loading");
      generateBtn.style.removeProperty("width");
      generateBtn.disabled = modelPending;
      generateBusyLabel = "Generating";
      icon.style.display = "";
      label.dataset.alCopy = "Generate";
      label.textContent = globalThis.AutoListerListingCopy?.text("Generate") || "Generate";
      generateBtn.style.background = GENERATE_BUTTON_BACKGROUND;
      generateBtn.style.cursor = modelPending ? "wait" : "pointer";
    }
  }

  function maybeTrackListingToolsReady() {
    if (listingToolsReadyTracked || !isAuthenticated || !generateBtn) return;
    listingToolsReadyTracked = true;
    trackGrowthEvent("listing_tools_ready", {
      path: window.location.pathname,
      visiblePhotoCount: getVisibleUploadedPhotoCount(),
    });
    maybePostDomCanaryPass();
    scheduleLimitFollowupReturnCheck();
  }

  function maybeTrackSignedOutToolsReady() {
    if (signedOutToolsReadyTracked || isAuthenticated || !signInBtn) return;
    signedOutToolsReadyTracked = true;
    trackGrowthEvent("signed_out_tools_ready", {
      path: window.location.pathname,
      visiblePhotoCount: getVisibleUploadedPhotoCount(),
    });
  }

  function isDomCanaryEnabled() {
    return Boolean(
      DOM_CANARY_CONFIG?.enabled &&
        DOM_CANARY_CONFIG?.secret &&
        location.hostname === "www.vinted.nl" &&
        isCurrentDomCanaryRun(),
    );
  }

  function isCurrentDomCanaryRun() {
    const runId = String(DOM_CANARY_CONFIG?.runId || "").trim();
    if (!runId) return true;

    const params = new URLSearchParams(location.search);
    if (params.get("autolister_canary") === runId) return true;

    const refUrl = params.get("ref_url");
    if (!refUrl) return false;
    try {
      return (
        new URL(refUrl, location.origin).searchParams.get("autolister_canary") ===
        runId
      );
    } catch {
      return false;
    }
  }

  function isDomCanaryAuthPath(pathname = location.pathname) {
    return /\/member\/(?:signup|register)(?:\/|$)|\/member\/login|\/auth\//.test(
      pathname,
    );
  }

  function getDomCanaryPayload(status, result = {}) {
    const title = Boolean(document.querySelector(SELECTORS.title));
    const description = Boolean(document.querySelector(SELECTORS.description));
    const fileInput = Boolean(document.querySelector(SELECTORS.fileInput));
    const generateButton = Boolean(document.getElementById(BTN_ID));
    const signInButton = Boolean(document.getElementById(SIGN_IN_BTN_ID));
    const phoneButton = Boolean(document.getElementById(PHONE_BTN_ID));
    const titleLanguage = Boolean(
      document.getElementById(TITLE_LANGUAGE_SELECT_ID),
    );
    const descriptionLanguage = Boolean(
      document.getElementById(DESCRIPTION_LANGUAGE_SELECT_ID),
    );
    const tools = Boolean(document.querySelector(".quickvint-tools"));
    return {
      check: DOM_CANARY_CHECK,
      status,
      occurredAt: new Date().toISOString(),
      url: location.href,
      path: location.pathname,
      extensionVersion: chrome.runtime.getManifest().version || "",
      result: {
        ...result,
        dom: {
          title,
          description,
          fileInput,
          generateButton,
          signInButton,
          phoneButton,
          titleLanguage,
          descriptionLanguage,
          tools,
          titleText: document.title,
        },
      },
      selectors: {
        title: SELECTORS.title,
        description: SELECTORS.description,
        fileInput: SELECTORS.fileInput,
        generateButton: `#${BTN_ID}`,
        signInButton: `#${SIGN_IN_BTN_ID}`,
        phoneButton: `#${PHONE_BTN_ID}`,
        titleLanguage: `#${TITLE_LANGUAGE_SELECT_ID}`,
        descriptionLanguage: `#${DESCRIPTION_LANGUAGE_SELECT_ID}`,
        tools: ".quickvint-tools",
      },
    };
  }

  function postDomCanary(status, result = {}) {
    if (!isDomCanaryEnabled() || window.__quickvintDomCanaryReported) return;
    window.__quickvintDomCanaryReported = true;
    fetch(`${API_BASE}/api/dom-canary`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${DOM_CANARY_CONFIG.secret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(getDomCanaryPayload(status, result)),
    }).catch(() => {});
  }

  function maybePostDomCanaryPass() {
    if (!isDomCanaryEnabled()) return;
    if (window.__quickvintDomCanaryPassed) return;
    if (location.pathname !== "/items/new") return;
    if (!document.querySelector(SELECTORS.title)) return;
    if (!document.querySelector(SELECTORS.description)) return;
    if (!document.querySelector(SELECTORS.fileInput)) return;
    if (!document.getElementById(BTN_ID)) return;
    if (!document.getElementById(SIGN_IN_BTN_ID)) return;
    if (!document.getElementById(PHONE_BTN_ID)) return;
    if (!document.getElementById(TITLE_LANGUAGE_SELECT_ID)) return;
    if (!document.getElementById(DESCRIPTION_LANGUAGE_SELECT_ID)) return;
    if (!document.querySelector(".quickvint-tools")) return;
    window.__quickvintDomCanaryPassed = true;
    postDomCanary("passed", { injected: true });
  }

  function startDomCanaryWatchdog() {
    if (!isDomCanaryEnabled()) return;
    setTimeout(() => {
      if (!window.__quickvintDomCanaryPassed) {
        postDomCanary("failed", { reason: "injection_timeout" });
      }
    }, 45000);
  }

  function setNativeInputValue(input, value) {
    const prototype = input instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(
      prototype,
      "value",
    )?.set;
    if (setter) setter.call(input, value);
    else input.value = value;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function clickCanaryTarget(selector) {
    const el = document.querySelector(selector);
    if (!el) return false;
    el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    return true;
  }

  function submitDomCanaryAuthForm() {
    const emailInput = document.querySelector(
      'input[name="email"], input[name="username"]',
    );
    const passwordInput = document.querySelector('input[name="password"]');
    const loginInput = document.querySelector('input[name="login"]');
    if (!emailInput || !passwordInput) return false;

    if (loginInput && DOM_CANARY_CONFIG.username) {
      setNativeInputValue(loginInput, DOM_CANARY_CONFIG.username);
    }
    setNativeInputValue(emailInput, DOM_CANARY_CONFIG.email);
    setNativeInputValue(passwordInput, DOM_CANARY_CONFIG.password);

    const termsInput = document.querySelector('input[name="agreeRules"]');
    if (termsInput && !termsInput.checked) {
      clickCanaryTarget('[data-testid="terms-and-conditions-checkbox--input"]') ||
        clickCanaryTarget('[data-testid="terms-and-conditions-checkbox"]') ||
        termsInput.click();
    }

    const submit = [...document.querySelectorAll("button")].find((button) =>
      /Verder|Inloggen|Log in|Continue|Sign up|Registreren/i.test(
        button.innerText || "",
      ),
    );
    submit?.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true }),
    );
    return Boolean(submit);
  }

  function maybeRecoverDomCanaryLogin() {
    if (!isDomCanaryEnabled()) return;
    if (/session has been blocked|unusual or automated activity/i.test(document.body?.innerText || "")) {
      postDomCanary("failed", { reason: "vinted_session_blocked" });
      return;
    }
    if (!DOM_CANARY_CONFIG.email || !DOM_CANARY_CONFIG.password) return;
    if (!isDomCanaryAuthPath()) {
      return;
    }
    if (window.__quickvintDomCanaryLoginAttempted) return;
    window.__quickvintDomCanaryLoginAttempted = true;

    setTimeout(() => {
      const mode = DOM_CANARY_CONFIG.mode === "signup" ? "signup" : "login";
      if (mode === "login") {
        clickCanaryTarget('[data-testid="auth-select-type--register-switch"]');
        setTimeout(() => {
          clickCanaryTarget('[data-testid="auth-select-type--login-email"]') ||
            clickCanaryTarget('[data-testid="auth-select-type--register-email"]');
          setTimeout(() => {
            if (!submitDomCanaryAuthForm()) {
              postDomCanary("failed", { reason: "auth_recovery_form_missing" });
            } else {
              setTimeout(() => {
                if (
                  isDomCanaryAuthPath()
                ) {
                  postDomCanary("failed", {
                    reason: "auth_recovery_still_required",
                  });
                }
              }, 7000);
            }
          }, 1200);
        }, 1200);
      } else {
        clickCanaryTarget('[data-testid="auth-select-type--register-email"]');
        setTimeout(() => {
          if (!submitDomCanaryAuthForm()) {
            postDomCanary("failed", { reason: "auth_signup_form_missing" });
          } else {
            setTimeout(() => {
              if (
                isDomCanaryAuthPath()
              ) {
                postDomCanary("failed", {
                  reason: "auth_signup_still_required",
                });
              }
            }, 7000);
          }
        }, 1200);
      }
    }, 1200);
  }

  function setButtonSuccessState() {
    if (!generateBtn) return;
    const label = generateBtn.querySelector(".label");
    const icon = generateBtn.querySelector(".icon");
    if (!label || !icon) return;

    generateBtn.classList.remove("is-loading");
    icon.style.display = "none";
    label.textContent = "✅ Done";

    setTimeout(() => {
      isBusy = false;
      updateButtonUI();
    }, 2000);
  }

  function removeDescriptionApplyPrompt() {
    if (activeDescriptionApplyPromptCleanup) {
      activeDescriptionApplyPromptCleanup("cancel");
      return;
    }
    document.getElementById(DESCRIPTION_APPLY_PROMPT_ID)?.remove();
    activeFloatingPromptType = null;
  }

  function setDescriptionValue(descInput, value) {
    setListingFieldValue(descInput, value);
  }

  function positionDescriptionApplyPrompt(prompt, descInput) {
    positionAnchoredFloatingCard(prompt, descInput, 320);
  }

  function showFloatingPrompt({
    type,
    anchorInput,
    title,
    copy = "",
    actions = [],
    onAction = null,
  }) {
    removeDescriptionApplyPrompt();

    return new Promise((resolve) => {
      const prompt = document.createElement("div");
      prompt.id = DESCRIPTION_APPLY_PROMPT_ID;
      activeFloatingPromptType = type;
      prompt.innerHTML = `
        <div class="quickvint-apply-title">${escapeHtml(title)}</div>
        ${copy ? `<div class="quickvint-apply-copy">${escapeHtml(copy)}</div>` : ""}
        <div class="quickvint-apply-actions">
          ${actions
            .map(
              (action, index) => `
                <button
                  type="button"
                  class="quickvint-apply-${escapeHtml(action.choice)}${action.primary ? " quickvint-apply-add" : ""}${action.fullWidth ? " quickvint-apply-settings" : ""}"
                  data-quickvint-prompt-action="${index}"
                >${escapeHtml(action.label)}</button>
              `,
            )
            .join("")}
        </div>
      `;

      document.body.appendChild(prompt);
      positionDescriptionApplyPrompt(prompt, anchorInput);

      const onReposition = () => positionDescriptionApplyPrompt(prompt, anchorInput);
      window.addEventListener("resize", onReposition);
      window.addEventListener("scroll", onReposition, true);

      function finish(choice) {
        window.removeEventListener("resize", onReposition);
        window.removeEventListener("scroll", onReposition, true);
        prompt.remove();
        activeDescriptionApplyPromptCleanup = null;
        activeFloatingPromptType = null;
        resolve(choice);
      }

      activeDescriptionApplyPromptCleanup = finish;

      prompt.querySelectorAll("[data-quickvint-prompt-action]").forEach((button) => {
        button.addEventListener("click", async (event) => {
          const index = Number(event.currentTarget.dataset.quickvintPromptAction);
          const action = actions[index];
          if (!action) return;
          if (typeof onAction === "function") {
            const result = await onAction(action.choice, finish, event);
            if (result === false) return;
          }
          finish(action.choice);
        });
      });
    });
  }

  function getDescriptionApplyChoice(descInput) {
    const titleInput = document.querySelector(SELECTORS.title);
    if (
      !(titleInput?.value || "").trim() &&
      !(descInput.value || "").trim()
    ) {
      return Promise.resolve("replace");
    }

    return showFloatingPrompt({
      type: "description_apply",
      anchorInput: descInput,
      title: "How should we handle your current text?",
      actions: [
        { choice: "replace", label: "Replace existing text", primary: true },
        { choice: "review", label: "Review suggestions" },
        { choice: "cancel", label: "Cancel" },
      ],
    });
  }

  function applyGeneratedDescription(descInput, generatedDescription) {
    setDescriptionValue(descInput, generatedDescription);
  }

  function normalizeTrackedOutputText(value) {
    return String(value || "").replace(/\r\n/g, "\n");
  }

  function createOutputTrackingId() {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
    return `out_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  }

  function startGenerationOutputEditTracking({ generationAttemptId, generationOwnerId, requestId, mode,
    photoCount, titleLanguageCode, descriptionLanguageCode, descriptionApplyChoice,
    generatedTitle, generatedDescription, initiallyApplied = [] }) {
    activeGenerationOutputEditCleanup?.("new_generation");
    if (!generationOwnerId || !generationAttemptId) return;
    const pathname = window.location.pathname;
    const baseline = { title: normalizeTrackedOutputText(generatedTitle), description: normalizeTrackedOutputText(generatedDescription) };
    const current = { ...baseline };
    const emitted = { ...baseline };
    const enabled = new Set(initiallyApplied);
    const counts = { title: 0, description: 0 };
    const started = Date.now();
    const outputTrackingId = createOutputTrackingId();
    let lastSummary = started, firstEdit = null, lastEdit = started, sequence = 0, timer;
    let closed = false;

    let expiry, reportedExposure = false;
    function observeForm() {
      if (closed || reportedExposure || document.visibilityState !== "visible" ||
          window.location.pathname !== pathname) return;
      const ready = [...enabled].filter(field => {
        const node = document.querySelector(SELECTORS[field]);
        return node && !node.matches(":disabled") && !node.readOnly && node.getClientRects().length &&
          (!node.checkVisibility || node.checkVisibility({ visibilityProperty: true })) &&
          normalizeTrackedOutputText(node.value) === current[field];
      });
      if (ready.length && !expiry)
        expiry = setTimeout(() => cleanup("expired"), GENERATION_OUTPUT_EDIT_TRACKING_TTL_MS);
      if (ready.length === 2 && requestId) {
        reportedExposure = true;
        trackGrowthEvent("generation_output_visible", {
          generationAttemptId, generationRequestId: requestId, mode, titleLanguageCode, descriptionLanguageCode,
        }, generationOwnerId);
      }
    }

    function summary(reason, terminal = false) {
      if (firstEdit === null || sequence >= GENERATION_OUTPUT_EDIT_MAX_SUMMARIES) return;
      // Leave a slot for the last observed state, including an undo after an earlier snapshot.
      if (!terminal && sequence >= GENERATION_OUTPUT_EDIT_MAX_SUMMARIES - 1) return;
      if (current.title === emitted.title && current.description === emitted.description) return;
      const now = Date.now();
      const titleChanged = current.title !== baseline.title;
      const descriptionChanged = current.description !== baseline.description;
      const changedFields = ["title", "description"].filter(f => current[f] !== baseline[f]).join(",");
      const changedText = {};
      // A complete undo needs only flags. Never include an unaccepted suggestion or original listing text.
      if (changedFields) {
        for (const field of enabled) {
          const name = field === "title" ? "Title" : "Description";
          changedText["generated" + name] = baseline[field];
          changedText["final" + name] = current[field];
        }
      }
      sequence++;
      trackGrowthEvent("generation_output_edited", {
        generationAttemptId, outputTrackingId, mode, photoCount, titleLanguageCode, descriptionLanguageCode,
        descriptionApplyChoice, editSequence: sequence, editSummarySequence: sequence,
        editSnapshotReason: reason, editSummaryReason: reason, editDelayMs: now - started,
        msSincePreviousEditSnapshot: now - lastSummary, editStartedDelayMs: firstEdit - started,
        editDurationMs: now - firstEdit, editIdleMs: now - lastEdit,
        titleChanged, descriptionChanged, changedFields,
        titleChangedSincePrevious: current.title !== emitted.title,
        descriptionChangedSincePrevious: current.description !== emitted.description,
        titleLengthDelta: current.title.length - baseline.title.length,
        descriptionLengthDelta: current.description.length - baseline.description.length,
        titleEditEventCount: counts.title, descriptionEditEventCount: counts.description,
        editEventCount: counts.title + counts.description, summaryLimit: GENERATION_OUTPUT_EDIT_MAX_SUMMARIES,
        ...changedText,
      }, generationOwnerId);
      Object.assign(emitted, current);
      counts.title = counts.description = 0;
      firstEdit = null;
      lastSummary = now;
    }

    function record(field, value) {
      if (current[field] === value) return;
      current[field] = value;
      counts[field]++;
      lastEdit = Date.now();
      firstEdit ??= lastEdit;
      clearTimeout(timer);
      timer = setTimeout(() => summary("idle"), GENERATION_OUTPUT_EDIT_SUMMARY_IDLE_MS);
    }
    function onFieldEvent(event) {
      if (window.location.pathname !== pathname) return cleanup("route_changed");
      if (!event.isTrusted) return;
      const field = [...enabled].find(f => event.target.matches?.(SELECTORS[f]));
      if (!field) return;
      // Capture only the interacted field. A rerender can replace the input before we emit.
      if (event.type !== "focusout") record(field, normalizeTrackedOutputText(event.target.value));
      if (event.type === "focusout") summary("focusout");
    }
    function onHidden() { if (document.visibilityState === "hidden") summary("hidden"); else observeForm(); }
    function onSubmit(event) {
      if (event.target.contains?.(document.querySelector(SELECTORS.title)) ||
          event.target.contains?.(document.querySelector(SELECTORS.description))) summary("submit", true);
    }
    function onPageHide() { cleanup("pagehide"); }
    function cleanup(reason) {
      if (closed) return;
      closed = true;
      clearTimeout(timer);
      clearTimeout(expiry);
      if (reason !== "account_changed") summary(reason, true);
      for (const type of ["input", "change", "focusout"]) document.removeEventListener(type, onFieldEvent, true);
      document.removeEventListener("submit", onSubmit, true);
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("pagehide", onPageHide);
      if (activeGenerationOutputEditCleanup === cleanup) activeGenerationOutputEditCleanup = null;
    }
    for (const type of ["input", "change", "focusout"]) document.addEventListener(type, onFieldEvent, true);
    document.addEventListener("submit", onSubmit, true);
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("pagehide", onPageHide);
    observeForm();
    activeGenerationOutputEditCleanup = cleanup;
    const trackAppliedField = (field, applied) => {
      if (closed) return;
      if (applied) { enabled.add(field); observeForm(); }
      else {
        enabled.delete(field);
        record(field, baseline[field]);
      }
    };
    trackAppliedField.sellerChangedDescription = (node) => {
      if (!closed && enabled.has("description") && window.location.pathname === pathname &&
          node === document.querySelector(SELECTORS.description)) record("description", normalizeTrackedOutputText(node.value));
    };
    return trackAppliedField;
  }

  function getPromptAnchorInput() {
    return (
      document.querySelector(SELECTORS.description) ||
      document.querySelector(SELECTORS.title)
    );
  }

  function isPromptBlockingModalOpen() {
    return Boolean(
      document.getElementById(MODAL_ID) ||
        document.getElementById(BATCH_MODAL_ID),
    );
  }

  async function maybeShowPendingGenerationOffer() {
    const offer = pendingGenerationOffer;
    if (!offer || activeFloatingPromptType || isPromptBlockingModalOpen()) return false;
    if (await isOfferLocallyDismissed(offer)) {
      pendingGenerationOffer = null;
      return false;
    }

    const anchorInput = getPromptAnchorInput();
    if (!anchorInput) return false;

    const choice = await showFloatingPrompt({
      type: "generation_offer",
      anchorInput,
      title: offer.title || "Forgot the label photo?",
      copy:
        offer.body ||
        "Label photos help create better descriptions.",
      actions: [
        {
          choice: "claim",
          label: offer.cta || "🎁 Claim 1 free generation",
          primary: true,
        },
        { choice: "dismiss", label: "No thanks" },
      ],
      onAction: async (choice, finish, event) => {
        if (choice !== "claim") return true;
        const actionButton = event.currentTarget;
        const previousLabel = actionButton.textContent;
        actionButton.disabled = true;
        actionButton.textContent = "Adding...";
        try {
          const payload = await claimGenerationOffer(offer);
          pendingGenerationOffer = null;
          const { userProfile = {} } = await chrome.storage.local.get("userProfile");
          await chrome.storage.local.set({
            userProfile: { ...userProfile, pack_credits: payload.packCredits },
          });
          trackGrowthEvent("generation_offer_claimed", {
            campaignKey: offer.campaignKey,
            offerCode: offer.offerCode,
          });
          showToast("1 free generation added.", "success");
          finish("claim");
        } catch (err) {
          actionButton.disabled = false;
          actionButton.textContent = previousLabel;
          showToast(err.message || "Could not add this free generation.", "error");
        }
        return false;
      },
    });

    if (choice === "dismiss") {
      await dismissOfferLocally(offer);
      dismissGenerationOffer(offer).catch(() => {});
      pendingGenerationOffer = null;
      trackGrowthEvent("generation_offer_dismissed", {
        campaignKey: offer.campaignKey,
        offerCode: offer.offerCode,
      });
    }

    setTimeout(() => {
      maybeShowPendingLimitFollowupOffer();
    }, 0);

    return true;
  }

  function positionLimitFollowupOfferModal(modal, anchorInput) {
    positionAnchoredFloatingCard(modal, anchorInput, 410);
  }

  function showLimitFollowupOfferModal(offer, anchorInput, copy) {
    document.getElementById(LIMIT_FOLLOWUP_MODAL_ID)?.remove();
    removeDescriptionApplyPrompt();

    const couponCode = offer.couponCode ?? "LISTFASTER20";
    const modalCopy = copy || LIMIT_FOLLOWUP_COPY.en;
    const discountLabel =
      modalCopy.discount || offer.discountLabel || LIMIT_FOLLOWUP_COPY.en.discount;
    const logoUrl = chrome.runtime.getURL("icons/arch48.png");

    return new Promise((resolve) => {
      const modal = document.createElement("div");
      modal.id = LIMIT_FOLLOWUP_MODAL_ID;
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.setAttribute("aria-labelledby", "quickvint-limit-title");
      activeFloatingPromptType = "limit_followup_offer";
      modal.innerHTML = `
        <div class="quickvint-limit-card">
          <div class="quickvint-limit-body">
            <div class="quickvint-limit-brand">
              <div class="quickvint-limit-brand-main">
                <img class="quickvint-limit-logo" src="${escapeHtml(logoUrl)}" alt="" />
                <div>
                  <div class="quickvint-limit-brand-name">AutoLister AI</div>
                  <div class="quickvint-limit-brand-sub">${escapeHtml(modalCopy.brandSub)}</div>
                </div>
              </div>
              <button type="button" class="quickvint-limit-close" aria-label="${escapeHtml(modalCopy.close)}">&times;</button>
            </div>
            <div class="quickvint-limit-top">
              <span class="quickvint-limit-kicker">${escapeHtml(modalCopy.kicker)}</span>
            </div>
            <h2 class="quickvint-limit-title" id="quickvint-limit-title">${escapeHtml(modalCopy.title)}</h2>
            <p class="quickvint-limit-copy">${escapeHtml(modalCopy.body)}</p>
            <div class="quickvint-limit-offer" aria-label="${escapeHtml(discountLabel)}">
              <div>
                <div class="quickvint-limit-offer-main">${escapeHtml(discountLabel)}</div>
                <div class="quickvint-limit-offer-sub">${escapeHtml(modalCopy.offerSub)}</div>
              </div>
              ${
                couponCode
                  ? `<button type="button" class="quickvint-limit-code" aria-label="${escapeHtml(modalCopy.copyCoupon)} ${escapeHtml(couponCode)}">${escapeHtml(couponCode)}</button>`
                  : ""
              }
            </div>
            <ul class="quickvint-limit-points">
              <li><span class="quickvint-limit-check">✓</span><span>${escapeHtml(modalCopy.noAccount)}</span></li>
              <li><span class="quickvint-limit-check">✓</span><span>${escapeHtml(modalCopy.stripe)}</span></li>
            </ul>
            <div class="quickvint-limit-actions">
              <button type="button" class="quickvint-limit-primary">${escapeHtml(modalCopy.primary)}</button>
              <button type="button" class="quickvint-limit-secondary">${escapeHtml(modalCopy.secondary)}</button>
            </div>
            <button type="button" class="quickvint-limit-feedback">${escapeHtml(modalCopy.feedback)}</button>
          </div>
        </div>
      `;

      function finish(choice, extra = {}) {
        window.removeEventListener("resize", onReposition);
        window.removeEventListener("scroll", onReposition, true);
        modal.remove();
        activeFloatingPromptType = null;
        activeLimitFollowupOfferCleanup = null;
        resolve({ choice, ...extra });
      }

      const onReposition = () => positionLimitFollowupOfferModal(modal, anchorInput);
      window.addEventListener("resize", onReposition);
      window.addEventListener("scroll", onReposition, true);
      activeLimitFollowupOfferCleanup = finish;
      modal
        .querySelector(".quickvint-limit-close")
        ?.addEventListener("click", () => finish("dismiss"));
      modal
        .querySelector(".quickvint-limit-secondary")
        ?.addEventListener("click", () => finish("dismiss"));
      modal
        .querySelector(".quickvint-limit-primary")
        ?.addEventListener("click", () => {
          const checkoutWindow = offer.checkoutType
            ? window.open("about:blank", "_blank")
            : null;
          finish(offer.checkoutType ? "checkout" : "open", { checkoutWindow });
        });
      modal
        .querySelector(".quickvint-limit-feedback")
        ?.addEventListener("click", () => finish("feedback"));
      modal
        .querySelector(".quickvint-limit-code")
        ?.addEventListener("click", async (event) => {
          const button = event.currentTarget;
          const previousText = button.textContent;
          try {
            await navigator.clipboard?.writeText(couponCode);
            button.textContent = modalCopy.copied;
            trackGrowthEvent("limit_followup_coupon_copied", {
              campaignKey: offer.campaignKey,
              couponCode,
            });
            setTimeout(() => {
              if (document.body.contains(button)) button.textContent = previousText;
            }, 1600);
          } catch (error) {
            button.textContent = couponCode;
          }
        });

      document.body.appendChild(modal);
      positionLimitFollowupOfferModal(modal, anchorInput);
      modal.querySelector(".quickvint-limit-primary")?.focus();
    });
  }

  async function maybeShowPendingLimitFollowupOffer({
    allowDuringDraft = false,
    reason = "auto",
  } = {}) {
    const offer = pendingLimitFollowupOffer;
    if (!offer) return false;
    if (document.visibilityState === "hidden") {
      return false;
    }
    if (activeFloatingPromptType || isPromptBlockingModalOpen()) {
      return false;
    }
    if (await isOfferLocallyDismissed(offer)) {
      pendingLimitFollowupOffer = null;
      return false;
    }
    if (await wasOfferShownRecently(offer)) {
      return false;
    }

    const anchorInput = getPromptAnchorInput();
    if (!anchorInput) {
      return false;
    }
    if (!allowDuringDraft && isListingDraftInProgress()) {
      return false;
    }

    const languageContext = await resolvePreferredUiLanguageContext(offer.copyKey);
    await markOfferShownLocally(offer);
    trackGrowthEvent("limit_followup_offer_shown", {
      campaignKey: offer.campaignKey,
      couponCode: offer.couponCode,
      limitHitAt: offer.limitHitAt,
      reason,
      languageCode: languageContext.languageCode,
      languageSource: languageContext.languageSource,
      hasExplicitLanguagePreference:
        languageContext.hasExplicitLanguagePreference,
    });

    const result = await showLimitFollowupOfferModal(
      offer,
      anchorInput,
      languageContext.copy,
    );
    const choice = result?.choice || result;

    if (choice === "feedback") {
      await dismissOfferLocally(offer);
      pendingLimitFollowupOffer = null;
      trackGrowthEvent("limit_followup_offer_feedback_click", {
        campaignKey: offer.campaignKey,
        couponCode: offer.couponCode,
        limitHitAt: offer.limitHitAt,
      });
      openReportModal({
        source: "limit_followup_offer",
        category: "idea",
        placeholder: languageContext.copy.feedbackPlaceholder,
      });
    }

    if (choice === "open") {
      await dismissOfferLocally(offer);
      pendingLimitFollowupOffer = null;
      trackGrowthEvent("limit_followup_offer_click", {
        campaignKey: offer.campaignKey,
        couponCode: offer.couponCode,
        limitHitAt: offer.limitHitAt,
      });
      window.open(offer.pricingUrl, "_blank", "noopener,noreferrer");
    }

    if (choice === "checkout") {
      await dismissOfferLocally(offer);
      pendingLimitFollowupOffer = null;
      trackGrowthEvent("checkout_start", {
        source: "extension_limit_followup_offer",
        tier: offer.tier,
        checkoutType: offer.checkoutType,
        campaignKey: offer.campaignKey,
      });
      try {
        const checkoutUrl = await createCheckoutForPaywall(
          offer,
          "extension_limit_followup_offer",
        );
        trackGrowthEvent("checkout_opened", {
          source: "extension_limit_followup_offer",
          tier: offer.tier,
          checkoutType: offer.checkoutType,
          campaignKey: offer.campaignKey,
        });
        if (result?.checkoutWindow) {
          result.checkoutWindow.location.href = checkoutUrl;
        } else {
          window.open(checkoutUrl, "_blank", "noopener,noreferrer");
        }
      } catch (error) {
        result?.checkoutWindow?.close?.();
        trackGrowthEvent("checkout_failed", {
          source: "extension_limit_followup_offer",
          tier: offer.tier,
          checkoutType: offer.checkoutType,
          campaignKey: offer.campaignKey,
          reason: error.reason || null,
          status: error.status || null,
          message: error.message || "Unable to open the payment page.",
        });
        showToast(
          error.message || "Unable to open the payment page. Please try again.",
          "error",
        );
      }
    }

    if (choice === "dismiss") {
      await dismissOfferLocally(offer);
      pendingLimitFollowupOffer = null;
      trackGrowthEvent("limit_followup_offer_dismissed", {
        campaignKey: offer.campaignKey,
        couponCode: offer.couponCode,
        limitHitAt: offer.limitHitAt,
      });
    }

    return true;
  }

  function isListingDraftInProgress() {
    const titleInput = document.querySelector(SELECTORS.title);
    const descriptionInput = document.querySelector(SELECTORS.description);
    return Boolean(
      titleInput?.value?.trim() ||
        descriptionInput?.value?.trim() ||
        getVisibleUploadedPhotoCount() > 0,
    );
  }

  function maybeShowPendingPrompts(options = {}) {
    maybeShowPendingGenerationOffer().then((shown) => {
      if (!shown) {
        maybeShowPendingLimitFollowupOffer(options);
      }
    });
  }

  async function maybeFetchAndShowLimitFollowupOffer({
    force = false,
    allowDuringDraft = false,
    reason = "auto",
    onlyCopyKey = null,
  } = {}) {
    if (!isAuthenticated || !generateBtn) return;

    try {
      const copyKeysToCheck = onlyCopyKey
        ? [onlyCopyKey]
        : [STARTER_DAILY_LIMIT_OFFER_COPY_KEY, FREE_LIMIT_OFFER_COPY_KEY];

      const { userProfile = null } = await chrome.storage.local.get("userProfile");
      let usageSnapshot = null;
      const getUsageForOfferCheck = async () => {
        if (!usageSnapshot) {
          usageSnapshot = await getCurrentUserUsageSnapshot();
        }
        return usageSnapshot;
      };

      for (const copyKey of copyKeysToCheck) {
        const checkedKey = `return:${copyKey}`;
        if (!force && limitFollowupOfferChecked.has(checkedKey)) continue;
        if (!force) limitFollowupOfferChecked.add(checkedKey);

        const campaignKey = getOfferCampaignKey(copyKey);
        const localOfferKey = { campaignKey };
        if (await isOfferLocallyDismissed(localOfferKey)) continue;
        if (await wasOfferShownRecently(localOfferKey)) continue;

        let source = "local_free_limit_profile";
        let eligible = false;
        if (copyKey === STARTER_DAILY_LIMIT_OFFER_COPY_KEY) {
          const usage = await getUsageForOfferCheck();
          eligible = hasLocalStarterDailyLimitReached(userProfile, usage);
          source = "local_starter_daily_usage";
        } else {
          if (!(await hasLimitPaywallBeenSeenLocally(copyKey))) continue;
          const usage = await getUsageForOfferCheck();
          eligible = hasLocalFreeLimitReached(userProfile, usage);
          source = "local_free_limit_after_paywall";
        }

        if (!eligible) continue;
        if (!allowDuringDraft && isListingDraftInProgress()) continue;

        const offer = {
          campaignKey,
          copyKey,
          couponCode:
            copyKey === STARTER_DAILY_LIMIT_OFFER_COPY_KEY
              ? ""
              : LIMIT_FOLLOWUP_COUPON_CODE,
          discountLabel:
            copyKey === STARTER_DAILY_LIMIT_OFFER_COPY_KEY
              ? "Pro: 250 credits/month"
              : LIMIT_FOLLOWUP_COPY.en.discount,
          pricingUrl: await getPricingUrl(),
          limitHitAt: new Date().toISOString(),
          ...(copyKey === STARTER_DAILY_LIMIT_OFFER_COPY_KEY
            ? {
                tier: "pro",
                checkoutType: "subscription",
              }
            : {}),
        };

        if (await isOfferLocallyDismissed(offer)) continue;
        if (await wasOfferShownRecently(offer)) continue;

        pendingLimitFollowupOffer = offer;
        maybeShowPendingPrompts({ allowDuringDraft, reason });
        trackGrowthEvent("limit_followup_offer_loaded", {
          reason,
          campaignKey: offer.campaignKey,
          source,
        });
        return;
      }
    } catch (error) {
      console.debug("AutoLister AI: limit follow-up offer skipped", error);
    }
  }

  async function queueGenerationOffers(offers = []) {
    const offer = Array.isArray(offers) ? offers[0] : null;
    if (!offer?.id || !offer?.campaignKey) return false;
    if (await isOfferLocallyDismissed(offer)) return false;
    pendingGenerationOffer = offer;
    maybeShowPendingPrompts();
    return true;
  }

  // --- CORE LOGIC & EVENT HANDLERS ---

  // --- PHONE UPLOAD LOGIC ---

  function generateSessionId() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const value = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
    return `${value.slice(0, 8)}-${value.slice(8, 12)}-${value.slice(12, 16)}-${value.slice(16, 20)}-${value.slice(20)}`;
  }

  async function openPhoneUploadSession(sessionId, mode) {
    if (guestListing() && !guestDraftUsed) {
      const response = await sendMessage({
        type: "PROXY_FETCH",
        url: `${PHONE_UPLOAD_API}?action=guest-open&v=2&sessionId=${encodeURIComponent(sessionId)}&mode=${mode}`,
        options: {
          method:"POST", credentials:"omit", cache:"no-store", redirect:"error",
          headers:{"Content-Type":"application/json"}, body:"{}",
        },
      });
      if (response?.status === 429 && response.data?.used === true)
        throw Object.assign(new Error("guestLimit"), {used:true});
      if (!response?.ok || response.data?.sessionId !== sessionId || response.data?.v !== 2)
        throw new Error(listingText("Could not start phone upload. Try again."));
      return;
    }
    const { access_token } = await sendMessage({ type: "GET_ACCESS_TOKEN" });
    if (!access_token) throw new Error(listingText("Sign in again to start phone upload."));
    const response = await sendMessage({
      type: "PROXY_FETCH",
      url: `${PHONE_UPLOAD_API}?action=open&v=2&sessionId=${encodeURIComponent(sessionId)}&mode=${mode}`,
      options: {
        method: "POST",
        headers: { Authorization: `Bearer ${access_token}`,
          ...(mode === "batch" && {"x-autolister-batch-access":"preview-v1"}) },
      },
    });
    if (!response?.ok) {
      throw Object.assign(new Error(response?.data?.error || listingText("Could not start phone upload. Try again.")), {
        code: response?.data?.code,
      });
    }
  }

  function createLocalQrDataUrl(uploadUrl) {
    const code = qrcode(0, "M");
    code.addData(uploadUrl, "Byte");
    code.make();
    return code.createDataURL(5, 10);
  }

  async function createModal(sessionId) {
    const modal = document.createElement("div");
    modal.id = MODAL_ID;
    modal.dataset.sessionId = sessionId;

    const uploadUrl = `${PHONE_UPLOAD_PAGE}?s=${sessionId}&v=2`;
    const qrDataUrl = createLocalQrDataUrl(uploadUrl);

    // Get saved language preferences. Fall back to the legacy single language setting.
    const languageStorage = await chrome.storage.local.get([
      "selectedLanguage",
      "selectedTitleLanguage",
      "selectedDescriptionLanguage",
    ]);
    const languagePreferences =
      resolveListingLanguagePreferences(languageStorage);
    const selectedModalTitleLanguage = languagePreferences.titleLanguageCode;
    const selectedModalDescriptionLanguage =
      languagePreferences.descriptionLanguageCode;

    const selectedTitleLanguageOption =
      LANGUAGE_OPTIONS.find((lang) => lang.code === selectedModalTitleLanguage) ||
      LANGUAGE_OPTIONS[0];
    const selectedDescriptionLanguageOption =
      LANGUAGE_OPTIONS.find(
        (lang) => lang.code === selectedModalDescriptionLanguage,
      ) ||
      LANGUAGE_OPTIONS[0];

    const buildOptionsHTML = (selectedCode) =>
      LANGUAGE_OPTIONS
      .map(
        (lang) =>
          `<option value="${lang.code}" ${
            lang.code === selectedCode ? "selected" : ""
          }>${lang.name}</option>`,
      )
      .join("");

    modal.innerHTML = `
      <div class="modal-content">
        <button class="close-x" aria-label="${escapeHtml(listingText("Close"))}">&times;</button>
        <div class="modal-header">
          <h3>${listingText("📱 Upload from Phone")}</h3>
        </div>
        <p class="subtitle">${listingText("Scan with your camera app")}</p>
        <div class="qr-container">
          <img id="qr-code" data-upload-url="${uploadUrl}" src="${qrDataUrl}" alt="QR Code" />
        </div>
        <p class="instruction">${listingText("Expires after 1 hour idle.")}</p>
        <div class="phone-previews" aria-live="polite">
          <div class="preview-header">
            <span>${listingText("Photos")}</span>
            <span class="preview-extra"></span>
          </div>
          <div class="preview-grid">
            <span class="preview-empty">
              <span class="preview-pulse"></span>
              <span>${listingText("Waiting for photos")}<span class="waiting-dots" aria-hidden="true"><span>.</span><span>.</span><span>.</span></span></span>
            </span>
          </div>
        </div>
        <div class="language-selector">
          <div class="language-select-wrapper">
            <span class="language-select-label">${listingText("Title")}</span>
            <img
              class="modal-flag-icon modal-title-flag-icon"
              src="https://flagcdn.com/w40/${selectedTitleLanguageOption.flag}.png"
              alt="${selectedTitleLanguageOption.flagAlt}"
            />
            <select class="language-select" id="modal-title-language-select" aria-label="${escapeHtml(listingText("Title language"))}">
              ${buildOptionsHTML(selectedTitleLanguageOption.code)}
            </select>
          </div>
          <div class="language-select-wrapper">
            <span class="language-select-label">${listingText("Description")}</span>
            <img
              class="modal-flag-icon modal-description-flag-icon"
              src="https://flagcdn.com/w40/${selectedDescriptionLanguageOption.flag}.png"
              alt="${selectedDescriptionLanguageOption.flagAlt}"
            />
            <select class="language-select" id="modal-description-language-select" aria-label="${escapeHtml(listingText("Description language"))}">
              ${buildOptionsHTML(selectedDescriptionLanguageOption.code)}
            </select>
          </div>
        </div>
        <div role="status" class="status waiting">${listingText("Waiting for photos from your phone...")}</div>
        <div id="quickvint-phone-model" class="al-listing-tools"></div>
        <div class="modal-buttons">
          <button class="close-btn">${listingText("Close")}</button>
          <button class="generate-btn quickvint-generation-action">
            <span class="icon" style="width: 14px; height: 14px; display: inline-block;">${WAND_ICON_SVG}</span>
            ${mirageLoaderSvg("quickvint-mirage-phone")}
            <span class="label">${listingText("Generate")}</span>
            <span class="al-gen-cost"></span>
          </button>
        </div>
      </div>
    `;

    if (!phoneScopeIsCurrent(sessionId)) return;
    if (guestListing()) {
      modal.dataset.guest = "";
      modal.querySelector(".generate-btn").disabled = true;
      modal.querySelector("h3").textContent = await phoneUploadTitle();
      if (!phoneScopeIsCurrent(sessionId)) return;
      modal.querySelector(".instruction").textContent = listingText("Expires in 15 minutes.");
    }
    document.body.appendChild(modal);
    const control = document.getElementById("quickvint-model-control");
    if (control) modal.querySelector("#quickvint-phone-model").append(control);
    syncBackOption();
    focusUploadDialog(modal);

    // Setup language selectors
    const setupModalLanguageSelect = (selector, flagSelector, storageKey) => {
      const languageSelect = modal.querySelector(selector);
      const languageFlag = modal.querySelector(flagSelector);
      if (!languageSelect) return;
      languageSelect.addEventListener("change", (e) => {
        const selectedOption = LANGUAGE_OPTIONS.find(
          (lang) => lang.code === e.target.value,
        );
        if (languageFlag && selectedOption) {
          languageFlag.src = `https://flagcdn.com/w40/${selectedOption.flag}.png`;
          languageFlag.alt = selectedOption.flagAlt;
        }
        chrome.storage.local.set({
          [storageKey]: e.target.value,
          [LANGUAGE_PREFERENCE_TOUCHED_KEY]: true,
        });
      });
    };
    setupModalLanguageSelect(
      "#modal-title-language-select",
      ".modal-title-flag-icon",
      "selectedTitleLanguage",
    );
    setupModalLanguageSelect(
      "#modal-description-language-select",
      ".modal-description-flag-icon",
      "selectedDescriptionLanguage",
    );

    // Close button handlers
    modal.querySelector(".close-x").addEventListener("click", requestCloseModal);
    modal.querySelector(".close-btn").addEventListener("click", requestCloseModal);
    modal.querySelector(".generate-btn").addEventListener("click", (event) => {
      handlePhoneUploadModalGenerate(event.currentTarget);
    });

    // Close when clicking outside modal (on backdrop)
    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        requestCloseModal();
      }
    });

    return modal;
  }

  let phoneMetadataCooldown = { sessionId: null, until: 0 };
  async function completePhoneUploadSession(sessionId, expectedCount, active) {
    if (!sessionId || expectedCount <= 0) return false;
    if (phoneMetadataCooldown.sessionId === sessionId && Date.now() < phoneMetadataCooldown.until) {
      throw new Error(listingText("Please wait a moment before retrying confirmation."));
    }
    const message = {
        type: "PROXY_FETCH",
        url: `${PHONE_UPLOAD_API}?action=complete&v=2&sessionId=${sessionId}&expectedCount=${expectedCount}`,
        options: {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            expectedCount,
            orders: Array.from({ length: expectedCount }, (_, order) => order),
          }),
        },
      };
    try {
      await globalThis.AutoListerPhoneRecovery.run({
        settling: true,
        active,
        request: ({ timeoutMs }) => sendMessage({ ...message, timeoutMs }),
        onRetry: () => showToast(listingText("Connection interrupted. Retrying…"), "info"),
        onRecovered: ({ attempts }) => trackGrowthEvent("phone_upload_metadata_recovered", { stage: "phone_complete", attempts }),
      });
    } catch (error) {
      phoneMetadataCooldown = { sessionId, until: error.retryAt || 0 };
      if (error.code !== "PHONE_OPERATION_CANCELLED" && ![400, 401, 403, 409, 410].includes(error.status)) trackGrowthEvent("phone_upload_transfer_error", {
        stage: "phone_complete", errorCode: error.code, statusCode: error.status, attempts: error.attempts, retryable: error.retryable,
      });
      throw error;
    }
    return true;
  }

  async function lockPhoneUploadSession() {
    const state = lastPhoneUploadState;
    const expectedCount = Number(state?.expectedCount || 0);
    if (!state?.sessionId || expectedCount <= 0) return false;
    if (state.complete === true) return true;

    await completePhoneUploadSession(state.sessionId, expectedCount, () => lastPhoneUploadState === state);

    state.complete = true;
    state.updatedAt = Date.now();
    markPhoneUploadCapturedReadyForGeneration();
    return true;
  }

  function setPhoneUploadModalActionsDisabled(disabled) {
    document
      .querySelectorAll(`#${MODAL_ID} .close-x, #${MODAL_ID} .close-btn, #${MODAL_ID} .generate-btn`)
      .forEach((button) => {
        button.disabled = disabled || (button.matches(".generate-btn") &&
          (modelPending || Boolean(button.closest("[data-guest]") && !getPhoneUploadCapturedReadyCount())));
      });
  }

  async function requestCloseModal() {
    const sessionId = document.getElementById(MODAL_ID)?.dataset.sessionId;
    if (isPhoneUploadGenerateInFlight || isPhoneUploadLockInFlight) {
      showToast(listingText("Finishing your photos. Wait a moment."), "info");
      return false;
    }
    const incompleteUpload = getIncompletePhoneUploadState();
    if (
      incompleteUpload &&
      !window.confirm(listingText("Stop receiving photos? Photos already added will stay."))
    ) {
      return false;
    }
    if (incompleteUpload) {
      closeModal({ cancelUpload: true });
      return true;
    }

    if (getPhoneUploadCapturedReadyCount() > 0) {
      isPhoneUploadLockInFlight = true;
      setPhoneUploadModalActionsDisabled(true);
      try {
        await lockPhoneUploadSession();
      } catch (error) {
        showToast(error?.message || listingText("Could not finish the phone upload."), "error");
        setPhoneUploadModalActionsDisabled(false);
        return false;
      } finally {
        isPhoneUploadLockInFlight = false;
      }
    }
    if (document.getElementById(MODAL_ID)?.dataset.sessionId === sessionId) closeModal();
    return true;
  }

  async function handlePhoneUploadModalGenerate(button) {
    const sessionId = button.closest("#" + MODAL_ID)?.dataset.sessionId;
    if (isPhoneUploadGenerateInFlight || !isPhoneUploadSessionActive(sessionId)) return;

    const hasPhoneUploadPhotos =
      downloadedFiles.size > 0 ||
      phoneUploadPreviewUrls.length > 0 ||
      getPhoneUploadVisibleAddedCount() > 0 ||
      Number(lastPhoneUploadState?.expectedCount || 0) > 0;
    if (!hasPhoneUploadPhotos) {
      showToast(listingText("Add photos first."), "info");
      return;
    }
    if (getIncompletePhoneUploadState()) {
      showToast(listingText("Still uploading. Wait a moment."), "info");
      return;
    }

    const restoreGenerateButton = setActionButtonLoading(button, listingText("Generating"));
    isPhoneUploadGenerateInFlight = true;
    syncBackOption();

    try {
      markPhoneUploadCapturedReadyForGeneration();
      trackGrowthEvent("phone_upload_generate_ready", {
        mode: "single",
        source: "modal",
        ...getPhoneUploadDebugContext(),
      });
      if (guestListing()) {
        await lockPhoneUploadSession();
        if (!isPhoneUploadSessionActive(sessionId)) return;
        closeModal({ generated:true });
        if (!guestDraftUsed && !isBusy) await runGuestDraft();
        return;
      }

      const descInputBeforeGenerate = document.querySelector(
        SELECTORS.description,
      );
      const descriptionApplyChoice = descInputBeforeGenerate
        ? await getDescriptionApplyChoice(descInputBeforeGenerate)
        : "replace";

      if (!isPhoneUploadSessionActive(sessionId)) return;
      if (descriptionApplyChoice === "cancel") {
        trackGrowthEvent("generate_cancelled", {
          reason: "description_apply_choice",
        });
        restoreGenerateButton();
        return;
      }

      await lockPhoneUploadSession();
      if (!isPhoneUploadSessionActive(sessionId)) return;

      await generateCurrentListing({
        descriptionApplyChoice,
        manageButtonState: true,
        showMeasurementAdvice: true,
      });
      if (document.getElementById(MODAL_ID)?.dataset.sessionId === sessionId) closeModal({ generated: true });
    } catch (err) {
      restoreGenerateButton();
    } finally {
      isPhoneUploadGenerateInFlight = false;
      syncBackOption();
    }
  }

  function closeModal({ cancelUpload = false, generated = false } = {}) {
    const modal = document.getElementById(MODAL_ID);
    const sessionId = modal?.dataset?.sessionId || activePhoneUploadSessionId;
    rememberPhoneUploadState(sessionId);
    if (!cancelUpload) {
      markPhoneUploadCapturedReadyForGeneration();
    }
    const keepSessionAlive =
      !cancelUpload &&
      !generated &&
      !guestListing() &&
      (Boolean(getIncompletePhoneUploadState()) ||
        hasReadyPhoneUploadCapturedFiles(sessionId) ||
        hasReadyPhoneUploadCapturedFilesPendingDomAttach(sessionId));
    if (modal) {
      restorePhotoOptions(modal);
      modal.remove();
    }
    // Generation may already have finished the session before the modal closes.
    if (!keepSessionAlive && (!generated || sessionId === activePhoneUploadSessionId)) {
      finishPhoneUploadSession(
        sessionId,
        cancelUpload ? "cancelled" : "completed",
      );
    }

    maybeShowPendingPrompts();
  }

  function hasReadyPhoneUploadCapturedFiles(sessionId) {
    if (!sessionId || activePhoneUploadSessionId !== sessionId) return false;
    const capturedUpload = getActiveCapturedPromptUpload();
    return Boolean(
      capturedUpload &&
        capturedUpload.source === "phone_upload_single" &&
        capturedUpload.serverComplete === true &&
        capturedUpload.currentSetTrusted !== false &&
        capturedUpload.files.length > 0,
    );
  }

  function hasReadyPhoneUploadCapturedFilesPendingDomAttach(sessionId) {
    if (!hasReadyPhoneUploadCapturedFiles(sessionId)) return false;
    const capturedUpload = getActiveCapturedPromptUpload();
    return capturedUpload.files.length > getVisibleUploadedPhotoCount();
  }

  function finishPhoneUploadSession(sessionId, reason = "completed") {
    invalidateCapturedPromptUploadGenerationUrls(
      sessionId,
      "phone_upload_session_finished",
    );

    if (singlePhoneUploadScope?.sessionId === sessionId) singlePhoneUploadScope = null;
    if (activePhoneUploadSessionId === sessionId) {
      activePhoneUploadSessionId = null;
    }
    if (lastPhoneUploadState?.sessionId === sessionId) {
      lastPhoneUploadState = null;
    }
    if (pollInterval) {
      clearInterval(pollInterval);
      pollInterval = null;
    }
    resetPhoneUploadTransientState();
    updateButtonUI();

    retirePhoneUploadSession(sessionId, reason);
  }

  function retirePhoneUploadSession(sessionId, reason) {
    if (sessionId && chrome.runtime?.id) {
      sendMessage({
        type: "PROXY_FETCH",
        url: `${PHONE_UPLOAD_API}?action=cleanup&v=2&reason=${reason}&sessionId=${sessionId}`,
        options: {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        },
      }).catch(() => {});
    }
  }

  function resetPhoneUploadTransientState() {
    downloadedFiles.clear();
    pendingPhoneFiles.clear();
    lastPhoneUploadBlockedTrackKey = null;
    lastPhoneUploadReadyTrackKey = null;
    isPhoneUploadPollInFlight = false;
    if (phoneUploadPreviewTimer) {
      clearTimeout(phoneUploadPreviewTimer);
      phoneUploadPreviewTimer = null;
    }
    phoneUploadPreviewUrls.forEach((url) => URL.revokeObjectURL(url));
    phoneUploadPreviewUrls = [];
    displayedPhoneUploadPreviewCount = 0;
  }

  async function onPhoneUploadClick(capacity) {
    if (!isAuthenticated && (!guestListing() || guestDraftUsed)) {
      showToast(listingText("Please sign in via the extension popup first."), "error");
      return;
    }

    const available = Math.max(0, Math.floor(Number(capacity.available || 0)));

    if (document.getElementById(MODAL_ID)) {
      closeModal();
    }

    const incompletePhoneUpload = getIncompletePhoneUploadState();
    if (
      incompletePhoneUpload?.sessionId &&
      activePhoneUploadSessionId === incompletePhoneUpload.sessionId
    ) {
      trackGrowthEvent("phone_upload_resume", {
        mode: "single",
        sessionId: incompletePhoneUpload.sessionId,
      });
      await createModal(incompletePhoneUpload.sessionId);
      updatePhoneUploadStatus(
        document.querySelector(`#${MODAL_ID} .status`),
        incompletePhoneUpload.initialImageCount,
      );
      renderPhoneUploadPreviews();
      return;
    }

    const sessionId = generateSessionId();
    singlePhoneUploadScope = {
      sessionId, owner: batchAuthUserId, pathname: location.pathname,
      grid: document.querySelector(SELECTORS.mediaGrid),
    };
    try {
      await openPhoneUploadSession(sessionId, "single");
    } catch (error) {
      if (!phoneScopeIsCurrent(sessionId)) return;
      singlePhoneUploadScope = null;
      if (error?.used && guestListing()) {
        guestDraftUsed = true;
        updateButtonUI();
        await showGuestPlans("single");
        return;
      }
      showToast(error?.message || listingText("Could not start phone upload. Try again."), "error");
      return;
    }
    if (!phoneScopeIsCurrent(sessionId)) {
      retirePhoneUploadSession(sessionId, "cancelled");
      return;
    }
    trackGrowthEvent("phone_upload_start", {
      mode: "single",
      available,
      sessionId,
    });
    try {
      await createModal(sessionId);
    } catch (error) {
      showToast(listingText("Could not create QR code. Start a new upload."), "error");
      finishPhoneUploadSession(sessionId, "cancelled");
      return;
    }
    if (!phoneScopeIsCurrent(sessionId)) {
      retirePhoneUploadSession(sessionId, "cancelled");
      return;
    }
    startPolling(sessionId);
  }

  function phoneScopeIsCurrent(sessionId) {
    return Boolean(sessionId && singlePhoneUploadScope?.sessionId === sessionId &&
      singlePhoneUploadScope.owner === batchAuthUserId && singlePhoneUploadScope.pathname === location.pathname &&
      singlePhoneUploadScope.grid === document.querySelector(SELECTORS.mediaGrid));
  }

  function startPolling(sessionId) {
    activePhoneUploadSessionId = sessionId;

    if (pollInterval) {
      clearInterval(pollInterval);
      pollInterval = null;
    }
    resetPhoneUploadTransientState();

    const statusEl = document.querySelector(`#${MODAL_ID} .status`);
    const initialImageCount = getVisibleUploadedPhotoCount();
    lastPhoneUploadState = {
      sessionId,
      initialImageCount,
      receivedCount: 0,
      expectedCount: null,
      complete: false,
      startedAt: Date.now(),
      updatedAt: Date.now(),
    };
    const receivedKeys = [];
    const poll = async () => {
      if (activePhoneUploadSessionId !== sessionId) return;
      if (!phoneScopeIsCurrent(sessionId)) {
        closeModal({ cancelUpload: true });
        return;
      }
      if (isPhoneUploadPollInFlight) return;

      try {
        isPhoneUploadPollInFlight = true;

        // Check if extension context is still valid
        if (!chrome.runtime?.id) {
          clearInterval(pollInterval);
          pollInterval = null;
          return;
        }

        const response = await sendMessage({
          type: "PROXY_FETCH",
          url: `${PHONE_UPLOAD_API}?sessionId=${sessionId}&v=2&readyUrlsFromOrder=${downloadedFiles.size}&t=${Date.now()}`,
          options: { method: "GET" },
        });

        if (!isPhoneUploadSessionActive(sessionId)) {
          return;
        }

        if (!response?.ok) {
          renderPhoneUploadPollError(statusEl, sessionId, response);
          return;
        }

        const data =
          typeof response.data === "string"
            ? JSON.parse(response.data)
            : response.data;
        const remoteFiles = getPhoneUploadPhotoFiles(data?.files).sort(
          (a, b) => Number(a.order || 0) - Number(b.order || 0),
        );
        const expectedCount = Number(data?.expectedCount ?? data?.count ?? 0);
        const valid = hasContiguousPhoneWave(remoteFiles, expectedCount) &&
          receivedKeys.every((key, index) => key === phoneWaveKey(remoteFiles[index]));
        updateLastPhoneUploadState(sessionId, data, initialImageCount, valid);
        updateButtonUI();
        const waveReady = expectedCount > downloadedFiles.size && valid;
        if (remoteFiles.length > 0 && waveReady) {
          const signedWave = await getSignedPhoneUploadWave(
            sessionId, downloadedFiles.size, remoteFiles,
          );
          if (!isPhoneUploadSessionActive(sessionId)) return;
          const newRemoteFiles = signedWave.filter((file) => {
            const fileKey = getPhoneUploadFileKey(file);
            return (
              fileKey &&
              !downloadedFiles.has(fileKey) &&
              !pendingPhoneFiles.has(fileKey)
            );
          });

          if (newRemoteFiles.length > 0) {
            newRemoteFiles.forEach((file) =>
              pendingPhoneFiles.add(getPhoneUploadFileKey(file)),
            );

            updatePhoneUploadStatus(statusEl, initialImageCount);

            try {
              const downloads = await Promise.all(
                newRemoteFiles.map(downloadPhoneUploadFile),
              );

              if (!isPhoneUploadSessionActive(sessionId)) {
                downloads.forEach((result) => {
                  if (result.previewUrl) URL.revokeObjectURL(result.previewUrl);
                });
                return;
              }

              const successfulDownloads = downloads.filter((result) => result.file);
              const filesToInject = successfulDownloads.map((result) => result.file);
              const failedDownloads = downloads.filter((result) => !result.file);
              const failedDownloadCount = failedDownloads.length;

              if (failedDownloadCount > 0) {
                trackGrowthEvent("phone_upload_download_error", {
                  mode: "single",
                  failedDownloadCount,
                  failedFiles: failedDownloads
                    .slice(0, 3)
                    .map((result) => ({
                      key: result.key,
                      name: result.name || null,
                      error: result.error || null,
                    })),
                  ...getPhoneUploadDebugContext(),
                });
              }

              if (filesToInject.length > 0 && failedDownloadCount === 0) {
                if (
                  injectFilesIntoVinted(filesToInject, "phone_upload_single", {
                    generateUrls: successfulDownloads.map(
                      (result) => result.generateUrl,
                    ),
                    storageSessionId: sessionId,
                  })
                ) {
                  receivedKeys.push(...signedWave.map(phoneWaveKey));
                  downloads.forEach((result) => {
                    if (result.file) {
                      downloadedFiles.add(result.key);
                      if (result.previewUrl) {
                        phoneUploadPreviewUrls.push(result.previewUrl);
                      }
                    }
                  });
                  schedulePhoneUploadPreviewReveal();
                } else {
                  trackGrowthEvent("phone_upload_inject_error", {
                    mode: "single",
                    receivedCount: filesToInject.length,
                    failedDownloadCount,
                    ...getPhoneUploadDebugContext(),
                  });
                  downloads.forEach((result) => {
                    if (result.previewUrl) URL.revokeObjectURL(result.previewUrl);
                  });
                }
              }
            } finally {
              newRemoteFiles.forEach((file) =>
                pendingPhoneFiles.delete(getPhoneUploadFileKey(file)),
              );
            }
          }

          updatePhoneUploadStatus(statusEl, initialImageCount);
          updateButtonUI();
        } else {
          // No files yet, show waiting message
          if (statusEl && remoteFiles.length === 0) {
            statusEl.className = "status waiting";
            statusEl.textContent = listingText("Waiting for photos from your phone...");
          } else if (statusEl) {
            updatePhoneUploadStatus(statusEl, initialImageCount);
          }
        }
        updateButtonUI();
        if (
          activePhoneUploadSessionId === sessionId &&
          !document.getElementById(MODAL_ID) &&
          !getIncompletePhoneUploadState() &&
          !hasReadyPhoneUploadCapturedFiles(sessionId) &&
          !hasReadyPhoneUploadCapturedFilesPendingDomAttach(sessionId)
        ) {
          finishPhoneUploadSession(sessionId);
        }
      } catch (err) {
        console.error("Polling error:", err);
      } finally {
        if (activePhoneUploadSessionId === sessionId) {
          isPhoneUploadPollInFlight = false;
        }
      }
    };
    poll();
    pollInterval = setInterval(poll, 3000);
  }

  function isPhoneUploadSessionActive(sessionId) {
    return activePhoneUploadSessionId === sessionId && phoneScopeIsCurrent(sessionId);
  }

  function getPhoneUploadFileKey(file) {
    if (!file) return "";
    const explicitKey = file.id || file.key || file.path || file.storagePath;
    if (explicitKey) return String(explicitKey);

    let stableUrl = file.url || "";
    try {
      const parsedUrl = new URL(file.url);
      stableUrl = `${parsedUrl.origin}${parsedUrl.pathname}`;
    } catch (err) {
      // Keep the raw URL if it is not parseable.
    }

    return [file.name, stableUrl].filter(Boolean).join("|");
  }

  function isPhoneUploadSessionMarkerFile(file) {
    const rawName = String(file?.name || file?.path || file?.storagePath || "");
    const name = rawName.split("/").pop();
    return (
      name === "_batch-complete.json" ||
      /^_expected-count-\d+\.json$/.test(name)
    );
  }

  function getPhoneUploadPhotoFiles(files) {
    if (!Array.isArray(files)) return [];
    return files.filter((file) => !isPhoneUploadSessionMarkerFile(file));
  }

  function phoneWaveKey(file) {
    return file?.path || file?.storagePath || file?.id || file?.key || file?.name || getPhoneUploadFileKey(file);
  }

  function hasContiguousPhoneWave(files, expectedCount, fromOrder = 0) {
    if (!expectedCount || files.length !== expectedCount) return false;
    const keys = files.map(phoneWaveKey);
    if (keys.some(key => !key) || new Set(keys).size !== files.length) return false;
    // Older responses omit every order. Their keyed signing results must match
    // the same ordered manifest before a single image can be consumed.
    if (files.every(file => file.order == null)) {
      return files.every((file, index) => {
        const prefix = /^(\d{6})-/.exec(file.name || "");
        return !prefix || Number(prefix[1]) === fromOrder + index;
      });
    }
    return files.every((file, index) => file.order === fromOrder + index);
  }

  async function getSignedPhoneUploadWave(sessionId, fromOrder, listedFiles) {
    const wave = listedFiles.slice(fromOrder);
    const signed = file => typeof file.url === "string" && file.url.startsWith("https://");
    if (wave.every((file, index) => file.order === fromOrder + index && signed(file))) return wave;

    const response = await sendMessage({
      type: "PROXY_FETCH",
      url: `${PHONE_UPLOAD_API}?sessionId=${sessionId}&v=2&includeUrls=1&fromOrder=${fromOrder}&t=${Date.now()}`,
      options: { method: "GET" },
    });
    if (!response?.ok) throw new Error("Could not prepare received phone photos.");
    const data = typeof response.data === "string" ? JSON.parse(response.data) : response.data;
    if ((data?.expectedCount != null && Number(data.expectedCount) !== listedFiles.length) ||
        (data?.count != null && Number(data.count) !== listedFiles.length && Number(data.count) !== wave.length)) {
      throw new Error("Phone photos changed while signing.");
    }
    const files = getPhoneUploadPhotoFiles(data?.files).sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
    // Older servers can return the full signed set for a suffix request.
    const all = fromOrder > 0 && files.length === listedFiles.length;
    const expected = all ? listedFiles : wave;
    if (!hasContiguousPhoneWave(files, expected.length, all ? 0 : fromOrder) ||
        files.some((file, index) => !signed(file) || phoneWaveKey(file) !== phoneWaveKey(expected[index]))) {
      throw new Error("Could not prepare every received phone photo.");
    }
    return all ? files.slice(fromOrder) : files;
  }

  async function downloadPhoneUploadFile(remoteFile, { signal, timeoutMs } = {}) {
    const key = getPhoneUploadFileKey(remoteFile);
    let response;
    try {
      const request = {
        type: "PROXY_FETCH",
        url: remoteFile.url,
        options: { method: "GET" },
        isBlob: true,
        ...(timeoutMs ? { timeoutMs } : {}),
      };
      response = signal ? await new Promise((resolve, reject) => {
        const abort = () => { signal.removeEventListener("abort", abort); reject(new Error("Batch stopped. Your photos are saved.")); };
        if (signal.aborted) return abort();
        signal.addEventListener("abort", abort, { once: true });
        sendMessage(request).then(resolve, reject).finally(() => signal.removeEventListener("abort", abort));
      }) : await sendMessage(request);
      if (signal?.aborted) throw new Error("Batch stopped. Your photos are saved.");

      if (!response || !response.ok) {
        throw new Error(
          response ? response.error : "Failed to download image via proxy",
        );
      }

      const res = await fetch(response.data);
      const blob = await res.blob();
      if (signal?.aborted) throw new Error("Batch stopped. Your photos are saved.");
      const filename = remoteFile.name || `upload_${Date.now()}.jpg`;
      const file = new File([blob], filename, {
        type: blob.type || "image/jpeg",
      });
      const previewUrl = URL.createObjectURL(blob);

      return {
        key,
        file,
        previewUrl,
        generateUrl: remoteFile.url || null,
      };
    } catch (err) {
      const error = err?.message || String(err);
      console.warn("Phone upload image download failed", {
        key,
        name: remoteFile?.name || null,
        error,
      });
      return {
        key,
        name: remoteFile?.name || null,
        file: null,
        previewUrl: null,
        error,
        status: response?.status || 0,
        retryable: !signal?.aborted && (!response?.status || [408, 425, 429].includes(response.status) || response.status >= 500),
        retryAfter: response?.retryAfter || null,
      };
    }
  }

  function selectVintedFiles(input, files) {
    const transfer = new DataTransfer();
    files.forEach(file => transfer.items.add(file));
    input.files = transfer.files;
  }

  function notifyVintedSelection(input) {
    suppressNextFileInputCapture = true;
    try { input.dispatchEvent(new Event("change", { bubbles: true })); }
    finally { setTimeout(() => { suppressNextFileInputCapture = false; }, 0); }
  }

  const BATCH_SELECTION_SIZE = 3;
  const BATCH_SELECTION_INTERVAL_MS = 1000;

  function injectFilesIntoVinted(
    files,
    uploadSource = "autolister_injected_files",
    { generateUrls = [], storageSessionId = null, batchTask = null } = {},
  ) {
    const fileInput = document.querySelector(SELECTORS.fileInput);
    if (!fileInput || files.length === 0) return false;

    if (uploadSource !== 'model_generated') registerPromptUploadFiles(files, uploadSource, {
      append: shouldAppendToCapturedPromptUpload(uploadSource),
      generateUrls,
      storageSessionId,
    });

    try {
      selectVintedFiles(fileInput, files);
    } catch (error) {
      // No host event was dispatched, so a model-photo retry can safely try again.
      if (uploadSource === 'model_generated') return false;
      throw error;
    }
    if (uploadSource === "phone_upload_single") observeSingleUpload(fileInput);
    if (batchTask && (uploadSource === "phone_upload_batch" || uploadSource === "model_generated")) {
      batchTask.photoRevision = originalPhotoRevision;
      try { batchTask.receipts = globalThis.AutoListerBatchPhotos?.watch(fileInput, files); }
      catch { /* The hosted-image check still works without observation. */ }
    }
    // Capture the complete item once. Only the change events start native
    // uploads. Keep the same receipt observer across all selections.
    if (batchTask && uploadSource === "phone_upload_batch" && files.length > BATCH_SELECTION_SIZE) {
      selectVintedFiles(fileInput, files.slice(0, BATCH_SELECTION_SIZE));
    }
    notifyVintedSelection(fileInput);
    return true;
  }

  async function addRemainingBatchPhotos(files, task, checkActive) {
    const deadline = performance.now() + BATCH_UPLOAD_WAIT_TIMEOUT_MS;
    const signal = task.controller.signal;
    for (let next = BATCH_SELECTION_SIZE; next < files.length; next += BATCH_SELECTION_SIZE) {
      const earliest = performance.now() + BATCH_SELECTION_INTERVAL_MS;
      while (true) {
        checkActive();
        const grid = document.querySelector(SELECTORS.mediaGrid);
        if (task.receipts?.rejected || batchPhotoFormError(grid)) return;
        if (originalPhotoRevision !== task.photoRevision || !getActiveCapturedPromptUpload()?.currentSetTrusted)
          throw new Error("Could not add photos to the Vinted listing.");
        const now = performance.now();
        const count = grid?.querySelectorAll(SELECTORS.mediaImage).length || 0;
        if (count > next || now >= deadline) throw new Error("Photos were added, but Vinted did not finish showing them in time.");
        // Wait for this selection to land before opening the next one.
        // On hosts without observable POSTs, stay paced using the grid.
        if (now >= earliest && count === next &&
            !["host_upload_pending", "host_identifying_file"].includes(task.receipts?.stage)) break;
        await new Promise(resolve => {
          const wake = () => {
            clearTimeout(timer);
            signal.removeEventListener("abort", wake);
            resolve();
          };
          const timer = setTimeout(wake, Math.max(100, earliest - now));
          signal.addEventListener("abort", wake, { once: true });
        });
      }
      const input = document.querySelector(SELECTORS.fileInput);
      if (!input) throw new Error("Could not add photos to the Vinted listing.");
      selectVintedFiles(input, files.slice(next, next + BATCH_SELECTION_SIZE));
      notifyVintedSelection(input);
    }
  }

  function updateLastPhoneUploadState(sessionId, data, initialImageCount, validManifest) {
    if (!lastPhoneUploadState || lastPhoneUploadState.sessionId !== sessionId) {
      lastPhoneUploadState = {
        sessionId,
        initialImageCount,
        receivedCount: 0,
        expectedCount: null,
        complete: false,
        startedAt: Date.now(),
        updatedAt: Date.now(),
      };
    }

    const responseCount = Number(data?.expectedCount || data?.count || 0);
    const responseFileCount = getPhoneUploadPhotoFiles(data?.files).length;
    const receivedCount = Math.max(
      downloadedFiles.size,
      responseFileCount,
    );
    const complete = data?.complete === true;
    const expectedCount = Math.max(
      Number(lastPhoneUploadState.expectedCount || 0),
      responseCount,
      complete ? responseFileCount : 0,
      complete ? downloadedFiles.size : 0,
    );
    lastPhoneUploadState.manifestInvalid = !validManifest;
    lastPhoneUploadState.receivedCount = receivedCount;
    lastPhoneUploadState.expectedCount = expectedCount > 0 ? expectedCount : null;
    lastPhoneUploadState.complete = complete;
    lastPhoneUploadState.updatedAt = Date.now();

    if (validManifest && expectedCount > 0) {
      const capturedUpload = getActiveCapturedPromptUpload();
      if (
        capturedUpload?.source === "phone_upload_single" &&
        capturedUpload.currentSetTrusted !== false &&
        capturedUpload.files.length >= Number(lastPhoneUploadState.expectedCount || 0)
      ) {
        capturedUpload.serverComplete = true;
      }
    }
  }

  function rememberPhoneUploadState(sessionId) {
    if (!lastPhoneUploadState || lastPhoneUploadState.sessionId !== sessionId) {
      return;
    }
    lastPhoneUploadState.receivedCount = Math.max(
      lastPhoneUploadState.receivedCount || 0,
      downloadedFiles.size,
    );
    lastPhoneUploadState.updatedAt = Date.now();
  }

  function getPhoneUploadVisibleAddedCount(state = lastPhoneUploadState) {
    if (!state) return 0;
    return Math.max(0, getVisibleUploadedPhotoCount() - state.initialImageCount);
  }

  function getPhoneUploadDebugContext(state = lastPhoneUploadState) {
    const capturedUpload = getActiveCapturedPromptUpload();
    return {
      sessionId: state?.sessionId || null,
      complete: state?.complete === true,
      receivedCount: Number(state?.receivedCount || 0),
      expectedCount: state?.expectedCount || null,
      downloadedCount: downloadedFiles.size,
      pendingCount: pendingPhoneFiles.size,
      previewCount: phoneUploadPreviewUrls.length,
      visibleAddedCount: getPhoneUploadVisibleAddedCount(state),
      capturedFileCount: capturedUpload?.files?.length || 0,
      capturedSource: capturedUpload?.source || null,
      capturedTrusted: capturedUpload
        ? capturedUpload.currentSetTrusted !== false
        : null,
      capturedServerComplete: capturedUpload?.serverComplete === true,
      readyCount: getPhoneUploadCapturedReadyCount(state),
    };
  }

  function trackPhoneUploadReady(reason) {
    const context = getPhoneUploadDebugContext();
    if (context.readyCount <= 0) return;

    const readyTrackKey = [
      context.sessionId,
      context.readyCount,
      context.downloadedCount,
      context.capturedFileCount,
    ].join(":");
    if (readyTrackKey === lastPhoneUploadReadyTrackKey) return;

    lastPhoneUploadReadyTrackKey = readyTrackKey;
    trackGrowthEvent("phone_upload_ready", {
      mode: "single",
      reason,
      ...context,
    });
  }

  function getPhoneUploadCapturedReadyCount(state = lastPhoneUploadState) {
    const capturedUpload = getActiveCapturedPromptUpload();
    if (
      !state || state.manifestInvalid ||
      capturedUpload?.source !== "phone_upload_single" ||
      capturedUpload.currentSetTrusted === false ||
      capturedUpload.files.length <= 0
    ) {
      return 0;
    }

    const readyCount = Number(state.expectedCount || 0);
    if (
      readyCount <= 0 ||
      pendingPhoneFiles.size > 0 ||
      downloadedFiles.size < readyCount ||
      capturedUpload.files.length < readyCount
    ) {
      return 0;
    }

    return readyCount;
  }

  function markPhoneUploadCapturedReadyForGeneration() {
    if (getPhoneUploadCapturedReadyCount() <= 0) return;
    const capturedUpload = getActiveCapturedPromptUpload();
    if (capturedUpload?.source === "phone_upload_single") {
      capturedUpload.serverComplete = true;
    }
    trackPhoneUploadReady("mark_ready");
  }

  function getIncompletePhoneUploadState() {
    const state = lastPhoneUploadState;
    if (!state) return null;

    const visibleAddedCount = getPhoneUploadVisibleAddedCount(state);
    const hasPhotosInFlight =
      (state.receivedCount || 0) > 0 ||
      Number(state.expectedCount || 0) > 0 ||
      downloadedFiles.size > 0 ||
      pendingPhoneFiles.size > 0 ||
      visibleAddedCount > 0;
    if (!hasPhotosInFlight) return null;

    if (getPhoneUploadCapturedReadyCount(state) > 0) return null;

    const expectedCount = Number(state.expectedCount || 0);
    return { ...state, expectedCount, visibleAddedCount };
  }

  function updatePhoneUploadStatus(statusEl, initialImageCount) {
    if (!statusEl) return;

    const sentCount = Math.max(
      downloadedFiles.size,
      Number(lastPhoneUploadState?.receivedCount || 0),
    );
    const expectedCount = Number(lastPhoneUploadState?.expectedCount || 0);
    const capturedReadyCount = getPhoneUploadCapturedReadyCount();

    const guestModal = statusEl.closest("[data-guest]");
    if (guestModal && !isPhoneUploadGenerateInFlight && !isPhoneUploadLockInFlight) {
      guestModal.querySelector(".generate-btn").disabled = !capturedReadyCount || modelPending;
    }
    statusEl.className = "status";
    if (capturedReadyCount > 0) {
      trackPhoneUploadReady("status");
      statusEl.classList.add("ready");
      const next = listingText(capturedReadyCount === 1
        ? "{n} photo ready to generate." : "{n} photos ready to generate.", { n: capturedReadyCount });
      if (statusEl.textContent !== next) statusEl.textContent = next;
    } else if (expectedCount > 0) {
      statusEl.innerHTML = `${escapeHtml(listingText("Receiving"))} <span class="status-count">${Math.min(sentCount, expectedCount)}/${expectedCount}</span>`;
    } else if (sentCount === 0) {
      statusEl.className = "status waiting";
      statusEl.textContent = listingText("Waiting for photos from your phone...");
    } else {
      statusEl.textContent = `${listingText("Receiving")}...`;
    }
  }

  function renderPhoneUploadPollError(statusEl, sessionId, response) {
    if (!statusEl || !isPhoneUploadSessionActive(sessionId)) return;
    if (response?.status !== 410 && response?.status !== 404) {
      statusEl.className = "status waiting";
      statusEl.textContent = listingText("Connection lost. Retrying…");
      return;
    }

    const reason = response?.data?.status;
    const message =
      response.status === 404
        ? listingText("This upload link is no longer valid.")
        : reason === "cancelled"
          ? listingText("This upload was cancelled.")
          : listingText("This upload expired. Its temporary photos are no longer available.");
    statusEl.className = "status error";
    statusEl.textContent = message;
    const restart = document.createElement("button");
    restart.type = "button";
    restart.className = "phone-upload-restart";
    restart.textContent = listingText("Start new upload");
    restart.addEventListener("click", () => {
      restorePhotoOptions(document.getElementById(MODAL_ID));
      document.getElementById(MODAL_ID)?.remove();
      finishPhoneUploadSession(sessionId);
      document.getElementById(PHONE_BTN_ID)?.click();
    });
    statusEl.append(" ", restart);
    if (pollInterval) {
      clearInterval(pollInterval);
      pollInterval = null;
    }
  }

  function schedulePhoneUploadPreviewReveal() {
    if (phoneUploadPreviewTimer) return;
    if (displayedPhoneUploadPreviewCount >= phoneUploadPreviewUrls.length) return;

    phoneUploadPreviewTimer = setTimeout(() => {
      phoneUploadPreviewTimer = null;
      displayedPhoneUploadPreviewCount += 1;
      renderPhoneUploadPreviews();
      schedulePhoneUploadPreviewReveal();
    }, displayedPhoneUploadPreviewCount === 0 ? 80 : 180);
  }

  function createPhoneUploadEmptyState() {
    const emptyEl = document.createElement("span");
    emptyEl.className = "preview-empty";
    emptyEl.innerHTML = `
      <span class="preview-pulse"></span>
      <span>Waiting for photos<span class="waiting-dots" aria-hidden="true"><span>.</span><span>.</span><span>.</span></span></span>
    `;
    return emptyEl;
  }

  function renderPhoneUploadPreviews() {
    const modal = document.getElementById(MODAL_ID);
    if (!modal) return;

    const previewsEl = modal.querySelector(".phone-previews");
    const gridEl = modal.querySelector(".preview-grid");
    const extraEl = modal.querySelector(".preview-extra");
    if (!previewsEl || !gridEl || !extraEl) return;

    const revealedCount = Math.min(
      displayedPhoneUploadPreviewCount,
      phoneUploadPreviewUrls.length,
    );
    const visibleUrls = phoneUploadPreviewUrls.slice(
      0,
      Math.min(revealedCount, MAX_PHONE_UPLOAD_PREVIEWS),
    );
    const hiddenCount = Math.max(
      0,
      revealedCount - MAX_PHONE_UPLOAD_PREVIEWS,
    );

    const existingThumbs = gridEl.querySelectorAll(".preview-thumb").length;
    if (revealedCount === 0) {
      gridEl.replaceChildren(createPhoneUploadEmptyState());
    } else {
      const emptyEl = gridEl.querySelector(".preview-empty");
      if (emptyEl) emptyEl.remove();

      visibleUrls.slice(existingThumbs).forEach((url, index) => {
        const thumbIndex = existingThumbs + index;
        const img = document.createElement("img");
        img.className = "preview-thumb";
        img.src = url;
        img.alt = `Uploaded photo ${thumbIndex + 1}`;
        gridEl.appendChild(img);
      });
    }

    let moreEl = gridEl.querySelector(".preview-more");
    if (hiddenCount > 0) {
      if (!moreEl) {
        moreEl = document.createElement("span");
        moreEl.className = "preview-more";
        gridEl.appendChild(moreEl);
      }
      moreEl.textContent = `+${hiddenCount}`;
    } else if (moreEl) {
      moreEl.remove();
    }

    extraEl.textContent = revealedCount > 0 ? String(revealedCount) : "";
  }

  // --- BATCH UPLOAD LOGIC ---

  function resetBatchState() {
    for (const url of batchLocalUrls) URL.revokeObjectURL(url);
    batchLocalUrls.clear();
    batchPreviewRevision = null;
    batchDisplayOffset = 0;
    batchUploadSessionId = null;
    batchRemoteFiles = [];
    batchRemoteFileKeys = new Set();
    batchDiscardedFileKeys = new Set();
    batchFetchedCount = 0;
    batchMarkedGroups = [];
    batchSelectedPhotoKeys = new Set();
    batchIsComplete = false;
    batchExpectedCount = 0;
    batchPhotoTileByKey = new Map();
    batchGroupRowById = new Map();
    batchNextGroupId = 1;
    batchLastFileCount = 0;
    batchLastFileChangeAt = 0;
    batchSignedUrlsListedAt = 0;
    batchProgressGroups = [];
    batchProgressStatus = null;
    batchIncludeBack = false;
    batchGenerationCapacity = null;
    batchCapacityLoading = false;
    batchInputSource = null;
    batchComputerUploadPromise = null;
    batchComputerUploadAbortController = null;
    isBatchPollInFlight = false;
    batchImagePreloadUrls = new Set();
    batchImagePreloadCache = new Map();
  }

  function setBatchModalScrollLock(locked) {
    document.documentElement.classList.toggle("quickvint-batch-modal-open", locked);
    document.body?.classList.toggle("quickvint-batch-modal-open", locked);
  }

  function isBatchGenerationActive() {
    return Boolean(batchProgressStatus && isBatchProgressActive(batchProgressStatus));
  }

  function isBatchProgressFinished() {
    return Boolean(batchProgressStatus && !isBatchProgressActive(batchProgressStatus));
  }

  function removeClonedBatchUiForWorkTab() {
    if (!document.getElementById(BATCH_MODAL_ID)) return;

    document.getElementById(BATCH_MODAL_ID)?.remove();
    setBatchModalScrollLock(false);
    if (batchPollInterval) {
      clearInterval(batchPollInterval);
      batchPollInterval = null;
    }
    resetBatchState();
  }

  function shouldWarnBeforeClosingBatch() {
    if (isBatchProgressFinished()) return false;

    return (
      isBatchGenerationActive() ||
      Boolean(batchComputerUploadPromise) ||
      (!batchIsComplete && batchExpectedCount > 0) ||
      batchRemoteFiles.length > 0 ||
      batchSelectedPhotoKeys.size > 0 ||
      batchMarkedGroups.length > 0
    );
  }

  function getBatchCloseWarningMessage() {
    if (isBatchGenerationActive()) {
      return batchText("closeLive");
    }

    if (batchComputerUploadPromise || (!batchIsComplete && (batchExpectedCount > 0 || batchRemoteFiles.length > 0))) {
      return batchText("closeUpload");
    }

    return batchText("closeGroups");
  }

  function requestCloseBatchModal({ cleanup = true } = {}) {
    if (document.getElementById(BATCH_MODAL_ID)?.dataset.saving) return false;
    if (batchPreviewRevision && batchLocalUrls.size && !isBatchGenerationActive()) {
      if (!window.confirm(batchText("discardSaved"))) return false;
      void sendMessage({type:"BATCH_PREVIEW_CLEAR",ownerId:batchAuthUserId,revision:batchPreviewRevision});
      closeBatchModal({cleanup});
      return true;
    }
    if (shouldWarnBeforeClosingBatch() && !window.confirm(getBatchCloseWarningMessage())) {
      return false;
    }

    closeBatchModal({
      cleanup:
        cleanup &&
        !isBatchGenerationActive() &&
        batchProgressStatus !== "paused",
    });
    return true;
  }

  function closeBatchModal({ cleanup = true } = {}) {
    const sessionId = batchUploadSessionId;
    const isPhoneSession = batchInputSource !== "computer";
    const computerUpload = batchComputerUploadPromise;
    const computerUploadAbortController = batchComputerUploadAbortController;
    document.getElementById(BATCH_MODAL_ID)?.remove();
    setBatchModalScrollLock(false);
    computerUploadAbortController?.abort();

    if (batchPollInterval) {
      clearInterval(batchPollInterval);
      batchPollInterval = null;
    }

    const cleanupSession = () =>
      sendMessage({
        type: "PROXY_FETCH",
        url: `${PHONE_UPLOAD_API}?action=cleanup${isPhoneSession ? "&v=2&reason=cancelled" : ""}&sessionId=${sessionId}`,
        options: {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        },
      }).catch(() => {});
    if (cleanup && sessionId && !batchLocalUrls.size && chrome.runtime?.id) {
      if (computerUpload) {
        computerUpload.then(cleanupSession, cleanupSession);
      } else {
        cleanupSession();
      }
    }

    resetBatchState();
    maybeShowPendingPrompts();
  }

  async function onBatchUploadClick(capacity) {
    const saved = await getSavedBatchRecovery();
    if (saved?.ok === false) {
      showToast(saved.error || "Could not check the saved batch. Try again.", "error");
      return;
    }
    if (saved?.recovery && saved.recovery.status !== "done") {
      showBatchRecovery(saved.recovery);
      return;
    }
    if (saved?.savedBatchBlocked || (saved?.batchId && !saved.recovery)) {
      showToast(saved.savedBatchBlocked
        ? "Another account has a saved batch in this browser. Finish it with that account before starting another batch."
        : "Resume or discard your saved batch in its existing batch tab first.", "info");
      return;
    }
    if (!isAuthenticated && !guestListing()) {
      trackGrowthEvent("phone_upload_blocked", { reason: "signed_out" });
      showToast("Please sign in via the extension popup first.", "error");
      return;
    }

    if (document.getElementById(BATCH_MODAL_ID)) {
      const closed = requestCloseBatchModal({ cleanup: true });
      if (!closed) return;
    }

    resetBatchState();
    batchGenerationCapacity = capacity;

    const available = Math.max(
      0,
      Math.floor(Number(batchGenerationCapacity?.available || 0)),
    );
    if (!batchGenerationCapacity?.allowed || available <= 0) {
      await showBatchCapacityBlocked(batchGenerationCapacity);
      resetBatchState();
      return;
    }

    const sessionId = generateSessionId();
    try {
      await openPhoneUploadSession(sessionId, "batch");
    } catch (error) {
      if (error?.code === "paid_batch_required" || error?.used) {
        if (error.used) { guestDraftUsed = true; updateButtonUI(); }
        resetBatchState();
        return showPaidBatchPlans();
      }
      showToast(error?.message || "Could not start batch upload. Try again.", "error");
      resetBatchState();
      return;
    }
    batchUploadSessionId = sessionId;
    batchLastFileChangeAt = Date.now();
    trackGrowthEvent("phone_upload_start", { mode: "batch", available });
    createBatchModal(sessionId);
    startBatchPolling(sessionId);
  }

  function createBatchModal(sessionId, grouped = false) {
    const modal = document.createElement("div");
    modal.id = BATCH_MODAL_ID;
    modal.dataset.sessionId = sessionId;
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-labelledby", "quickvint-batch-title");
    setBatchModalScrollLock(true);

    modal.innerHTML = `
      <div class="batch-content">
        <div class="batch-topbar">
          <div class="batch-heading">
            <div class="batch-title-row">
              <h3 id="quickvint-batch-title" class="batch-title">${batchText("upload")}</h3>
            </div>
            <p class="batch-subtitle" hidden></p>
          </div>
          <button class="batch-close" type="button" aria-label="${escapeHtml(listingText("Close"))}">&times;</button>
        </div>
        <div class="batch-body"></div>
      </div>
    `;

    document.body.appendChild(modal);
    focusUploadDialog(modal);
    modal.querySelector(".batch-close")?.addEventListener("click", () => {
      requestCloseBatchModal({ cleanup: true });
    });
    modal.addEventListener("click", (event) => {
      if (event.target === modal) requestCloseBatchModal({ cleanup: true });
    });

    if (!grouped) renderBatchUploadPhase(sessionId);
  }

  function getBatchUploadUrl(sessionId) {
    return `${PHONE_UPLOAD_PAGE}?s=${sessionId}&mode=batch&v=2`;
  }

  function getBatchBody() {
    return document.querySelector(`#${BATCH_MODAL_ID} .batch-body`);
  }

  function batchQrLifetime() {
    return guestListing() ? batchText("guestTime")
      : listingText("Expires after 1 hour idle.");
  }

  function renderBatchUploadPhase(sessionId) {
    const body = getBatchBody();
    if (!body) return;
    document.getElementById(BATCH_MODAL_ID)?.classList.remove("organizing", "generating");
    const titleEl = document.querySelector(`#${BATCH_MODAL_ID} .batch-title`);
    const subtitleEl = document.querySelector(`#${BATCH_MODAL_ID} .batch-subtitle`);
    if (titleEl) titleEl.textContent = batchText("upload");
    if (subtitleEl) {
      subtitleEl.hidden = !batchGenerationCapacity?.requiresPaidBatch;
      subtitleEl.textContent = subtitleEl.hidden ? "" : batchText("firstFree");
    }
    document
      .querySelector(`#${BATCH_MODAL_ID} .organize-progress`)
      ?.remove();

    const uploadUrl = getBatchUploadUrl(sessionId);
    let qrDataUrl;
    try {
      qrDataUrl = createLocalQrDataUrl(uploadUrl);
    } catch (error) {
      body.innerHTML = '<div class="batch-computer-error" role="alert">Could not create QR code. Start a new upload.</div>';
      return;
    }
    body.innerHTML = `
      <div class="batch-source-grid">
        <section class="batch-source-panel batch-source-phone batch-wait-panel">
          <div class="batch-source-kicker">${batchText("phone")}</div>
          <div class="batch-source-phone-content">
            <div class="batch-qr">
              <img src="${qrDataUrl}" data-upload-url="${uploadUrl}" alt="${batchLocale() === "en" ? "Batch upload QR Code" : escapeHtml(batchText("scan"))}" />
            </div>
            <div class="batch-source-copy">
              <div class="batch-wait-title">${batchText("scan")}</div>
              <div class="batch-wait-copy">${batchQrLifetime()}</div>
            </div>
          </div>
        </section>
        <section class="batch-source-panel batch-source-computer">
          <div class="batch-source-kicker">${batchText("computer")}</div>
          <label class="batch-computer-dropzone">
            <input class="batch-computer-files-input" type="file" accept="image/*" multiple />
            <span class="batch-computer-icon" aria-hidden="true">${BATCH_ICON_SVG}</span>
            <strong>${batchText("drop")}</strong>
          </label>
          <div class="batch-computer-actions">
            <button type="button" class="primary batch-choose-files">${batchText("choose")}</button>
            <button type="button" class="batch-choose-folder">${batchText("folder")}</button>
            <input class="batch-computer-folder-input" type="file" accept="image/*" webkitdirectory multiple hidden />
          </div>
        </section>
      </div>
      <div class="batch-actions">
        <button type="button" class="batch-cancel">${listingText("Cancel")}</button>
        <button type="button" class="primary batch-group" disabled hidden>${listingText("Group photos")}</button>
      </div>
    `;

    body.querySelector(".batch-cancel")?.addEventListener("click", () => {
      requestCloseBatchModal({ cleanup: true });
    });
    body.querySelector(".batch-group")?.addEventListener("click", () => {
      renderBatchGroupingPhase();
    });
    body.querySelector(".batch-choose-files")?.addEventListener("click", () => {
      body.querySelector(".batch-computer-files-input")?.click();
    });
    body.querySelector(".batch-choose-folder")?.addEventListener("click", () => {
      body.querySelector(".batch-computer-folder-input")?.click();
    });
    body
      .querySelectorAll(".batch-computer-files-input, .batch-computer-folder-input")
      .forEach((input) => {
        input.addEventListener("change", () => {
          queueBatchComputerUpload(input.files);
          input.value = "";
        });
      });
    const dropzone = body.querySelector(".batch-computer-dropzone");
    dropzone?.addEventListener("dragover", (event) => {
      event.preventDefault();
      dropzone.classList.add("is-dragging");
    });
    dropzone?.addEventListener("dragleave", () => {
      dropzone.classList.remove("is-dragging");
    });
    dropzone?.addEventListener("drop", async (event) => {
      event.preventDefault();
      dropzone.classList.remove("is-dragging");
      queueBatchComputerUpload(getDroppedBatchFiles(event.dataTransfer), {
        preserveOrder: true,
        readErrorMessage: "Could not read that folder. Try choosing it instead.",
      });
    });
    renderBatchUploadStrip();
  }

  function isBatchImageFile(file) {
    return (
      file instanceof File &&
      (String(file.type || "").startsWith("image/") ||
        /\.(avif|gif|heic|heif|jpe?g|png|webp)$/i.test(file.name || ""))
    );
  }

  function sortBatchComputerFiles(fileList) {
    const files = Array.from(fileList || []).filter(isBatchImageFile);
    if (
      !files.some(
        (file) => file.webkitRelativePath || file.__quickvintRelativePath,
      )
    ) {
      return files;
    }
    return files.sort((a, b) =>
      String(
        a.webkitRelativePath || a.__quickvintRelativePath || a.name || "",
      ).localeCompare(
        String(
          b.webkitRelativePath || b.__quickvintRelativePath || b.name || "",
        ),
        undefined,
        { numeric: true, sensitivity: "base" },
      ),
    );
  }

  function readDroppedBatchEntry(entry) {
    if (entry?.isFile) {
      return new Promise((resolve, reject) => {
        entry.file((file) => {
          Object.defineProperty(file, "__quickvintRelativePath", {
            configurable: true,
            value: String(entry.fullPath || file.name || "").replace(/^\//, ""),
          });
          resolve([file]);
        }, reject);
      });
    }
    if (!entry?.isDirectory) return Promise.resolve([]);

    const reader = entry.createReader();
    return new Promise((resolve, reject) => {
      const entries = [];
      const readNext = () => {
        reader.readEntries((batch) => {
          if (batch.length) {
            entries.push(...batch);
            readNext();
            return;
          }
          Promise.all(entries.map(readDroppedBatchEntry))
            .then((groups) => resolve(groups.flat()))
            .catch(reject);
        }, reject);
      };
      readNext();
    });
  }

  async function getDroppedBatchFiles(dataTransfer) {
    const entries = Array.from(dataTransfer?.items || [])
      .map((item) => item.webkitGetAsEntry?.())
      .filter(Boolean);
    if (!entries.length) return Array.from(dataTransfer?.files || []);
    const groups = await Promise.all(
      entries.map(async (entry) => {
        const files = await readDroppedBatchEntry(entry);
        return entry.isDirectory
          ? sortBatchComputerFiles(files)
          : files.filter(isBatchImageFile);
      }),
    );
    return groups.flat();
  }

  function queueBatchComputerUpload(
    files,
    { preserveOrder = false, readErrorMessage = "" } = {},
  ) {
    if (batchComputerUploadPromise || batchInputSource) return;
    const modal = document.getElementById(BATCH_MODAL_ID);
    const sourceSessionId = batchUploadSessionId;
    const pendingFiles = files instanceof Promise ? files : Array.from(files || []);
    const upload = Promise.resolve(pendingFiles)
      .then((resolvedFiles) => {
        if (
          document.getElementById(BATCH_MODAL_ID) !== modal ||
          batchUploadSessionId !== sourceSessionId
        ) {
          return;
        }
        return startBatchComputerUpload(resolvedFiles, { preserveOrder });
      })
      .catch((error) => {
        if (
          readErrorMessage &&
          document.getElementById(BATCH_MODAL_ID) === modal &&
          batchUploadSessionId === sourceSessionId
        ) {
          showToast(readErrorMessage, "error");
          return;
        }
        console.error("Batch computer upload error:", error);
      });
    batchComputerUploadPromise = upload;
    upload
      .finally(() => {
        if (batchComputerUploadPromise === upload) {
          batchComputerUploadPromise = null;
        }
      });
  }

  function renderBatchComputerUploadProgress(uploaded, total) {
    const panel = document.querySelector(
      `#${BATCH_MODAL_ID} .batch-source-computer`,
    );
    if (!panel) return;
    panel.classList.add("is-uploading");
    panel
      .querySelectorAll(".batch-choose-files, .batch-choose-folder")
      .forEach((button) => {
        button.disabled = true;
      });

    let progress = panel.querySelector(".batch-computer-progress");
    if (!progress) {
      progress = document.createElement("div");
      progress.className = "batch-computer-progress";
      progress.setAttribute("role", "status");
      progress.setAttribute("aria-live", "polite");
      panel.appendChild(progress);
    }
    const percent = total ? Math.round((uploaded / total) * 100) : 0;
    progress.innerHTML = `
      <span class="batch-computer-progress-icon" aria-hidden="true">${BATCH_ICON_SVG}</span>
      <strong>${batchLocale() === "en" ? `Uploading ${photoTotal(total)}` : batchText("adding")}</strong>
      <span>${batchLocale() === "en" ? `${uploaded} of ${total} uploaded` : `${uploaded}/${total}`}</span>
      <span class="batch-computer-progress-track" aria-hidden="true">
        <span style="width: ${percent}%"></span>
      </span>
    `;
  }

  function lockBatchComputerControlsForPhone() {
    const panel = document.querySelector(
      `#${BATCH_MODAL_ID} .batch-source-computer`,
    );
    const grid = panel?.closest(".batch-source-grid");
    const sourceCopy = grid?.querySelector(".batch-source-copy");
    if (!grid || !sourceCopy) return;
    batchInputSource = "phone";

    const receiving = document.createElement("section");
    receiving.className = "batch-phone-receiving batch-wait-panel";
    receiving.setAttribute("role", "status");
    receiving.setAttribute("aria-live", "polite");
    receiving.setAttribute("aria-busy", "true");
    receiving.innerHTML = `<div class="batch-phone-receiving-content">${treadmillLoaderHtml()}</div>`;
    receiving
      .querySelector(".batch-phone-receiving-content")
      ?.appendChild(sourceCopy);
    grid.replaceWith(receiving);
  }

  function lockBatchPhoneControlsForComputer() {
    const panel = document.querySelector(
      `#${BATCH_MODAL_ID} .batch-source-phone`,
    );
    if (!panel) return;
    panel.classList.add("is-computer-locked");
    panel.setAttribute("aria-disabled", "true");
    const title = panel.querySelector(".batch-wait-title");
    const copy = panel.querySelector(".batch-wait-copy");
    if (title) title.textContent = batchText("viaComputer");
    if (copy) copy.textContent = batchText("uploading");
  }

  async function startBatchComputerUpload(fileList, { preserveOrder = false } = {}) {
    if (batchInputSource === "phone") return;
    const files = preserveOrder
      ? Array.from(fileList || []).filter(isBatchImageFile)
      : sortBatchComputerFiles(fileList);
    if (!files.length) {
      showToast(batchLocale() === "en" ? "Add image files to continue." : batchText("choose"), "info");
      return;
    }

    if (guestListing() && files.length > 20) {
      showToast(batchText("firstLimit"), "info");
      return;
    }
    const qrSessionId = batchUploadSessionId;
    const sessionId = generateSessionId();
    const uploadAccountId = batchAuthUserId;
    const modal = document.getElementById(BATCH_MODAL_ID);
    const abortController = new AbortController();
    batchComputerUploadAbortController = abortController;
    batchInputSource = "computer";
    batchUploadSessionId = sessionId;
    if (modal) modal.dataset.sessionId = sessionId;
    lockBatchPhoneControlsForComputer();
    if (batchPollInterval) {
      clearInterval(batchPollInterval);
      batchPollInterval = null;
    }
    if (qrSessionId) {
      sendMessage({
        type: "PROXY_FETCH",
        url: `${PHONE_UPLOAD_API}?action=cleanup&v=2&reason=cancelled&sessionId=${qrSessionId}`,
        options: {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        },
      });
    }

    try {
      if (guestListing()) {
        // Keep desktop originals local until the seller explicitly starts the first draft.
        batchRemoteFiles = files.map((file, order) => {
          const url = URL.createObjectURL(file);
          batchLocalUrls.add(url);
          return {key:generateSessionId(), name:file.name, order, url};
        });
        batchRemoteFileKeys = new Set(batchRemoteFiles.map(getPhoneUploadFileKey));
        batchIsComplete = true;
        renderBatchGroupingPhase();
        return;
      }
      let uploadedCount = 0;
      renderBatchComputerUploadProgress(uploadedCount, files.length);
      await mapWithConcurrency(
        files,
        MANUAL_STORAGE_UPLOAD_CONCURRENCY,
        async (file, order) => {
          const result = await uploadManualFileToTempStorage(
            sessionId,
            file,
            order,
            abortController.signal,
          );
          uploadedCount += 1;
          renderBatchComputerUploadProgress(uploadedCount, files.length);
          return result;
        },
      );
      const remoteFiles = await listTempStorageFiles(
        sessionId,
        abortController.signal,
      );
      if (remoteFiles.length !== files.length) {
        throw new Error("Could not upload every photo.");
      }
      if (
        batchUploadSessionId !== sessionId ||
        !document.getElementById(BATCH_MODAL_ID)
      ) {
        return;
      }

      batchRemoteFiles = remoteFiles;
      batchRemoteFileKeys = new Set(
        remoteFiles.map(getPhoneUploadFileKey).filter(Boolean),
      );
      batchFetchedCount = remoteFiles.length;
      batchLastFileCount = remoteFiles.length;
      batchLastFileChangeAt = Date.now();
      batchSignedUrlsListedAt = Date.now();
      batchIsComplete = true;
      preloadBatchImages(remoteFiles);
      renderBatchGroupingPhase();
    } catch (error) {
      if (
        batchUploadSessionId !== sessionId ||
        !document.getElementById(BATCH_MODAL_ID)
      ) {
        return;
      }

      sendMessage({
        type: "PROXY_FETCH",
        url: `${PHONE_UPLOAD_API}?action=cleanup&sessionId=${sessionId}`,
        options: {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        },
      });
      batchInputSource = null;
      batchRemoteFiles = [];
      batchRemoteFileKeys = new Set();
      batchIsComplete = false;
      const retrySessionId = generateSessionId();
      batchUploadSessionId = retrySessionId;
      const currentModal = document.getElementById(BATCH_MODAL_ID);
      if (currentModal) currentModal.dataset.sessionId = retrySessionId;
      renderBatchUploadPhase(retrySessionId);
      const panel = document.querySelector(
        `#${BATCH_MODAL_ID} .batch-source-computer`,
      );
      panel?.insertAdjacentHTML(
        "afterbegin",
        '<div class="batch-computer-error" role="alert">Could not upload every photo. Try again.</div>',
      );
      startBatchPolling(retrySessionId);
      trackGrowthEvent("batch_computer_upload_error", {
        sessionId,
        photoCount: files.length,
        message: error?.message || String(error),
        fileCount: files.length,
      }, uploadAccountId);
    } finally {
      if (batchComputerUploadAbortController === abortController) {
        batchComputerUploadAbortController = null;
      }
    }
  }

  function renderBatchUploadStrip() {
    const status = document.querySelector(`#${BATCH_MODAL_ID} .batch-status`);
    const groupButton = document.querySelector(`#${BATCH_MODAL_ID} .batch-group`);
    const title = document.querySelector(`#${BATCH_MODAL_ID} .batch-wait-title`);
    const copy = document.querySelector(`#${BATCH_MODAL_ID} .batch-wait-copy`);
    if (!title || !copy) return;

    const receivedCount = Math.max(batchLastFileCount, batchRemoteFiles.length);
    const isStale =
      !batchIsComplete &&
      receivedCount > 0 &&
      Date.now() - batchLastFileChangeAt > BATCH_UPLOAD_STALE_MS;
    const isFinalizing =
      !batchIsComplete &&
      batchExpectedCount > 0 &&
      receivedCount === batchExpectedCount;
    const receiving = document.querySelector(
      `#${BATCH_MODAL_ID} .batch-phone-receiving`,
    );
    receiving?.classList.toggle("is-stale", isStale);
    receiving?.setAttribute(
      "aria-busy",
      String(!batchIsComplete && !isStale),
    );

    if (status) {
      status.classList.toggle("done", batchIsComplete && receivedCount > 0);
      status.classList.toggle("warning", isStale);
      status.textContent = batchLocale() !== "en"
        ? `${batchText(batchIsComplete ? "ready" : isStale ? "checkPhone" : "receiving")} · ${receivedCount}`
        : batchIsComplete
        ? receivedCount
          ? `${receivedCount} ready`
          : "No photos"
        : receivedCount
          ? isStale
            ? "Connection paused"
            : `${receivedCount} received`
          : batchExpectedCount
            ? `0 of ${batchExpectedCount} received`
            : batchText("waiting");
    }

    const previousCount = Number(title.dataset.receivedCount || "0");
    const countChanged = receivedCount > 0 && receivedCount !== previousCount;
    title.dataset.receivedCount = String(receivedCount);

    if (batchLocale() !== "en" && (batchIsComplete || receivedCount || batchExpectedCount)) {
      const label = batchIsComplete ? batchText("ready") : isStale ? batchText("checkPhone")
        : isFinalizing ? batchText("prepare") : batchText("receiving");
      title.innerHTML = batchIsComplete && !receivedCount ? listingText("No photos") :
        `${label} · <span class="batch-count-number">${receivedCount}</span>${batchExpectedCount ? "/" + batchExpectedCount : ""}`;
    } else if (batchIsComplete) {
      title.innerHTML = receivedCount
        ? `<span class="batch-count-number">${receivedCount}</span> photo${receivedCount === 1 ? "" : "s"} ready`
        : "No photos received";
    } else if (receivedCount) {
      if (isStale) {
        title.innerHTML = `Check phone (<span class="batch-count-number">${receivedCount}</span> received)`;
      } else if (isFinalizing) {
        title.textContent = `Finalizing ${receivedCount} photo${receivedCount === 1 ? "" : "s"}…`;
      } else {
        title.innerHTML = `Receiving <span class="batch-count-number">${receivedCount}</span> photo${receivedCount === 1 ? "" : "s"}<span class="waiting-dots" aria-hidden="true"><span>.</span><span>.</span><span>.</span></span>`;
      }
    } else if (batchExpectedCount) {
      title.textContent = `Receiving 0 of ${batchExpectedCount} photos`;
    } else {
      title.textContent = batchText("scan");
    }
    if (countChanged) {
      const countEl = title.querySelector(".batch-count-number");
      countEl?.classList.add("bump");
    }
    copy.textContent = batchIsComplete
      ? receivedCount
        ? batchText("savedGroup")
        : batchText("phoneSelect")
      : receivedCount
        ? isStale
          ? batchText("reopenPhone")
          : isFinalizing
            ? batchLocale() === "en" ? "Preparing your gallery." : batchText("prepareStep")
          : listingText("Keep the phone page open.")
        : batchExpectedCount
          ? listingText("Keep the phone page open.")
          : batchQrLifetime();

    if (groupButton) {
      groupButton.disabled = !batchIsComplete || receivedCount === 0;
      groupButton.hidden = groupButton.disabled;
      groupButton.textContent = receivedCount
        ? batchIsComplete
          ? groupPhotosLabel(receivedCount)
          : batchText("receiving")
        : listingText("Group photos");
    }
  }

  function refreshBatchWaitingState() {
    if (document.querySelector(`#${BATCH_MODAL_ID} .batch-wait-panel`)) {
      renderBatchUploadStrip();
    }
  }

  function maybeAutoOpenBatchGrouping() {
    if (!batchIsComplete || batchRemoteFiles.length === 0) return false;
    if (!document.querySelector(`#${BATCH_MODAL_ID} .batch-wait-panel`)) return false;
    renderBatchGroupingPhase();
    return true;
  }

  function preloadBatchImage(file) {
    const url = file?.url;
    if (!url || batchImagePreloadUrls.has(url)) return;
    batchImagePreloadUrls.add(url);

    const img = new Image();
    img.decoding = "async";
    img.loading = "eager";
    img.src = url;
    batchImagePreloadCache.set(url, img);
  }

  function preloadBatchImages(files = batchRemoteFiles) {
    files.forEach(preloadBatchImage);
  }

  function runAfterBatchRender(callback) {
    let didRun = false;
    const run = () => {
      if (didRun) return;
      didRun = true;
      callback();
    };

    requestAnimationFrame(run);
    window.setTimeout(run, 50);
  }

  function steadyBatchReviewLayout(durationMs = 220) {
    const review = document.querySelector(`#${BATCH_MODAL_ID} .batch-review`);
    if (!review) return;

    const timerKey = "__quickvintReflowTimer";
    const galleryTimerKey = "__quickvintGalleryHeightTimer";
    const gallery = document.querySelector(
      `#${BATCH_MODAL_ID}.organizing .batch-gallery-grid`,
    );
    if (review[timerKey]) {
      clearTimeout(review[timerKey]);
    }
    if (gallery?.[galleryTimerKey]) {
      clearTimeout(gallery[galleryTimerKey]);
    }

    const galleryHeight = gallery?.getBoundingClientRect().height || 0;
    if (galleryHeight) {
      gallery.style.setProperty(
        "--quickvint-batch-gallery-min-height",
        `${Math.round(galleryHeight)}px`,
      );
    }

    review.classList.add("is-reflowing");
    review[timerKey] = window.setTimeout(() => {
      review.classList.remove("is-reflowing");
      review[timerKey] = null;
    }, durationMs);

    if (gallery) {
      gallery[galleryTimerKey] = window.setTimeout(() => {
        gallery.style.removeProperty("--quickvint-batch-gallery-min-height");
        gallery[galleryTimerKey] = null;
      }, durationMs);
    }
  }

  function measureBatchGalleryPositions() {
    const review = document.querySelector(`#${BATCH_MODAL_ID}.organizing .batch-review`);
    if (!review) return new Map();

    const positions = new Map();
    review.querySelectorAll(".batch-photo-wrap:not([hidden])").forEach((wrapper) => {
      const key = wrapper.querySelector(".batch-photo")?.dataset?.photoKey;
      if (!key) return;
      const rect = wrapper.getBoundingClientRect();
      positions.set(key, { left: rect.left, top: rect.top });
    });
    return positions;
  }

  function animateBatchGalleryFromPositions(beforePositions) {
    const review = document.querySelector(`#${BATCH_MODAL_ID}.organizing .batch-review`);
    if (!review || !beforePositions?.size) return;

    const movingItems = [];
    review.querySelectorAll(".batch-photo-wrap:not([hidden])").forEach((wrapper) => {
      const key = wrapper.querySelector(".batch-photo")?.dataset?.photoKey;
      const before = key ? beforePositions.get(key) : null;
      if (!before) return;
      const rect = wrapper.getBoundingClientRect();
      const dx = before.left - rect.left;
      const dy = before.top - rect.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      movingItems.push({ wrapper, dx, dy });
    });

    movingItems.forEach(({ wrapper, dx, dy }) => {
      wrapper.style.transition = "none";
      wrapper.style.transform = `translate(${Math.round(dx)}px, ${Math.round(dy)}px)`;
    });

    requestAnimationFrame(() => {
      movingItems.forEach(({ wrapper }) => {
        wrapper.style.transition = "transform 180ms ease";
        wrapper.style.transform = "";
        window.setTimeout(() => {
          wrapper.style.transition = "";
        }, 200);
      });
    });
  }

  function createBatchPhotoElement(file, index, itemNumber, options = {}) {
    const {
      badgeText = `Listing ${itemNumber}`,
      marked = false,
      onClick = null,
      onDiscard = null,
      selected = false,
    } = options;
    const wrapper = document.createElement("div");
    wrapper.className = "batch-photo-wrap";
    wrapper.classList.toggle("is-grouped", marked);
    wrapper.hidden = marked;
    wrapper.setAttribute("aria-hidden", marked ? "true" : "false");

    const photo = document.createElement("div");
    photo.className = "batch-photo";
    photo.dataset.photoIndex = String(index);
    photo.dataset.photoKey = getPhoneUploadFileKey(file);
    photo.classList.toggle("selected", selected);
    photo.classList.toggle("marked", marked);
    photo.classList.toggle("tap-target", Boolean(onClick) && !marked);
    if (onClick) {
      const select = document.createElement("button");
      select.type = "button";
      select.className = "batch-select-photo";
      select.setAttribute("aria-label", `${batchText("choosePhoto")} ${index + 1}`);
      select.setAttribute("aria-pressed", String(selected));
      photo.appendChild(select);
      photo.addEventListener("click", onClick);
    }
    const img = document.createElement("img");
    img.loading = "eager";
    img.decoding = "async";
    img.fetchPriority = "high";
    img.src = file.url;
    img.alt = `Batch photo ${index + 1}`;
    const badge = document.createElement("span");
    badge.className = "batch-photo-badge";
    badge.textContent = badgeText;
    photo.appendChild(img);
    photo.appendChild(badge);

    if (onDiscard) {
      const discardButton = document.createElement("button");
      discardButton.type = "button";
      discardButton.className = "batch-discard-photo";
      discardButton.setAttribute("aria-label", `${batchText("discardPhoto")} ${index + 1}`);
      discardButton.title = "Discard photo";
      discardButton.textContent = "×";
      discardButton.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        onDiscard();
      });
      photo.appendChild(discardButton);
    }

    if (onClick) {
      const check = document.createElement("span");
      check.className = "batch-select-check";
      check.textContent = selected ? "✓" : "";
      photo.appendChild(check);
    }

    wrapper.appendChild(photo);
    return wrapper;
  }

  function renderBatchGroupingPhase() {
    const body = getBatchBody();
    if (!body) return;
    if (!batchIsComplete) {
      showToast(batchLocale() === "en" ? "Phone upload is still running." : batchText("receiving"), "info");
      renderBatchUploadPhase(batchUploadSessionId);
      return;
    }
    if (!batchRemoteFiles.length) {
      showToast(batchText("noItems"), "error");
      return;
    }
    preloadBatchImages(batchRemoteFiles);
    const modal = document.getElementById(BATCH_MODAL_ID);
    modal?.classList.remove("generating");
    modal?.classList.add("organizing");
    modal?.classList.toggle("batch-preview", Boolean(batchPreviewRevision || batchGenerationCapacity?.requiresPaidBatch));
    const titleEl = document.querySelector(`#${BATCH_MODAL_ID} .batch-title`);
    const subtitleEl = document.querySelector(`#${BATCH_MODAL_ID} .batch-subtitle`);
    if (titleEl) titleEl.textContent = batchPreviewRevision && !guestListing()
      ? batchText("resumeBatch")
      : batchText("organize");
    if (subtitleEl) {
      subtitleEl.hidden = true;
      subtitleEl.textContent = "";
    }
    const topbarEl = document.querySelector(`#${BATCH_MODAL_ID} .batch-topbar`);
    if (topbarEl && !topbarEl.querySelector(".organize-progress")) {
      topbarEl.insertAdjacentHTML(
        "beforeend",
        `
          <div class="organize-status-row" aria-live="polite">
            <div class="organize-nav">
              <button type="button" class="organize-jump-to-photos" aria-controls="quickvint-batch-gallery-section"><span class="organize-photos-label"></span>${BATCH_ARROW_UP_SVG}</button>
              <button type="button" class="organize-jump-to-groups" aria-controls="quickvint-batch-groups-section" hidden><span>${batchText("items")}</span><span class="organize-items-count"></span>${BATCH_ARROW_DOWN_SVG}</button>
            </div>
            <div class="organize-progress" aria-hidden="true">
              <span class="organize-progress-done"></span>
            </div>
          </div>
        `,
      );
    }

    body.innerHTML = `
      <div class="batch-review">
        <section class="batch-gallery-section" id="quickvint-batch-gallery-section" aria-labelledby="quickvint-batch-gallery-title">
          <div class="batch-section-head">
            <div>
              <h3 class="batch-section-title" id="quickvint-batch-gallery-title">${batchText("toGroup")}</h3>
              <p class="batch-section-copy">${batchText("selectOne")}</p>
            </div>
            <span class="batch-gallery-count" aria-live="polite"></span>
          </div>
          <div class="batch-gallery" aria-live="polite">
            <div class="batch-gallery-grid"></div>
            <div class="batch-gallery-empty" hidden>${batchText("allGrouped")}</div>
          </div>
        </section>
        <section class="batch-groups-section" id="quickvint-batch-groups-section" aria-labelledby="quickvint-batch-groups-title">
          <div class="batch-summary-head">
            <div class="batch-summary-title-row">
              <h3 class="batch-section-title" id="quickvint-batch-groups-title">${batchText("items")}</h3>
              <span class="batch-summary-count" aria-live="polite"></span>
            </div>
            <div class="batch-summary-actions">
              <button type="button" class="batch-summary-reset batch-reset-groups is-hidden" hidden aria-hidden="true">${batchText("reset")}</button>
            </div>
          </div>
          <div class="batch-groups-empty">${batchText("empty")}</div>
          <div class="batch-capacity-note">${batchText("checking")}</div>
          <div class="batch-groups" aria-live="polite"></div>
        </section>
      </div>
      <div class="batch-actions">
        <button type="button" class="batch-selection-count"><span class="batch-selection-label"></span>${BATCH_ARROW_UP_SVG}</button>
        <div class="batch-secondary-actions is-hidden" hidden>
          <button type="button" class="footer-control batch-clear-selection is-hidden" hidden aria-hidden="true">${batchText("clear")}</button>
        </div>
        <button type="button" class="primary footer-control batch-mark-group is-hidden" disabled hidden aria-hidden="true">${listingText("Group photos")}</button>
        <div class="batch-photo-cost" hidden>
          <label><input id="al-batch-back" type="checkbox"><span class="batch-back-name"></span><span class="batch-back-cost"></span></label>
          <span class="batch-credit-total" aria-live="polite"></span>
        </div>
        <button type="button" class="primary footer-control batch-start quickvint-generation-action is-hidden" hidden aria-hidden="true">${mirageLoaderSvg("quickvint-mirage-batch")}<span class="label"></span></button>
      </div>
    `;

    body.querySelector(".batch-clear-selection")?.addEventListener("click", () => {
      const selectedKeys = Array.from(batchSelectedPhotoKeys);
      batchSelectedPhotoKeys.clear();
      selectedKeys.forEach(updateBatchPhotoSelectionTile);
      updateBatchGroupingControls();
    });
    body.querySelector(".batch-mark-group")?.addEventListener("click", markSelectedPhotosAsGroup);
    body.querySelector(".batch-reset-groups")?.addEventListener("click", () => {
      steadyBatchReviewLayout();
      const groupedKeys = getMarkedBatchPhotoKeys();
      batchMarkedGroups = [];
      batchSelectedPhotoKeys.clear();
      batchGroupRowById.forEach((row) => row.remove());
      batchGroupRowById.clear();
      const emptyMarkedKeys = new Set();
      groupedKeys.forEach((key) => updateBatchPhotoMarkedTile(key, emptyMarkedKeys));
      updateBatchGroupingControls();
    });
    body.querySelector("#al-batch-back").addEventListener("change", event => {
      batchIncludeBack = event.target.checked;
      updateBatchGroupingControls();
    });
    body.querySelector(".batch-start")?.addEventListener("click", startBatchGeneration);
    const review = body.querySelector(".batch-review");
    const scrollBehavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth";
    const scrollToBatchGallery = () => {
      review?.scrollTo({ top: 0, behavior: scrollBehavior });
      window.setTimeout(() => {
        const targets = [
          body.querySelector(".batch-gallery-section"),
          topbarEl?.querySelector(".organize-jump-to-photos"),
        ].filter(Boolean);
        targets.forEach((target) => target.classList.remove("is-attention"));
        void body.offsetWidth;
        targets.forEach((target) => target.classList.add("is-attention"));
      }, scrollBehavior === "auto" ? 0 : 420);
    };
    topbarEl?.querySelector(".organize-jump-to-photos")?.addEventListener("click", scrollToBatchGallery);
    body.querySelector(".batch-selection-count")?.addEventListener("click", scrollToBatchGallery);
    topbarEl?.querySelector(".organize-jump-to-groups")?.addEventListener("click", () => {
      const groupsSection = body.querySelector(".batch-groups-section");
      if (!review || !groupsSection) return;
      review.scrollTo({
        top:
          review.scrollTop +
          groupsSection.getBoundingClientRect().top -
          review.getBoundingClientRect().top,
        behavior: scrollBehavior,
      });
    });
    buildBatchGroupingGallery();
    if (!guestListing()) refreshBatchGenerationCapacity();
  }

  function buildBatchGroupingGallery() {
    const gallery = document.querySelector(`#${BATCH_MODAL_ID} .batch-gallery`);
    const galleryGrid = gallery?.querySelector(".batch-gallery-grid");
    const groupsEl = document.querySelector(`#${BATCH_MODAL_ID} .batch-groups`);
    if (!gallery || !galleryGrid || !groupsEl) return;

    batchPhotoTileByKey = new Map();
    batchGroupRowById = new Map();
    galleryGrid.textContent = "";
    groupsEl.textContent = "";

    const markedKeys = getMarkedBatchPhotoKeys();
    const fragment = document.createDocumentFragment();
    batchRemoteFiles.forEach((file, index) => {
      const key = getPhoneUploadFileKey(file);
      const tile = createBatchPhotoElement(file, index, batchMarkedGroups.length + 1, {
        badgeText: `#${index + 1}`,
        marked: markedKeys.has(key),
        selected: batchSelectedPhotoKeys.has(key),
        onClick: event => toggleBatchPhotoSelection(key, event.shiftKey),
        onDiscard: () => discardBatchPhoto(key),
      });
      batchPhotoTileByKey.set(key, tile.querySelector(".batch-photo"));
      fragment.appendChild(tile);
    });
    galleryGrid.appendChild(fragment);

    batchMarkedGroups.forEach((group) => renderBatchGroupRow(group));
    updateBatchGroupingControls();
  }

  function appendBatchGroupingFiles(files) {
    const galleryGrid = document.querySelector(
      `#${BATCH_MODAL_ID} .batch-gallery-grid`,
    );
    if (!galleryGrid) return;

    const markedKeys = getMarkedBatchPhotoKeys();
    const fragment = document.createDocumentFragment();
    files.forEach((file) => {
      const key = getPhoneUploadFileKey(file);
      if (!key || batchPhotoTileByKey.has(key)) return;
      const index = getBatchFileIndexByKey(key);
      const tile = createBatchPhotoElement(
        file,
        index,
        batchMarkedGroups.length + 1,
        {
          badgeText: `#${index + 1}`,
          marked: markedKeys.has(key),
          selected: batchSelectedPhotoKeys.has(key),
          onClick: event => toggleBatchPhotoSelection(key, event.shiftKey),
          onDiscard: () => discardBatchPhoto(key),
        },
      );
      batchPhotoTileByKey.set(key, tile.querySelector(".batch-photo"));
      fragment.appendChild(tile);
    });
    galleryGrid.appendChild(fragment);
    updateBatchGroupingControls();
  }

  function getMarkedBatchPhotoKeys() {
    return new Set(batchMarkedGroups.flatMap((group) => group.keys));
  }

  function isBatchPhotoMarked(key) {
    return batchMarkedGroups.some((group) => group.keys.includes(key));
  }

  let batchSelectionAnchor;
  function toggleBatchPhotoSelection(key, range) {
    if (!key || isBatchPhotoMarked(key)) return;
    const anchor = batchSelectedPhotoKeys.has(batchSelectionAnchor) ? getBatchFileIndexByKey(batchSelectionAnchor) : -1;
    const end = getBatchFileIndexByKey(key);
    if (range && anchor >= 0) {
      for (let i = Math.min(anchor, end); i <= Math.max(anchor, end); ++i) {
        const next = getPhoneUploadFileKey(batchRemoteFiles[i]);
        if (isBatchPhotoMarked(next)) continue;
        batchSelectedPhotoKeys.add(next);
        updateBatchPhotoSelectionTile(next);
      }
    } else {
      if (batchSelectedPhotoKeys.has(key)) batchSelectedPhotoKeys.delete(key);
      else batchSelectedPhotoKeys.add(key);
      updateBatchPhotoSelectionTile(key);
    }
    batchSelectionAnchor = key;
    updateBatchGroupingControls();
  }

  function discardBatchPhoto(key) {
    if (!key) return;

    const index = batchRemoteFiles.findIndex(
      (file) => getPhoneUploadFileKey(file) === key,
    );
    if (index < 0) return;

    const beforePositions = measureBatchGalleryPositions();
    steadyBatchReviewLayout();
    batchRemoteFiles.splice(index, 1);
    batchRemoteFileKeys.delete(key);
    batchDiscardedFileKeys.add(key);
    batchSelectedPhotoKeys.delete(key);
    batchLastFileCount = batchRemoteFiles.length;
    batchLastFileChangeAt = Date.now();

    batchMarkedGroups = batchMarkedGroups
      .map((group) => ({
        ...group,
        keys: group.keys.filter((itemKey) => itemKey !== key),
      }))
      .filter((group) => group.keys.length > 0);

    buildBatchGroupingGallery();
    animateBatchGalleryFromPositions(beforePositions);
  }

  function updateBatchPhotoSelectionTile(key) {
    const photo = batchPhotoTileByKey.get(key);
    if (!photo) return;

    const selected = batchSelectedPhotoKeys.has(key);
    photo.classList.toggle("selected", selected);
    photo.querySelector(".batch-select-photo")?.setAttribute("aria-pressed", String(batchSelectedPhotoKeys.has(key)));
    const check = photo.querySelector(".batch-select-check");
    if (check) check.textContent = selected ? "✓" : "";
  }

  function updateBatchPhotoMarkedTile(key, markedKeys = getMarkedBatchPhotoKeys()) {
    const photo = batchPhotoTileByKey.get(key);
    if (!photo) return;

    const marked = markedKeys.has(key);
    photo.classList.toggle("marked", marked);
    photo.classList.toggle("selected", batchSelectedPhotoKeys.has(key));
    photo.querySelector(".batch-select-photo")?.setAttribute("aria-pressed", String(batchSelectedPhotoKeys.has(key)));
    const check = photo.querySelector(".batch-select-check");
    if (check) check.textContent = batchSelectedPhotoKeys.has(key) ? "✓" : "";
    const badge = photo.querySelector(".batch-photo-badge");
    if (badge) badge.textContent = marked ? listingText("Done") : `#${getBatchFileIndexByKey(key) + 1}`;
    const wrapper = photo.closest(".batch-photo-wrap");
    if (wrapper) {
      const timerKey = "__quickvintHiddenTimer";
      if (wrapper[timerKey]) {
        clearTimeout(wrapper[timerKey]);
        wrapper[timerKey] = null;
      }
      wrapper.setAttribute("aria-hidden", marked ? "true" : "false");
      if (marked) {
        wrapper.classList.add("is-grouped");
        wrapper[timerKey] = window.setTimeout(() => {
          if (wrapper.classList.contains("is-grouped")) {
            wrapper.hidden = true;
            updateBatchGroupingControls();
          }
          wrapper[timerKey] = null;
        }, 130);
      } else {
        wrapper.hidden = false;
        runAfterBatchRender(() => {
          wrapper.classList.remove("is-grouped");
        });
      }
    }
  }

  async function fetchBatchGenerationCapacity() {
    const response = await sendMessage({ type: "GET_BATCH_CAPACITY" });
    if (!response?.ok) {
      const error =
        response?.error || "Could not check how many listings are available.";
      return {
        allowed: false,
        available: 0,
        reason:
          response?.reason ||
          (response?.status === 401 ? "auth_required" : "service_unavailable"),
        status: response?.status || null,
        message: error,
        error,
      };
    }

    const capacity = response.capacity;
    const allowed = capacity?.allowed === true;
    const available = Math.max(
      0,
      Math.floor(Number(capacity?.available || 0)),
    );
    if (
      !capacity ||
      typeof capacity.allowed !== "boolean" ||
      (allowed && available === 0)
    ) {
      const error = "Could not verify availability. Please try again.";
      return {
        allowed: false,
        available: 0,
        reason: "service_unavailable",
        message: error,
        error,
      };
    }

    return {
      ...capacity,
      allowed,
      available: allowed ? available : 0,
    };
  }

  async function refreshBatchGenerationCapacity() {
    if (batchCapacityLoading) return;
    batchCapacityLoading = true;
    batchGenerationCapacity = null;
    updateBatchGroupingControls();

    try {
      batchGenerationCapacity = await fetchBatchGenerationCapacity();
    } catch (err) {
      batchGenerationCapacity = {
        allowed: false,
        available: 0,
        message: "Could not check how many listings are available.",
      };
    } finally {
      batchCapacityLoading = false;
      updateBatchGroupingControls();
    }
  }

  function setBatchControlHidden(control, hidden) {
    if (!control) return;
    const timerKey = "__quickvintHiddenTimer";
    if (control[timerKey]) {
      clearTimeout(control[timerKey]);
      control[timerKey] = null;
    }

    if (hidden) {
      control.classList.add("is-hidden");
      control.setAttribute("aria-hidden", "true");
      control[timerKey] = window.setTimeout(() => {
        if (control.classList.contains("is-hidden")) {
          control.hidden = true;
        }
        control[timerKey] = null;
      }, 160);
      return;
    }

    control.hidden = false;
    control.setAttribute("aria-hidden", "false");
    runAfterBatchRender(() => {
      control.classList.remove("is-hidden");
    });
  }

  function getBatchCapacityMessage(available, total, backCredits) {
    if (backCredits) return batchText("backPartial", { credits:backCredits, n:available, total });
    if (batchLocale() === "en" && total - available !== 1)
      return `Generate ${available} of ${total} now. The other ${total - available} groups will stay in this batch.`;
    return batchText("partial", { n:available, total });
  }

  function batchCreditLabel(n, maximum) {
    const locale = batchLocale();
    if (locale === "pl" && !maximum && n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14))
      return `${n} kredyty`;
    if (n > 1 && n <= 4 && (locale === "cs" || locale === "sk")) return (maximum ? "Až " : "") + n + " kredity";
    if (locale === "lt" && !maximum) {
      if (!(n % 10) || (n % 100 >= 11 && n % 100 <= 19)) return `${n} kreditų`;
      if (n % 10 === 1) return `${n} kreditas`;
    }
    if (locale === "hr" && !maximum && n % 10 === 1 && n % 100 !== 11) return `${n} kredit`;
    if (locale === "ro" && n >= 20) return (maximum ? "Până la " : "") + n + " de credite";
    return batchText(maximum ? "maximum" : n === 1 ? "credit" : "credits", { n });
  }

  function updateBatchPhotoCost(actions, groups, ready) {
    const row = actions?.querySelector(".batch-photo-cost");
    const capacity = batchGenerationCapacity;
    const available = capacity?.available ?? groups.length;
    const show = ready && !guestListing() && listingModelReady && listingModelEnabled && !modelPending &&
      capacity?.allowed && !capacity.requiresPaidBatch && groups.some(group => group.length <= 18);
    const locked = available < 2;
    if (!groups.length || (ready && capacity && (!show || locked))) batchIncludeBack = false;
    const plan = AutoListerBatchCredits.plan(groups, show && batchIncludeBack, available);
    if (!row) return plan;
    row.hidden = !show;
    if (show) {
      const copy = window.AutoListerBilling.getCopy(globalThis.AutoListerModelCopy?.getLocale() || document.documentElement.lang);
      const input = row.querySelector("input");
      input.checked = batchIncludeBack;
      input.disabled = locked;
      input.title = locked ? copy.backLocked : copy.backHint;
      row.querySelector(".batch-back-name").textContent = copy.backLabel;
      row.querySelector(".batch-back-cost").textContent = locked ? copy.backNeeds :
        batchText("backEach");
      row.querySelector(".batch-credit-total").textContent = batchCreditLabel(plan.total, batchIncludeBack);
    }
    return plan;
  }

  function updateBatchGroupingControls() {
    const subtitleEl = document.querySelector(`#${BATCH_MODAL_ID} .batch-subtitle`);
    const selectionCount = document.querySelector(
      `#${BATCH_MODAL_ID} .batch-selection-count`,
    );
    const clearButton = document.querySelector(`#${BATCH_MODAL_ID} .batch-clear-selection`);
    const resetButton = document.querySelector(`#${BATCH_MODAL_ID} .batch-reset-groups`);
    const secondaryActions = document.querySelector(
      `#${BATCH_MODAL_ID} .batch-secondary-actions`,
    );
    const markButton = document.querySelector(`#${BATCH_MODAL_ID} .batch-mark-group`);
    const startButton = document.querySelector(`#${BATCH_MODAL_ID} .batch-start`);
    const actions = document.querySelector(`#${BATCH_MODAL_ID} .batch-actions`);
    const review = document.querySelector(`#${BATCH_MODAL_ID} .batch-review`);
    const gallery = document.querySelector(`#${BATCH_MODAL_ID} .batch-gallery`);
    const galleryGrid = gallery?.querySelector(".batch-gallery-grid");
    const galleryCount = document.querySelector(`#${BATCH_MODAL_ID} .batch-gallery-count`);
    const galleryEmpty = document.querySelector(`#${BATCH_MODAL_ID} .batch-gallery-empty`);
    const summaryCount = document.querySelector(`#${BATCH_MODAL_ID} .batch-summary-count`);
    const groupsEmpty = document.querySelector(`#${BATCH_MODAL_ID} .batch-groups-empty`);
    const capacityNote = document.querySelector(`#${BATCH_MODAL_ID} .batch-capacity-note`);
    const progressDone = document.querySelector(`#${BATCH_MODAL_ID} .organize-progress-done`);
    const jumpToPhotos = document.querySelector(`#${BATCH_MODAL_ID} .organize-jump-to-photos`);
    const jumpToGroups = document.querySelector(`#${BATCH_MODAL_ID} .organize-jump-to-groups`);
    const groups = getBatchGroups();
    const markedKeys = getMarkedBatchPhotoKeys();
    const selectedCount = batchSelectedPhotoKeys.size;
    const remainingCount = batchRemoteFiles.length - markedKeys.size;
    batchPhotoTileByKey.forEach((photo, key) => {
      if (markedKeys.has(key)) return;
      const wrapper = photo.closest(".batch-photo-wrap");
      if (!wrapper) return;
      if (wrapper.__quickvintHiddenTimer) {
        clearTimeout(wrapper.__quickvintHiddenTimer);
        wrapper.__quickvintHiddenTimer = null;
      }
      wrapper.hidden = false;
      wrapper.classList.remove("is-grouped");
      wrapper.setAttribute("aria-hidden", "false");
    });
    const visibleGalleryCount = gallery
      ? gallery.querySelectorAll(".batch-photo-wrap:not([hidden])").length
      : remainingCount;
    const groupedPct = batchRemoteFiles.length
      ? Math.round((markedKeys.size / batchRemoteFiles.length) * 100)
      : 0;
    const footerState = selectedCount > 0
      ? "selecting"
      : remainingCount > 0
        ? "browse"
        : groups.length > 0
          ? "ready"
          : "empty";

    if (subtitleEl) {
      subtitleEl.textContent = "";
    }
    const creditPlan = updateBatchPhotoCost(actions, groups, footerState === "ready");
    if (actions) {
      actions.dataset.state = footerState;
    }
    if (jumpToPhotos) {
      jumpToPhotos.disabled = remainingCount === 0;
      const photosLabel = jumpToPhotos.querySelector(".organize-photos-label");
      const directionIcon = jumpToPhotos.querySelector(".batch-direction-icon");
      if (photosLabel) {
        photosLabel.textContent = remainingCount === 0
          ? batchText("allGrouped")
          : batchText("remaining", { n:["en","nl"].includes(batchLocale()) ? photoTotal(remainingCount) : remainingCount });
      }
      if (directionIcon) directionIcon.hidden = remainingCount === 0;
    }
    if (jumpToGroups) {
      jumpToGroups.hidden = groups.length === 0;
      const itemsCount = jumpToGroups.querySelector(".organize-items-count");
      if (itemsCount) itemsCount.textContent = String(groups.length);
    }
    if (progressDone) {
      progressDone.style.width = `${groupedPct}%`;
    }
    if (selectionCount) {
      const selectionLabel = selectionCount.querySelector(".batch-selection-label");
      const directionIcon = selectionCount.querySelector(".batch-direction-icon");
      if (selectionLabel) {
        selectionLabel.textContent = selectedCount
          ? batchText("selected", { n:selectedCount })
          : !batchRemoteFiles.length
            ? batchText("emptyBatch")
            : remainingCount
              ? batchText("selectPrompt")
              : batchText("readyGenerate");
      }
      if (directionIcon) directionIcon.hidden = remainingCount === 0;
      selectionCount.disabled = remainingCount === 0;
      setBatchControlHidden(selectionCount, footerState === "ready");
    }
    if (review) {
      review.classList.toggle("is-all-grouped", remainingCount === 0 && groups.length > 0);
    }
    if (galleryCount) {
      galleryCount.textContent = photoTotal(remainingCount);
    }
    if (galleryEmpty) {
      galleryEmpty.hidden = remainingCount > 0;
    }
    if (galleryGrid) {
      galleryGrid.classList.toggle(
        "is-settling",
        remainingCount === 0 && visibleGalleryCount > 0,
      );
      galleryGrid.classList.toggle(
        "is-empty",
        remainingCount === 0 && visibleGalleryCount === 0,
      );
    }
    if (summaryCount) {
      summaryCount.textContent = String(groups.length);
    }
    if (groupsEmpty) {
      groupsEmpty.hidden = groups.length > 0;
    }
    if (capacityNote) {
      capacityNote.removeAttribute("role");
      capacityNote.classList.remove("warning", "error");
      if (!groups.length) {
        capacityNote.classList.add("is-hidden");
        capacityNote.setAttribute("aria-hidden", "true");
      } else if (batchCapacityLoading) {
        capacityNote.classList.add("is-hidden");
        capacityNote.setAttribute("aria-hidden", "true");
      } else if (!batchGenerationCapacity) {
        capacityNote.classList.add("is-hidden");
        capacityNote.setAttribute("aria-hidden", "true");
      } else {
        const available = Math.max(
          0,
          Math.floor(Number(batchGenerationCapacity.available || 0)),
        );
        if (!batchGenerationCapacity.allowed || available <= 0) {
          capacityNote.classList.remove("is-hidden");
          capacityNote.classList.add("error");
          capacityNote.setAttribute("aria-hidden", "false");
          capacityNote.textContent =
            batchGenerationCapacity.message ||
            "You cannot generate more listings right now.";
        } else if (batchGenerationCapacity.requiresPaidBatch && groups.length > 1) {
          capacityNote.classList.remove("is-hidden");
          capacityNote.setAttribute("aria-hidden", "false");
          capacityNote.textContent = batchText("groupedHint");
        } else if (groups.length > 0 && creditPlan.count < groups.length) {
          capacityNote.classList.remove("is-hidden");
          capacityNote.classList.add("warning");
          capacityNote.setAttribute("aria-hidden", "false");
          capacityNote.textContent = getBatchCapacityMessage(
            creditPlan.count,
            groups.length,
            batchIncludeBack ? available : null,
          );
        } else {
          capacityNote.classList.add("is-hidden");
          capacityNote.setAttribute("aria-hidden", "true");
        }
      }
    }
    if (capacityNote && listingModelEnabled !== false && (selectedCount > 18 || groups.some(group => group.length > 18)) &&
        capacityNote.classList.contains("is-hidden")) {
      capacityNote.classList.remove("is-hidden");
      capacityNote.setAttribute("aria-hidden", "false");
      capacityNote.textContent = batchText("slotLimit");
    }
    if (clearButton) {
      setBatchControlHidden(clearButton, selectedCount === 0);
    }
    if (resetButton) {
      setBatchControlHidden(resetButton, groups.length === 0);
    }
    if (secondaryActions) {
      setBatchControlHidden(
        secondaryActions,
        selectedCount === 0,
      );
    }
    if (markButton) {
      markButton.textContent = groupPhotosLabel(selectedCount);
      if (selectedCount > 20) markButton.textContent = batchText("max20");
      markButton.disabled = selectedCount === 0 || selectedCount > 20;
      setBatchControlHidden(markButton, selectedCount === 0);
    }
    if (startButton) {
      const retryCapacity = batchGenerationCapacity?.reason === "service_unavailable";
      const available = batchGenerationCapacity
        ? Math.max(0, Math.floor(Number(batchGenerationCapacity.available || 0)))
        : null;
      const effectiveCount = creditPlan.count;
      const startLabel = startButton.querySelector(".label");
      if (startLabel) startLabel.textContent = !batchIsComplete
        ? batchText("adding")
        : batchCapacityLoading
          ? batchText("checking")
          : retryCapacity ? batchText("retry")
          : batchGenerationCapacity?.requiresPaidBatch && available > 0
            ? batchText("freeButton")
          : effectiveCount > 0 && effectiveCount < groups.length && batchIncludeBack
            ? batchText("start")
          : effectiveCount > 0 && effectiveCount < groups.length
            ? batchText("partialButton", { n:effectiveCount, total:groups.length })
            : batchGenerateLabel(effectiveCount);
      startButton.disabled =
        !batchIsComplete ||
        batchCapacityLoading ||
        groups.length === 0 ||
        remainingCount > 0 ||
        (!retryCapacity && available !== null && effectiveCount <= 0);
      setBatchControlHidden(
        startButton,
        selectedCount > 0 || groups.length === 0 || remainingCount > 0,
      );
    }
  }

  function markSelectedPhotosAsGroup() {
    const markedKeys = getMarkedBatchPhotoKeys();
    const keys = Array.from(batchSelectedPhotoKeys)
      .filter((key) => !markedKeys.has(key))
      .sort((a, b) => getBatchFileIndexByKey(a) - getBatchFileIndexByKey(b));
    if (!keys.length || keys.length > 20) return;

    const beforePositions = measureBatchGalleryPositions();
    steadyBatchReviewLayout();
    const group = { id: `group-${batchNextGroupId++}`, keys };
    batchMarkedGroups.push(group);
    batchSelectedPhotoKeys.clear();
    trackGrowthEvent("batch_group_created", {
      groupCount: batchMarkedGroups.length,
      photoCount: keys.length,
      totalPhotoCount: batchRemoteFiles.length,
    });
    const nextMarkedKeys = getMarkedBatchPhotoKeys();
    keys.forEach((key) => {
      updateBatchPhotoSelectionTile(key);
      updateBatchPhotoMarkedTile(key, nextMarkedKeys);
    });
    renderBatchGroupRow(group);
    updateBatchGroupingControls();
    window.setTimeout(() => {
      animateBatchGalleryFromPositions(beforePositions);
    }, 145);
  }

  function renderBatchGroupRow(group) {
    const groupsEl = document.querySelector(`#${BATCH_MODAL_ID} .batch-groups`);
    if (!groupsEl || !group?.id) return;

    const groupIndex = batchMarkedGroups.findIndex((item) => item.id === group.id);
    if (groupIndex < 0) return;

    let row = batchGroupRowById.get(group.id);
    const isNewRow = !row;
    if (!row) {
      row = document.createElement("div");
      row.className = "batch-item-card is-entering";
      batchGroupRowById.set(group.id, row);
      groupsEl.appendChild(row);
    }

    const photos = getBatchFilesForKeys(group.keys);
    row.innerHTML = `
      <div class="batch-item-card-head">
        <div>
          <div class="batch-item-title">${batchText("item")} #${groupIndex + 1}</div>
          <span class="batch-item-count">${photoTotal(photos.length)}</span>
        </div>
        <button type="button" class="batch-ungroup" aria-label="${escapeHtml(batchText("ungroup"))} ${batchLocale() === "en" ? "item " : ""}${groupIndex + 1}" title="${escapeHtml(batchText("ungroup"))}">↶</button>
      </div>
      <div class="batch-item-photos"></div>
    `;

    const chips = row.querySelector(".batch-item-photos");
    photos.slice(0, 5).forEach(({ file, index }) => {
      const chip = document.createElement("img");
      chip.className = "batch-thumb-chip";
      chip.loading = "eager";
      chip.decoding = "async";
      chip.src = file.url;
      chip.alt = `Listing ${groupIndex + 1} photo ${index + 1}`;
      chips.appendChild(chip);
    });
    if (photos.length > 5) {
      const more = document.createElement("span");
      more.className = "batch-thumb-more";
      more.textContent = `+${photos.length - 5}`;
      chips.appendChild(more);
    }

    row.querySelector(".batch-ungroup")?.addEventListener("click", () => {
      ungroupBatchGroup(group.id);
    });

    if (isNewRow) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          row.classList.remove("is-entering");
        });
      });
    }
  }

  function rerenderBatchGroupRows() {
    batchMarkedGroups.forEach(renderBatchGroupRow);
  }

  function ungroupBatchGroup(groupId) {
    const groupIndex = batchMarkedGroups.findIndex((group) => group.id === groupId);
    if (groupIndex < 0) return;

    steadyBatchReviewLayout();
    const [group] = batchMarkedGroups.splice(groupIndex, 1);
    trackGrowthEvent("batch_group_removed", {
      groupCount: batchMarkedGroups.length,
      photoCount: group.keys.length,
      totalPhotoCount: batchRemoteFiles.length,
    });
    const row = batchGroupRowById.get(group.id);
    if (row) {
      row.classList.add("is-leaving");
      window.setTimeout(() => row.remove(), 190);
    }
    batchGroupRowById.delete(group.id);
    const markedKeys = getMarkedBatchPhotoKeys();
    group.keys.forEach((key) => updateBatchPhotoMarkedTile(key, markedKeys));
    rerenderBatchGroupRows();
    updateBatchGroupingControls();
  }

  function getBatchFileIndexByKey(key) {
    return batchRemoteFiles.findIndex((file) => getPhoneUploadFileKey(file) === key);
  }

  function getBatchFilesForKeys(keys) {
    return keys
      .map((key) => {
        const index = getBatchFileIndexByKey(key);
        return index >= 0 ? { file: batchRemoteFiles[index], index } : null;
      })
      .filter(Boolean)
      .sort((a, b) => a.index - b.index);
  }

  function getBatchGroupsWithKeys() {
    return batchMarkedGroups
      .map((group) =>
        group.keys
          .slice()
          .sort((a, b) => getBatchFileIndexByKey(a) - getBatchFileIndexByKey(b))
          .map((key) => {
            const index = getBatchFileIndexByKey(key);
            const file = index >= 0 ? batchRemoteFiles[index] : null;
            return { file, key, index };
          })
          .filter(({ file }) => file),
      )
      .filter((group) => group.length > 0);
  }

  function getBatchGroups() {
    if (!batchRemoteFiles.length) return [];
    return getBatchGroupsWithKeys().map((group) =>
      group.map(({ file }) => file),
    );
  }

  let guestCheckoutTimer;
  let checkoutChecking = false;
  let pendingCheckout = false;
  let pendingGuestBatch = null;
  function watchGuestCheckout() {
    pendingCheckout = true;
    clearTimeout(guestCheckoutTimer);
    guestCheckoutTimer = setTimeout(() => {
      if (!document.hidden) void checkGuestCheckout();
    }, 5000);
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && pendingCheckout) void checkGuestCheckout();
  });

  let checkoutReturned = false;
  function showPaymentConfirmation() {
    const paywall = document.querySelector("#quickvint-toast.paywall.visible:is(:has(.al-checkout-host),.batch-topup)");
    if (!paywall) return;
    // The return only signals navigation. Remove payment actions while we
    // wait for independent confirmation, including after a listing reload.
    paywall.querySelector(".al-host")?.remove();
    paywall.querySelector(".al-existing-account")?.remove();
    const title = paywall.querySelector(".paywall-title");
    title.setAttribute("role","status");
    title.textContent = listingText("Confirming payment…");
    paywall.querySelector(".paywall-kicker")?.remove();
    positionAnchoredFloatingCard(paywall, getPromptAnchorInput(), 430);
  }

  async function checkGuestCheckout({restoreCheckout = false} = {}) {
    if (checkoutChecking || !/^\/items\/new\/?$/.test(location.pathname)) return false;
    checkoutChecking = true;
    let owner = batchAuthUserId;
    try {
      const state = await sendMessage({type:"GUEST_CHECKOUT_STATUS",ownerId:owner,restoreCheckout});
      if (state?.claimed && state.ownerId && !owner) {
        // The worker has just activated a paid, device-only session. Storage
        // notifications may reach this listing just after the claim response.
        for (let attempt=0; !batchAuthUserId && attempt<30; attempt++)
          await new Promise(resolve => setTimeout(resolve, 50));
        owner = state.ownerId;
      }
      if (owner !== batchAuthUserId) return false;
      if (!state?.ok && !state?.paid) {
        if (pendingCheckout) watchGuestCheckout();
        return false;
      }
      pendingCheckout = !!state.pending;
      pendingGuestBatch = pendingCheckout && state.remaining > 0 && !owner ? state : null;
      if (!pendingCheckout) checkoutReturned = false;
      if (state.claimed) {
        clearTimeout(guestCheckoutTimer);
        pendingCheckout = false;
        document.querySelector("#quickvint-toast.paywall .paywall-close")?.click();
        if (state.singleTopUp) {
          showToast(listingText("Payment confirmed. Click Generate to continue."), "success");
          return true;
        }
        if (state.continuation === "topup" || state.settledBatchId) {
          if (state.continuation === "topup" && await continuePaidBatch({...state, origin:location.origin})) return true;
          // Payment still belongs to the buyer after an intentional stop or
          // an old checkout. Never start a different queue or a single item.
          const {recovery} = await getSavedBatchRecovery() || {};
          if (owner === batchAuthUserId && !isBusy && !document.getElementById(BATCH_MODAL_ID) &&
              recovery?.batchId === (state.settledBatchId || state.batchId) && recovery.status === "paused")
            showBatchRecovery(recovery);
          return true;
        }
        const saved = await sendMessage({type:"BATCH_PREVIEW_LOAD",ownerId:owner});
        if (saved?.groups?.length) {
          const resume = saved.firstCompleted === true && state.continuation === "batch" && state.ownerId === owner &&
            !!state.previewRevision && state.previewRevision === saved.revision;
          let capacity = await fetchBatchGenerationCapacity();
          if (resume && capacity.reason === "service_unavailable") {
            await new Promise(resolve => setTimeout(resolve, 750));
            if (owner !== batchAuthUserId || !/^\/items\/new\/?$/.test(location.pathname)) return true;
            capacity = await fetchBatchGenerationCapacity();
          }
          if (owner === batchAuthUserId && capacity?.allowed && !capacity.requiresPaidBatch && capacity.available > 0)
            await openGroupedPreview(saved, capacity, resume);
          else if (owner === batchAuthUserId)
            showToast(listingText("Payment received. Open Batch to resume when credits appear."), "info");
        } else showToast(listingText("Payment confirmed. Click Generate to continue."), "success");
        return true;
      }
      if (!state.paid) {
        if (pendingCheckout) watchGuestCheckout();
        if (restoreCheckout && state.topupPending && state.singleTopUp) {
          await showLimitPaywall({limitCode:"free_lifetime_limit", currentTier:"free", openCheckout:state});
          if (checkoutReturned || state.confirming) showPaymentConfirmation();
          return true;
        }
        if (restoreCheckout && state.topupPending) {
          const {recovery} = await getSavedBatchRecovery() || {};
          if (owner === batchAuthUserId && recovery?.ownerId === owner && recovery.batchId === state.batchId &&
              recovery.status === "paused" && !recovery.discardRequested && recovery.total > recovery.completedCount) {
            await showLimitPaywall({limitCode:"paid_batch_required", currentTier:"free", resumeBatchId:state.batchId,
              savedItems:recovery.total - recovery.completedCount, openCheckout:state});
            if (checkoutReturned || state.confirming) showPaymentConfirmation();
            return true;
          }
        }
        return false;
      }
      clearTimeout(guestCheckoutTimer);
      if (state.error === "unavailable" && state.pending) watchGuestCheckout();
      if (document.querySelector("#quickvint-toast.visible .al-verify") && !owner) return true;
      const needsLogin = ["account_mismatch", "sign_in_required"].includes(state.error);
      const conflict = state.error === "subscription_conflict";
      const verification = {
        message: needsLogin
          ? listingText("Use your checkout email to restore this purchase.")
          : conflict ? listingText("This account already has a subscription. Contact support before paying again.")
          : listingText("We’re still confirming your purchase. Don’t pay again."),
        label: needsLogin ? listingText("Sign in")
          : conflict ? listingText("Close") : listingText("Try again"),
        action: needsLogin ? () => openSignInPopup("signed_out_cta")
          : conflict ? () => document.querySelector("#quickvint-toast .paywall-close")?.click()
          : () => void checkGuestCheckout(),
      };
      await showLimitPaywall({limitCode:"paid_batch_required", currentTier:"free", verification});
      return true;
    } finally {
      checkoutChecking = false;
      if (owner !== batchAuthUserId) void checkGuestCheckout({restoreCheckout:true});
    }
  }

  async function showGuestPlans(mode, remaining = 0, previewRevision = null) {
    if (await checkGuestCheckout() || !guestListing()) return;
    if (pendingGuestBatch) return showLimitPaywall({
      limitCode:"paid_batch_required", currentTier:"free",
      savedItems:pendingGuestBatch.remaining, openCheckout:pendingGuestBatch,
    });
    if (mode === "batch" && !remaining) {
      const saved = await sendMessage({type:"BATCH_PREVIEW_LOAD",ownerId:null});
      // A receipt without an advanced queue can mean the first draft was
      // interrupted after generation. Ask for review instead of repeating it.
      remaining = saved?.firstCompleted ? saved.groups?.length || 0 : 0;
      if (remaining) previewRevision = saved.revision;
    }
    if (guestListing()) return showLimitPaywall({
      limitCode:mode === "batch" ? "paid_batch_required" : "free_lifetime_limit",
      currentTier:"free", savedItems:remaining, previewRevision,
    });
  }

  function showPaidBatchPlans(resumeBatchId = null, savedItems = 0, currentTier = "free", remainingCredits = 0) {
    const limitCode = currentTier && currentTier !== "free" ? "monthly_limit" : "paid_batch_required";
    return showLimitPaywall({limitCode, currentTier, resumeBatchId, savedItems, remainingCredits});
  }

  async function showBatchCapacityBlocked(capacity = {}) {
    if (capacity.reason === "service_unavailable" || capacity.reason === "auth_required") {
      showToast(capacity.message || "Could not check availability. Try again.", "error");
      return;
    }
    const pricingUrl = await getPricingUrl();
    const limitMessage = buildLimitMessage({
      code: capacity.reason,
      currentTier: capacity.tier,
      nextTier: capacity.nextTier,
      error: capacity.message || capacity.error,
    });

    if (limitMessage.paywall && pricingUrl) {
      showLimitPaywall({
        title: limitMessage.title || "Usage limit reached",
        message: limitMessage.message,
        options: limitMessage.options,
        trustNote: limitMessage.trustNote,
        actionText: limitMessage.actionText,
        actionUrl: pricingUrl,
        secondaryActionText: limitMessage.secondaryActionText,
        secondaryActionUrl: pricingUrl,
        limitCode: capacity.reason,
        currentTier: capacity.tier,
      });
      return;
    }

    showToast(
      limitMessage.message ||
        capacity.message ||
        "You do not have enough listings available right now.",
      "error",
      pricingUrl && limitMessage.actionText
        ? {
            text: limitMessage.actionText,
            url: pricingUrl,
            secondaryText: limitMessage.secondaryActionText,
            secondaryUrl: limitMessage.secondaryActionUrl,
          }
        : null,
      true,
      capacity.reason === "account_paused",
    );
  }

  function normalizeBatchRemoteFiles(files) {
    // Orderless legacy listings already arrive in manifest order. Sorting by
    // display name here would change the manifest used to verify signatures.
    if (files.every(file => file?.order == null)) return files.slice();
    return files
      .slice()
      .sort((a, b) => {
        const orderA = Number.isFinite(Number(a.order)) ? Number(a.order) : Number.MAX_SAFE_INTEGER;
        const orderB = Number.isFinite(Number(b.order)) ? Number(b.order) : Number.MAX_SAFE_INTEGER;
        return orderA - orderB || String(a.name || "").localeCompare(String(b.name || ""));
      });
  }

  async function refreshBatchRemoteFilesForGeneration(sessionId) {
    const recoveryQuery = batchInputSource === "computer"
      ? ""
      : "&v=2&includeUrls=1&fromOrder=0";
    const response = await sendMessage({
      type: "PROXY_FETCH",
      url: `${PHONE_UPLOAD_API}?sessionId=${sessionId}${recoveryQuery}&t=${Date.now()}`,
      options: { method: "GET" },
    });
    if (!response?.ok) {
      throw new Error("Could not refresh uploaded photos.");
    }

    const data =
      typeof response.data === "string"
        ? JSON.parse(response.data)
        : response.data;
    const files = Array.isArray(data?.files)
      ? normalizeBatchRemoteFiles(data.files).filter(
          (file) =>
            !isPhoneUploadSessionMarkerFile(file) &&
            !batchDiscardedFileKeys.has(getPhoneUploadFileKey(file)),
        )
      : [];
    const refreshedKeys = new Set(files.map(getPhoneUploadFileKey).filter(Boolean));
    const missingGroupedFile = batchMarkedGroups.some((group) =>
      group.keys.some((key) => !refreshedKeys.has(key)),
    );

    if (!files.length || missingGroupedFile) {
      throw new Error("Uploaded photos are no longer available.");
    }

    batchRemoteFiles = files;
    batchRemoteFileKeys = refreshedKeys;
    batchFetchedCount = Number(data?.count || files.length);
    batchIsComplete = batchInputSource === "computer"
      ? files.length > 0
      : Number(data?.expectedCount || 0) > 0 &&
        Number(data?.count || 0) === Number(data?.expectedCount || 0);
    batchSignedUrlsListedAt = Date.now();
  }

  function getBatchSignedUrlRefreshAfterMs() {
    const estimatedBatchDurationMs =
      Math.max(1, batchMarkedGroups.length) * BATCH_ESTIMATED_ITEM_DURATION_MS;
    return Math.max(
      0,
      BATCH_SIGNED_URL_TTL_MS -
        BATCH_SIGNED_URL_REFRESH_SAFETY_MS -
        estimatedBatchDurationMs,
    );
  }

  function shouldRefreshBatchSignedUrlsForGeneration() {
    return (
      !batchSignedUrlsListedAt ||
      Date.now() - batchSignedUrlsListedAt >= getBatchSignedUrlRefreshAfterMs()
    );
  }

  function renderBatchPollError(sessionId, response) {
    if (
      batchUploadSessionId !== sessionId ||
      (response?.status !== 410 && response?.status !== 404)
    ) {
      return;
    }

    const title = document.querySelector(`#${BATCH_MODAL_ID} .batch-wait-title`);
    const copy = document.querySelector(`#${BATCH_MODAL_ID} .batch-wait-copy`);
    if (!title || !copy) return;

    title.textContent = batchText(response.status === 404 ? "unavailable" : "expiredUpload");
    copy.textContent =
      response.status === 404
        ? batchText("invalidLink")
        : batchText("expiredPhotos");
    const restart = document.createElement("button");
    restart.type = "button";
    restart.className = "batch-upload-restart";
    restart.textContent = listingText("Start new upload");
    restart.addEventListener("click", () => {
      closeBatchModal({ cleanup: false });
      document.getElementById(BATCH_BTN_ID)?.click();
    });
    copy.append(" ", restart);
    if (batchPollInterval) {
      clearInterval(batchPollInterval);
      batchPollInterval = null;
    }
  }

  function renderBatchAppendStatus(receivedCount, expectedCount) {
    const modal = document.getElementById(BATCH_MODAL_ID);
    const subtitle = modal?.querySelector(".batch-subtitle");
    if (!modal?.classList.contains("organizing") || !subtitle) return;
    const ready =
      batchIsComplete &&
      expectedCount > 0 &&
      receivedCount === expectedCount;
    subtitle.hidden = ready;
    subtitle.textContent = ready
      ? ""
      : batchLocale() === "en" ? `Adding ${receivedCount} of ${expectedCount} photos from phone…`
      : `${batchText("receiving")} · ${receivedCount}/${expectedCount}`;
    updateBatchGroupingControls();
  }

  function startBatchPolling(sessionId) {
    if (batchPollInterval) {
      clearInterval(batchPollInterval);
      batchPollInterval = null;
    }
    const receivedKeys = [];
    const poll = async () => {
      if (isBatchPollInFlight || batchUploadSessionId !== sessionId) return;

      try {
        isBatchPollInFlight = true;
        const response = await sendMessage({
          type: "PROXY_FETCH",
          url: `${PHONE_UPLOAD_API}?sessionId=${sessionId}&v=2&readyUrlsFromOrder=${batchFetchedCount}&t=${Date.now()}`,
          options: { method: "GET" },
        });
        if (batchUploadSessionId !== sessionId) return;
        if (!response?.ok) {
          renderBatchPollError(sessionId, response);
          return;
        }

        const data =
          typeof response.data === "string"
            ? JSON.parse(response.data)
            : response.data;
        const metadataFiles = Array.isArray(data.files)
          ? normalizeBatchRemoteFiles(data.files)
          : [];
        const expectedCount = Number(data.expectedCount ?? data.count ?? 0);
        batchExpectedCount = Math.max(batchExpectedCount, expectedCount || 0);
        if (batchExpectedCount && !batchInputSource) {
          lockBatchComputerControlsForPhone();
        }
        const waveReady = hasContiguousPhoneWave(metadataFiles, expectedCount) &&
          receivedKeys.every((key, index) => key === phoneWaveKey(metadataFiles[index]));
        batchIsComplete = waveReady && batchFetchedCount === expectedCount;
        if (metadataFiles.length !== batchLastFileCount) {
          batchLastFileCount = metadataFiles.length;
          batchLastFileChangeAt = Date.now();
        }
        const newFiles = [];
        if (
          expectedCount > batchFetchedCount && waveReady
        ) {
          const waveStart = batchFetchedCount;
          const signedWave = await getSignedPhoneUploadWave(
            sessionId, waveStart, metadataFiles,
          );
          if (batchUploadSessionId !== sessionId) return;
          if (
            signedWave.length !== expectedCount - waveStart ||
            signedWave.some((file) => !file.url)
          ) {
            throw new Error("Could not prepare every received batch photo.");
          }
          receivedKeys.push(...signedWave.map(phoneWaveKey));
          batchFetchedCount = expectedCount;
          signedWave.forEach((file) => {
            const key = getPhoneUploadFileKey(file);
            if (
              !key ||
              batchRemoteFileKeys.has(key) ||
              batchDiscardedFileKeys.has(key)
            ) {
              return;
            }
            batchRemoteFileKeys.add(key);
            batchRemoteFiles.push(file);
            newFiles.push(file);
          });
          batchRemoteFiles = normalizeBatchRemoteFiles(batchRemoteFiles);
          batchSignedUrlsListedAt = Date.now();
          batchIsComplete = true;
        }

        preloadBatchImages(newFiles);

        const openedGrouping = maybeAutoOpenBatchGrouping();

        if (!openedGrouping && newFiles.length > 0) {
          appendBatchGroupingFiles(newFiles);
        }

        if (!openedGrouping) {
          refreshBatchWaitingState();
        }
        renderBatchAppendStatus(metadataFiles.length, batchExpectedCount);
      } catch (err) {
        console.error("Batch polling error:", err);
        refreshBatchWaitingState();
      } finally {
        isBatchPollInFlight = false;
      }
    };

    poll();
    batchPollInterval = setInterval(poll, BATCH_POLL_INTERVAL_MS);
  }

  function previewFile({name, dataUrl}) {
    const data = atob(dataUrl.slice(dataUrl.indexOf(",") + 1));
    return new File([Uint8Array.from(data, c => c.charCodeAt(0))], name, {type:"image/jpeg"});
  }

  async function openGroupedPreview(saved, capacity, resume = false) {
    if (!saved?.groups?.length || saved.ownerId !== batchAuthUserId ||
        document.getElementById(BATCH_MODAL_ID) || isBusy) return;
    resetBatchState();
    batchPreviewRevision = saved.revision;
    batchDisplayOffset = saved.firstCompleted ? 1 : 0;
    batchGenerationCapacity = capacity;
    batchInputSource = "computer";
    batchUploadSessionId = generateSessionId();
    batchIsComplete = true;
    for (const group of saved.groups) {
      const keys = [];
      for (const photo of group) {
        const url = URL.createObjectURL(previewFile(photo));
        batchLocalUrls.add(url);
        const key = generateSessionId();
        keys.push(key);
        batchRemoteFileKeys.add(key);
        batchRemoteFiles.push({key, url, name:photo.name, order:batchRemoteFiles.length});
      }
      batchMarkedGroups.push({id:"group-" + batchNextGroupId++, keys});
    }
    createBatchModal(batchUploadSessionId, true);
    if (resume) {
      // The seller already grouped and submitted these photos before checkout.
      return startBatchGeneration({paidCapacity: capacity});
    }
    renderBatchGroupingPhase();
  }

  async function fillGuestBatchItem(group) {
    if (!guestListing() || guestDraftUsed || isBusy || !isEmptyDraftForm() ||
        !Array.isArray(group) || !group.length || group.length > 20) return {ok:false};
    const files = group.map(previewFile);
    const grid = document.querySelector(SELECTORS.mediaGrid);
    const task = {controller:new AbortController()};
    isBusy = true;
    updateButtonUI();
    try {
      const since = performance.now();
      task.stopPhotoInput = observeBatchPhotoInput(task);
      task.photoTiming = AutoListerFlowEvidence.watchPhotoRequests?.(since);
      if (!grid || !injectFilesIntoVinted(files,"phone_upload_batch",{batchTask:task})) return {ok:false};
      const checkActive = () => {
        if (!guestListing() || guestDraftUsed || !grid.isConnected ||
            originalPhotoRevision !== task.photoRevision) throw Error("Listing changed");
      };
      // A local preview is not confirmation. The free item uses the same
      // paced selections and native upload receipts as the paid runner.
      await addRemainingBatchPhotos(files, task, checkActive);
      checkActive();
      await waitForHostUploadedPhotos(files.length, undefined, task.controller.signal, since, task);
      checkActive();
      if (batchPhotoFormError(grid) || getUploadedImageUrls().length !== files.length ||
          [SELECTORS.title,SELECTORS.description].some(selector=>document.querySelector(selector)?.value !== ""))
        return {ok:false};
      const result = await runGuestDraft(true);
      return {ok:result?.used === true && !result.key, used:!!result?.used};
    } catch (error) {
      const evidence = error.batchEvidence;
      return {ok:false, error:evidence?.resultStatus === "host_rate_limited" ? "host_rate_limited"
        : evidence?.phase === "host_photo_confirmation" ? "unconfirmed_upload" : "draft_failed"};
    } finally {
      task.stopPhotoInput?.();
      task.photoTiming?.close();
      task.receipts?.close?.();
      isBusy = false;
      updateButtonUI();
    }
  }

  // Save the ordered groups before consuming the single guest allowance.
  // QR storage expires independently, so the queue must contain the photo bytes.
  async function startGuestBatch(groups, modal, button) {
    if (modal.dataset.saving || isBusy) return;
    const sessionId = batchUploadSessionId;
    const current = () => guestListing() && modal.isConnected && sessionId === batchUploadSessionId;
    const restore = setActionButtonLoading(button,batchText("prepare"));
    modal.dataset.saving = "true";
    const body = getBatchBody();
    body.inert = true;
    modal.querySelector(".batch-close").disabled = true;
    try {
      if (guestDraftUsed) {
        closeBatchModal({cleanup:true});
        await showGuestPlans("batch");
        return;
      }
      const prepared = [];
      for (const group of groups) {
        prepared.push(await mapWithConcurrency(group, 3, async file => {
          const dataUrl = await compressImage(file.url,1280,0.8);
          return {name:getCompressedUploadFileName(file),dataUrl};
        }));
        if (!current()) return;
      }
      if (batchInputSource !== "computer") {
        if (!batchIsComplete || groups.flat().length !== batchRemoteFiles.length) throw Error();
        await completePhoneUploadSession(sessionId,batchExpectedCount,current);
        if (!current()) return;
        clearInterval(batchPollInterval);
        batchPollInterval = null;
      }
      const saved = await sendMessage({type:"BATCH_PREVIEW_SAVE",ownerId:null,
        revision:batchPreviewRevision,groups:prepared});
      if (!current()) return;
      if (!saved?.ok) throw Error();
      batchPreviewRevision = saved.revision;
      const inCurrentForm = isEmptyDraftForm();
      const result = inCurrentForm ? await fillGuestBatchItem(prepared[0])
        : await sendMessage({type:"GUEST_BATCH_FIRST_TAB",ownerId:null,revision:saved.revision});
      if (!current()) return;
      if (!result?.ok && !result?.used) {
        const note = modal.querySelector(".batch-capacity-note");
        note.className = "batch-capacity-note warning";
        note.setAttribute("aria-hidden","false");
        note.setAttribute("role","alert");
        note.textContent = result?.error === "host_rate_limited"
          ? batchText("blocked")
          : result?.error === "unconfirmed_upload"
          ? batchText("missing")
          : batchText("failed");
        return;
      }
      let remaining = groups.length;
      let advancedRevision = null;
      if (result.ok) {
        const advanced = await sendMessage({type:"BATCH_PREVIEW_ADVANCE",ownerId:null,revision:saved.revision});
        if (!current()) return;
        if (!advanced?.ok) throw Error();
        remaining = advanced.remaining;
        advancedRevision = advanced.revision;
        firstBatchDraft = inCurrentForm && remaining
          ? {revision:advanced.revision, photos:originalPhotoRevision} : null;
      }
      closeBatchModal({cleanup:true});
      if (remaining) await showGuestPlans("batch", result.ok ? remaining : 0, advancedRevision);
    } catch {
      if (current()) showToast(batchLocale() === "en" ? "Could not prepare this batch. Check the photos and try again." : listingText("Try again"), "error");
    } finally {
      delete modal.dataset.saving;
      body.inert = false;
      modal.querySelector(".batch-close").disabled = false;
      restore();
    }
  }

  async function uploadSavedGroups(groups, sessionId, owner, signal) {
    const current = () => sessionId === batchUploadSessionId && owner === batchAuthUserId && !signal.aborted;
    const flat = groups.flat();
    await mapWithConcurrency(flat, MANUAL_STORAGE_UPLOAD_CONCURRENCY, async (file, order) => {
      if (!current() || !batchLocalUrls.has(file.url)) throw Error();
      const blob = await (await fetch(file.url)).blob();
      const original = new File([blob], file.name, {type:"image/jpeg"});
      await uploadManualFileToTempStorage(sessionId,original,order,signal,{alreadyCompressed:true});
    });
    const files = await listTempStorageFiles(sessionId,signal);
    if (!current() || files.length !== flat.length) throw Error();
    let offset = 0;
    return groups.map(group => group.map(() => files[offset++]));
  }

  async function startBatchGeneration({paidCapacity} = {}) {
    const modal = document.getElementById(BATCH_MODAL_ID);
    if (!modal || !batchUploadSessionId) return;
    const startButton = modal.querySelector(".batch-start");

    if (!batchIsComplete) {
      showToast(batchLocale() === "en" ? "Phone upload is still running." : batchText("receiving"), "info");
      return;
    }

    if (!batchLocalUrls.size && shouldRefreshBatchSignedUrlsForGeneration()) {
      try {
        await refreshBatchRemoteFilesForGeneration(batchUploadSessionId);
      } catch (err) {
        showToast(err.message || "Could not refresh uploaded photos.", "error");
        return;
      }
    }

    let groupsWithKeys = getBatchGroupsWithKeys();
    let groups = groupsWithKeys.map((group) => group.map(({ file }) => file));
    if (!groups.length) {
      trackGrowthEvent("batch_start_blocked", { reason: "no_groups" });
      showToast(batchLocale() === "en" ? "Add at least one photo before starting batch generation." : batchText("choose"), "error");
      return;
    }

    const remainingCount = batchRemoteFiles.length - getMarkedBatchPhotoKeys().size;
    if (remainingCount > 0) {
      trackGrowthEvent("batch_start_blocked", {
        reason: "ungrouped_photos",
        remainingCount,
      });
      showToast(batchLocale() === "en" ? "Group every photo before generating listings." : batchText("savedGroup"), "error");
      return;
    }

    if (batchGenerationCapacity?.reason === "service_unavailable") {
      await refreshBatchGenerationCapacity();
      return;
    }
    if (guestListing()) return startGuestBatch(groups, modal, startButton);
    const startOwner = batchAuthUserId;
    const back = modal.querySelector("#al-batch-back");
    const includeBackPhoto = batchIncludeBack && !!back?.checked && !back.disabled && !back.closest("[hidden]");
    const restoreStartButton = setActionButtonLoading(startButton, batchLocale() === "en" ? "Starting" : batchText("prepare"));

    let capacity;
    try {
      capacity = paidCapacity || await fetchBatchGenerationCapacity();
    } catch (err) {
      capacity = {
        allowed: false,
        available: 0,
        message: "Could not check how many listings are available.",
      };
    }
    if (!modal.isConnected || modal.dataset.sessionId !== batchUploadSessionId || !isAuthenticated || startOwner !== batchAuthUserId) return;
    batchGenerationCapacity = capacity;
    const available = Math.max(0, Math.floor(Number(capacity.available || 0)));

    if (!capacity.allowed || available <= 0) {
      restoreStartButton();
      trackGrowthEvent("generate_limit_hit", {
        mode: "batch",
        code: capacity.reason || null,
        tier: capacity.tier || null,
      });
      await showBatchCapacityBlocked(capacity);
      return;
    }

    const plan = AutoListerBatchCredits.plan(groups, includeBackPhoto, available);
    if (batchIncludeBack !== includeBackPhoto || (includeBackPhoto &&
        (!listingModelEnabled || !listingModelReady || available < 2 || capacity.requiresPaidBatch))) {
      restoreStartButton();
      updateBatchGroupingControls();
      return;
    }
    if (!paidCapacity && !capacity.requiresPaidBatch && plan.count < groups.length) {
      const confirmed = window.confirm(
        getBatchCapacityMessage(plan.count, groups.length, includeBackPhoto ? available : null),
      );
      if (!confirmed) {
        restoreStartButton();
        return;
      }

    }

    if (!batchIsComplete) {
      restoreStartButton();
      showToast(batchLocale() === "en" ? "Phone photos are still being added." : batchText("receiving"), "info");
      return;
    }
    if (batchInputSource !== "computer") {
      const confirmationSessionId = batchUploadSessionId;
      try {
        await completePhoneUploadSession(
          batchUploadSessionId,
          batchExpectedCount,
          () => batchUploadSessionId === confirmationSessionId,
        );
      } catch (error) {
        restoreStartButton();
        showToast(error?.message || "Could not finish the phone upload.", "error");
        return;
      }
    }

    if (batchPollInterval) {
      clearInterval(batchPollInterval);
      batchPollInterval = null;
    }

    if (batchPreviewRevision && batchLocalUrls.size) {
      const owner = batchAuthUserId;
      const sessionId = batchUploadSessionId;
      batchComputerUploadAbortController = new AbortController();
      const body = getBatchBody();
      modal.dataset.saving = "true";
      body.inert = true;
      if (paidCapacity) {
        renderBatchProgress({status:"queued", current:0, total:groups.length});
        modal.querySelector(".batch-close").disabled = true;
      }
      try {
        groups = await uploadSavedGroups(groups,sessionId,owner,batchComputerUploadAbortController.signal);
        groupsWithKeys = normalizeBatchRecoveryGroups(groups);
      } catch {
        restoreStartButton();
        if (modal.isConnected) {
          modal.dataset.sessionId = batchUploadSessionId = generateSessionId();
          if (paidCapacity) {
            batchProgressStatus = null;
            modal.classList.remove("generating");
            renderBatchGroupingPhase();
          }
          showToast(batchText("uploadFailed"), "error");
        }
        void sendMessage({type:"PROXY_FETCH",url:PHONE_UPLOAD_API+"?action=cleanup&sessionId="+sessionId,
          options:{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"}});
        return;
      } finally {
        delete modal.dataset.saving;
        body.inert = false;
        modal.querySelector(".batch-close").disabled = false;
      }
      if (!modal.isConnected || sessionId !== batchUploadSessionId || owner !== batchAuthUserId) return;
    }
    batchProgressGroups = groupsWithKeys;
    batchProgressContext = {
      firstDraft: batchPreviewRevision && firstBatchDraft?.revision === batchPreviewRevision ? firstBatchDraft : null,
      batchId: createGenerationRequestId(),
      inputSource: batchInputSource === "computer" ? "computer" : "phone",
      createdAt: Date.now(),
    };
    renderBatchProgress({ status: "queued", current: 0, total: groups.length });
    restoreStartButton();

    const response = await sendMessage({
      type: "START_BATCH_GENERATION",
      expectedOwnerId: startOwner,
      includeBackPhoto,
      fromCheckout: !!paidCapacity,
      ...(batchPreviewRevision ? {previewRevision:batchPreviewRevision} : {}),
      firstCompleted: batchDisplayOffset === 1,
      batchId: batchProgressContext.batchId,
      sessionId: batchUploadSessionId,
      inputSource: batchInputSource === "computer" ? "computer" : "phone",
      groups,
    });
    trackGrowthEvent("batch_start", {
      ...getBatchDiagnosticContext({
        batchId: response?.batchId,
        inputSource: response?.inputSource || batchProgressContext.inputSource,
        reason: response?.ok ? "started" : "start_rejected",
        current: 0,
        total: groups.length,
      }),
      groupCount: groups.length,
      available,
    });

    if (response?.ok && batchPreviewRevision) {
      await sendMessage({type:"BATCH_PREVIEW_CLEAR", revision:batchPreviewRevision, ownerId:batchAuthUserId});
      batchPreviewRevision = null;
    }
    if (!response?.ok) {
      stopTabJobHeartbeat();
      if (response?.recovery && showBatchRecovery(response.recovery)) {
        showToast(response.error, "info");
        return;
      }
      renderBatchProgress({
        status: "failed",
        current: 0,
        total: groups.length,
        message: response?.error || "Could not start batch generation.",
        reason: "start_rejected",
      });
    } else {
      startTabJobHeartbeat("batch", (message, recovery) => {
        if (recovery) {
          showBatchRecovery(recovery);
          return;
        }
        handleBatchProgress({
          status: "failed",
          current: 0,
          total: batchProgressGroups.length,
          message,
          reason: "heartbeat_unavailable",
        });
      });
    }
  }

  function isBatchProgressActive(status) {
    return !["done", "failed", "paused", "expired"].includes(status);
  }

  function batchLocale() {
    return globalThis.AutoListerBatchCopy.locale();
  }

  function batchText(key, params) {
    return globalThis.AutoListerBatchCopy.text(key, params);
  }

  function photoTotal(n) {
    if (batchLocale() === "en") return `${n} photo${n === 1 ? "" : "s"}`;
    if (batchLocale() === "nl") return `${n} foto${n === 1 ? "" : "'s"}`;
    if (batchLocale() === "pl") return `Zdjęcia: ${n}`;
    return `${batchText("photos")} (${n})`;
  }

  function groupPhotosLabel(n) {
    if (batchLocale() === "en") return "Group " + photoTotal(n);
    if (batchLocale() === "nl") return "Groepeer " + photoTotal(n);
    return batchText("mark", { n });
  }

  function batchGenerateLabel(n) {
    if (n === 1 && batchLocale() === "en") return "Generate 1 listing";
    if (n === 1 && batchLocale() === "nl") return "Maak 1 concept";
    return batchText("generate", { n });
  }

  function batchReviewLabel(verb, number) {
    if (batchLocale() === "pl") return `${verb} ofertę ${number}`;
    if (batchLocale() === "nl") return `Item ${number} ${verb.toLowerCase()}`;
    if (batchLocale() === "en") return `${verb} listing ${number}`;
    return `${verb} · ${batchText("listing")} ${number}`;
  }

  function batchOpenLabel(total, missing) {
    const count = `${total - missing}/${total}`;
    if (batchLocale() === "en") return `${count} open · ${missing} to restore`;
    if (batchLocale() === "nl") return `${count} open · ${missing} te herstellen`;
    if (batchLocale() === "pl") return `Otwarte: ${count} · Do przywrócenia: ${missing}`;
    return `${count} · ${batchText("restore")} (${missing})`;
  }

  function batchUsesPolish() {
    return batchLocale() === "pl";
  }

  function getBatchProgressCopy({ status, current = 0, total = 0, message = "", delayMs = 0 }) {
    if (!["en", "nl", "pl"].includes(batchLocale())) {
      if (message?.startsWith("Vinted is limiting")) return batchText("blocked");
      if (message?.startsWith("Vinted hasn't confirmed")) return batchText("missing");
      if (message?.startsWith("Batch stopped.")) return batchText("stopped");
      if (!message) {
        const label = batchText(({ opening_tab:"opening", tab_ready:"adding", generating:"generating",
          item_done:"textReady", waiting:"prepare", queued:"prepare", paused:"paused", expired:"expired",
          failed:"stopped", done:"finished" })[status] || "prepare");
        return current > 0 ? `${listingPosition(current, total)} · ${label}` : label;
      }
    }
    if (globalThis.AutoListerModelCopy?.getLocale?.() === "nl") {
      if (message?.startsWith("Vinted could not upload")) return "Vinted kon de foto’s niet uploaden.";
      if (message?.startsWith("Vinted hasn't confirmed")) return "Vinted heeft nog niet alle foto’s bevestigd.";
      if (message?.startsWith("Vinted is limiting")) return "Vinted beperkt uploads. Probeer het over een paar minuten opnieuw.";
      if (message?.startsWith("Batch stopped.")) return "Gestopt. Je foto’s zijn bewaard.";
      if (!message) return ({ opening_tab: "Tabblad openen…", tab_ready: "Foto’s toevoegen…",
        generating: `Item ${current} van ${total} voorbereiden…`, item_done: "Tekst klaar", waiting: "Volgend item voorbereiden…",
        queued: "Items voorbereiden…" })[status] || "Items controleren";
    }
    if (status === "paused" && batchUsesPolish()) {
      if (message?.startsWith("Vinted could not upload")) return "Vinted nie przyjął zdjęć. Zachowaliśmy je.";
      if (message?.startsWith("Vinted hasn't confirmed")) return "Vinted nie potwierdził wszystkich zdjęć.";
      if (message?.startsWith("Vinted is limiting")) return "Vinted ogranicza przesyłanie zdjęć. Wznów za kilka minut.";
      if (message?.startsWith("Batch stopped.")) return "Zdjęcia są zapisane.";
      if (message?.startsWith("The listing tab was closed.")) return "Zamknięto kartę oferty. Zdjęcia są zapisane.";
    }
    if (message) return message;
    if (batchUsesPolish()) {
      const progress = {
        opening_tab: "Otwieranie karty…",
        tab_ready: "Dodawanie zdjęć…",
        generating: "Przygotowywanie oferty…",
        item_done: "Tekst gotowy",
        waiting: "Przygotowywanie kolejnej oferty…",
        queued: "Przygotowywanie ofert…",
      }[status];
      if (progress) return current > 0 ? `Oferta ${current} z ${total}: ${progress}` : progress;
    }
    const itemCopy = current > 0 ? `Listing ${current} of ${total}` : `${total} listing${total === 1 ? "" : "s"}`;
    switch (status) {
      case "done":
        return `${total} listing${total === 1 ? "" : "s"} ready`;
      case "failed":
        return "Batch generation stopped.";
      case "paused":
        return "Chrome interrupted the batch.";
      case "expired":
        return "Saved photos are no longer available.";
      case "opening_tab":
        return `${itemCopy}: opening tab...`;
      case "tab_ready":
        return `${itemCopy}: adding photos...`;
      case "generating":
        return `Preparing listing ${current} of ${total}...`;
      case "item_done":
        return `${itemCopy}: ready.`;
      case "waiting":
        return "Preparing next listing...";
      case "queued":
      default:
        return `Preparing ${total} listing${total === 1 ? "" : "s"}...`;
    }
  }

  function getBatchItemState(status, itemNumber, current) {
    if (status === "done") return "done";
    if (status === "paused" || status === "expired") {
      return itemNumber <= current ? "done" : "pending";
    }
    if (status === "failed") {
      if (!current) return "pending";
      if (itemNumber < current) return "done";
      if (itemNumber === current) return "failed";
      return "pending";
    }
    if (status === "item_done" || status === "waiting") {
      if (itemNumber <= current) return "done";
      return "pending";
    }
    if (itemNumber < current) return "done";
    if (itemNumber === current && current > 0) return "active";
    return "pending";
  }

  function getBatchItemStateLabel(state, status) {
    if (!["en", "nl", "pl"].includes(batchLocale())) {
      if (state === "done") return batchText(status === "done" ? "ready" : "textReady");
      return batchText(state === "failed" ? "stopped" : state === "active" ? "inProgress" : "queued");
    }
    if (batchUsesPolish()) {
      if (state === "done") return status === "done" ? "Gotowa" : "Tekst gotowy";
      if (state === "failed") return "Zatrzymano";
      return state === "active" ? "W trakcie" : "W kolejce";
    }
    if (globalThis.AutoListerModelCopy?.getLocale?.() === "nl")
      return { done: "Klaar", failed: "Gestopt", active: "Bezig", pending: "In de wachtrij" }[state];
    if (state === "done") return status === "done" ? "Ready" : "Text ready";
    if (state === "failed") return "Stopped";
    if (state === "active") {
      if (status === "opening_tab") return "Opening tab";
      if (status === "tab_ready") return "Adding photos";
      return "In progress";
    }
    return "Queued";
  }

  function getBatchReadyCount(status, current) {
    if (status === "done") return current;
    if (status === "paused" || status === "expired" || status === "queued") return current;
    if (status === "item_done" || status === "waiting") return current;
    if (status === "failed") return Math.max(0, current - 1);
    return Math.max(0, current - 1);
  }

  function getBatchDiagnosticContext(details = {}) {
    for (const key of ["batchId", "generationAttemptId", "itemIndex", "inputSource", "reason", "createdAt"]) {
      if (details[key] !== undefined && details[key] !== null) {
        batchProgressContext[key] = details[key];
      }
    }
    const createdAt = Number(batchProgressContext.createdAt || 0);
    return {
      batchId: batchProgressContext.batchId || null,
      generationAttemptId: batchProgressContext.generationAttemptId || null,
      itemIndex: batchProgressContext.itemIndex || null,
      inputSource: batchProgressContext.inputSource || null,
      reason: batchProgressContext.reason || null,
      completedCount: Math.max(0, Number(details.current || 0)),
      total: Math.max(0, Number(details.total || 0)),
      recoveryAgeMs: createdAt ? Math.max(0, Date.now() - createdAt) : null,
    };
  }

  function isCreditPauseReason(reason) {
    return reason === "free_lifetime_limit" || reason === "batch_capacity_reached";
  }

  function renderBatchProgress({
    status,
    current = 0,
    total = 0,
    message = "",
    delayMs = 0,
    batchId,
    generationAttemptId,
    itemIndex,
    inputSource,
    reason,
    createdAt,
    diagnostics: observation = {},
    readyItems, deferredItems = [], includeBackPhoto = false,
  }) {
    const body = getBatchBody();

    const diagnostics = getBatchDiagnosticContext({
      batchId,
      generationAttemptId,
      itemIndex,
      inputSource,
      reason,
      createdAt,
      current,
      total,
    });
    const creditPause = status === "paused" && current > 0 && current < total && isCreditPauseReason(reason);
    const previousStatus = batchProgressStatus;
    batchProgressStatus = status;
    if (previousStatus !== status && ["done", "failed", "paused"].includes(status)) {
      const event = creditPause ? "batch_recovery_available" : status === "done" ? "batch_done"
        : status === "failed" ? "batch_failed"
        : ["user_stopped", "discard_pending"].includes(reason) ? "batch_cancelled" : "batch_paused";
      trackGrowthEvent(event, {
        ...observation,
        ...diagnostics,
        current,
        message: message || null,
      });
      void flushGrowthEvents();
    }
    if (!body) return;
    const modal = document.getElementById(BATCH_MODAL_ID);
    modal?.classList.remove("organizing");
    modal?.classList.add("generating");
    modal?.querySelector(".organize-status-row")?.remove();

    const closeButton = modal?.querySelector(".batch-close");
    if (closeButton) {
      closeButton.setAttribute(
        "aria-label",
        isBatchProgressActive(status) && batchLocale() === "en"
          ? "Close batch generation progress"
          : listingText("Close"),
      );
    }

    const titleEl = document.querySelector(`#${BATCH_MODAL_ID} .batch-title`);
    const subtitleEl = document.querySelector(`#${BATCH_MODAL_ID} .batch-subtitle`);
    const paused = status === "paused";
    const expired = status === "expired";
    const discardPending = reason === "discard_pending";
    if (titleEl) titleEl.textContent = discardPending ? batchText("discardPending")
      : batchText(paused ? "paused" : expired ? "expired" : status === "done" ? "finished" : "generating");
    const ready = readyItems?.length ?? getBatchReadyCount(status, current);
    if (subtitleEl) {
      subtitleEl.hidden = discardPending;
      subtitleEl.textContent = `${ready + batchDisplayOffset}/${total + batchDisplayOffset} ${batchText("ready")}`;
    }

    const groups = batchProgressGroups.length
      ? batchProgressGroups
      : getBatchGroupsWithKeys();
    const waitingForCurrentItem = status === "waiting" &&
      ["network_wait", "photo_download_wait", "generation_pending", "host_fields_hidden"].includes(reason);
    const progressPercent = total ? Math.round(100 * (ready + batchDisplayOffset) / (total + batchDisplayOffset)) : 0;
    const statusText = creditPause && includeBackPhoto
      ? batchText("backPause")
      : creditPause ? batchText("creditPause")
      : getBatchProgressCopy({ status, current:current ? current + batchDisplayOffset : 0,
      total:total + batchDisplayOffset, message, delayMs });
    const running = isBatchProgressActive(status);
    const remaining = Math.max(0, total - current);
    const canResume = paused && !discardPending && remaining > 0;
    const progressTitle = status === "failed" ? (batchLocale() === "en" ? "Generation stopped" : batchText("stopped")) : "";
    const progressNote = paused || expired
      ? ""
        : status === "failed"
          ? batchText("failedNote")
          : batchText("keepReview");
    const actions = discardPending
      ? `<button type="button" class="batch-recovery-discard primary">${batchText("retryDiscard")}</button>`
      : paused
      ? `<button type="button" class="batch-recovery-discard">${batchText("discard")}</button>${canResume ? `<button type="button" class="batch-recovery-resume primary" data-batch-resume>${batchText("resume", { n:remaining })}</button>` : ""}`
      : expired
        ? `<button type="button" class="batch-recovery-discard">${batchText("newBatch")}</button>`
        : running ? `<button type="button" class="batch-stop">${batchText("stop")}</button>`
          : `<button type="button" class="batch-dismiss">${listingText("Done")}</button>`;

    body.innerHTML = `
      <div class="batch-progress-stage ${running ? "is-live" : ""}">
        <div class="batch-ambient" aria-hidden="true"></div>
        ${discardPending || status === "done" ? "" : `<div class="batch-progress-head">
          <div>
            <div class="batch-status ${status === "done" ? "done" : !creditPause && ["failed", "paused", "expired"].includes(status) ? "warning" : ""}">${escapeHtml(statusText)}</div>
            ${progressTitle ? `<div class="batch-progress-title">${progressTitle}</div>` : ""}
          </div>
          ${waitingForCurrentItem ? `<div class="batch-progress-count">${batchText("waiting")}</div>` : ""}
        </div>
        <div class="batch-live-progress" aria-hidden="true">
          <span style="width: ${progressPercent}%"></span>
        </div>`}
        <div class="batch-progress-list" aria-live="polite"></div>
        ${status === "done" || !progressNote ? "" : `<div class="batch-progress-note">${progressNote}</div>`}
      </div>
      <div class="batch-actions">${actions}</div>
    `;

    const list = body.querySelector(".batch-progress-list");
    // The guest draft lives under this dialog. Include it for review only,
    // keeping every paid queue index and generation request unchanged.
    const first = status === "done" && batchDisplayOffset &&
      batchProgressContext.firstDraft?.photos === originalPhotoRevision
      ? getUploadedImageUrls().map(url => ({file:{url}})) : [];
    const displayedGroups = first.length ? [first, ...groups] : groups;
    modal?.classList.toggle("batch-summary", status === "done" && displayedGroups.length <= 3);
    displayedGroups.forEach((group, index) => {
      const itemNumber = index + (first.length ? 0 : 1);
      const state = !itemNumber ? "done" : readyItems ? readyItems.includes(itemNumber) ? "done"
        : deferredItems.includes(itemNumber) ? "failed"
        : running && status !== "queued" && itemNumber === itemIndex ? "active" : "pending"
        : waitingForCurrentItem
        ? getBatchItemState("generating", itemNumber, diagnostics.itemIndex || current + 1)
        : getBatchItemState(status, itemNumber, current);
      const card = document.createElement("div");
      card.className = `batch-progress-card ${state}`;

      const thumbs = document.createElement("div");
      thumbs.className = "batch-progress-thumbs";
      group.slice(0, 3).forEach(({ file }, photoIndex) => {
        const img = document.createElement("img");
        img.loading = "eager";
        img.decoding = "async";
        img.src = file.url;
        img.alt = `Listing ${itemNumber + batchDisplayOffset} preview ${photoIndex + 1}`;
        thumbs.appendChild(img);
      });
      if (group.length > 3) {
        const more = document.createElement("span");
        more.textContent = `+${group.length - 3}`;
        thumbs.appendChild(more);
      }

      const meta = document.createElement("div");
      meta.className = "batch-progress-meta";
      meta.innerHTML = `
        <strong>${batchText("listing")} ${itemNumber + batchDisplayOffset}</strong>
        <span>${photoTotal(group.length)}</span>
      `;

      const badge = document.createElement(itemNumber ? "div" : "button");
      badge.className = "batch-progress-badge";
      badge.textContent = discardPending && state !== "done" ? (batchLocale() === "en" ? "Discard pending" : batchText("discardPending"))
        : expired && state !== "done" ? (batchLocale() === "en" ? "Expired" : batchText("expired"))
        : waitingForCurrentItem && state === "active"
        ? reason === "network_wait" ? batchText("connection")
          : reason === "photo_download_wait" ? (batchLocale() === "en" ? "Waiting for photos" : batchText("receiving"))
          : reason === "generation_pending" ? batchText("finishingItem") : batchText("waitHost")
        : getBatchItemStateLabel(state, status);

      if (!itemNumber) {
        card.classList.add("first-draft");
        badge.type = "button";
        badge.textContent = batchText("review");
        badge.setAttribute("aria-label", batchReviewLabel(batchText("review"), 1));
        badge.addEventListener("click", () => closeBatchModal({cleanup:false}));
      }
      card.appendChild(thumbs);
      card.appendChild(meta);
      if (!discardPending || state === "done") card.appendChild(badge);
      list?.appendChild(card);
    });
    updateBatchReviewLinks();

    body.querySelector(".batch-stop")?.addEventListener("click", async event => {
      const button = event.currentTarget;
      button.disabled = true;
      const response = await sendMessage({ type: "STOP_BATCH_GENERATION", batchId: batchProgressContext.batchId });
      if (!response?.ok) { button.disabled = false; showToast(response?.error || "Could not stop the batch.", "error"); }
    });

    body.querySelector(".batch-dismiss")?.addEventListener("click", async event => {
      const restore = lockBatchRecoveryActions(event.currentTarget, "Closing");
      const response = await sendMessage({ type: "DISCARD_BATCH_RECOVERY", batchId: batchProgressContext.batchId });
      restore();
      if (response?.stopped) return;
      if (!response?.ok) { showToast(response?.error || "Could not close the saved batch. Try again.", "error"); return; }
      closeBatchModal({ cleanup: false });
    });
    body.querySelectorAll("[data-batch-resume]").forEach(button => {
      button.addEventListener("click", () => {
        if (button.isConnected && !button.disabled) void resumeSavedBatch(button);
      });
    });
    body.querySelector(".batch-recovery-discard")?.addEventListener("click", async event => {
      const restore = lockBatchRecoveryActions(event.currentTarget, expired ? "Starting" : "Discarding");
      const response = await sendMessage({ type: "DISCARD_BATCH_RECOVERY", batchId: batchProgressContext.batchId });
      restore();
      if (response?.stopped) return;
      if (response?.discardPending && response.recovery) { showBatchRecovery(response.recovery); return; }
      if (!response?.ok) { showToast(response?.error || "Could not clear the saved batch. Try again.", "error"); return; }
      closeBatchModal({ cleanup: false });
      if (expired) document.getElementById(BATCH_BTN_ID)?.click();
    });
  }

  function normalizeBatchRecoveryGroups(groups) {
    return (Array.isArray(groups) ? groups : []).map((group) =>
      (Array.isArray(group) ? group : []).map((file, index) => ({
        file,
        key: getPhoneUploadFileKey(file),
        index,
      })),
    );
  }

  function showBatchRecovery(recovery) {
    if (!batchAuthUserId || recovery?.ownerId !== batchAuthUserId) return false;
    if (!recovery?.sessionId || !Array.isArray(recovery.groups)) return false;
    document.getElementById(BATCH_RECOVERY_NUDGE_ID)?.remove();
    batchDisplayOffset = recovery.firstCompleted ? 1 : 0;
    batchUploadSessionId = recovery.sessionId;
    batchInputSource = recovery.inputSource === "computer" ? "computer" : "phone";
    batchProgressGroups = normalizeBatchRecoveryGroups(recovery.groups);
    if (recovery.review) batchNavigationState = recovery.review;
    if (!document.getElementById(BATCH_MODAL_ID)) createBatchModal(recovery.sessionId);
    const isRunning = recovery.status === "running";
    renderBatchProgress({
      status: recovery.status === "done" ? "done" : recovery.status === "expired" ? "expired" : isRunning
        ? ["network_wait", "photo_download_wait", "generation_pending", "host_fields_hidden"].includes(recovery.reason) ? "waiting" : "queued"
        : "paused",
      readyItems: recovery.readyItems, deferredItems: recovery.deferredItems,
      includeBackPhoto: recovery.includeBackPhoto,
      current: Math.max(0, Number(recovery.completedCount || 0)),
      total: Math.max(0, Number(recovery.total || recovery.groups.length)),
      message: recovery.message || "",
      batchId: recovery.batchId,
      generationAttemptId: recovery.generationAttemptId,
      itemIndex: recovery.itemIndex,
      inputSource: recovery.inputSource,
      reason: recovery.discardRequested ? "discard_pending" : recovery.reason,
      createdAt: recovery.createdAt,
    });
    if (trackedBatchRecoveryId !== recovery.batchId && recovery.status !== "running") {
      trackedBatchRecoveryId = recovery.batchId;
      trackGrowthEvent("batch_recovery_available", {
        ...getBatchDiagnosticContext({
          batchId: recovery.batchId,
          inputSource: recovery.inputSource,
          reason: recovery.reason,
          createdAt: recovery.createdAt,
          current: recovery.completedCount,
          total: recovery.total || recovery.groups.length,
        }),
        completedCount: Math.max(0, Number(recovery.completedCount || 0)),
        status: recovery.status,
      });
    }
    if (isRunning) {
      startTabJobHeartbeat("batch", (message, restored) => {
        if (restored) showBatchRecovery(restored);
        else handleBatchProgress({
          status: "failed",
          current: 0,
          total: batchProgressGroups.length,
          message,
          reason: "heartbeat_unavailable",
        });
      });
    }
    return true;
  }

  function showBatchRecoveryNudge(status = "paused", batchId = "", includeBackPhoto = false) {
    // Reuse the review bar instead of interrupting the seller at checkout.
    if (status === "credits" && batchNavigationItem?.batchId === batchId) {
      batchNavigationItem.creditPause = true;
      batchNavigationItem.includeBackPhoto = includeBackPhoto;
      renderBatchNavigation();
      if (document.querySelector("#quickvint-batch-tab-status [data-controller]")) return true;
    }
    const heading = status === "discard_pending" ? batchText("discardPending") : status === "expired" ? batchText("expiredUpload") : batchText("interrupted");
    const note = status === "expired" ? (batchLocale() === "en" ? "Start a new upload with your original photos." : listingText("Start new upload")) : "";
    const existing = document.getElementById(BATCH_RECOVERY_NUDGE_ID);
    if (existing && existing.classList.contains("batch-credit-return") !== (status === "credits")) existing.remove();
    if (existing?.isConnected) {
      if (status === "credits") return true;
      existing.querySelector("#quickvint-batch-recovery-title").textContent = heading;
      existing.querySelector("p").textContent = note;
      existing.querySelector("p").hidden = !note;
      existing.dataset.batchId = batchId || "";
      return true;
    }
    document.getElementById(RELEASE_UPDATE_WIDGET_ID)?.remove();
    const nudge = document.createElement("aside");
    nudge.id = BATCH_RECOVERY_NUDGE_ID;
    nudge.dataset.batchId = batchId || "";
    if (status === "credits") nudge.className = "batch-credit-return";
    nudge.innerHTML = status === "credits" ?
      `<button class="quickvint-batch-recovery-return" type="button">${batchText("return")}</button>` : `
      <div class="quickvint-batch-recovery-dialog" role="alertdialog" aria-modal="true" aria-labelledby="quickvint-batch-recovery-title">
        <div class="quickvint-batch-recovery-accent"></div>
        <button class="quickvint-batch-recovery-close" type="button" aria-label="${escapeHtml(listingText("Close"))}">×</button>
        <div class="quickvint-batch-recovery-content">
          <div class="quickvint-batch-recovery-heading">
            <span aria-hidden="true">!</span>
            <h2 id="quickvint-batch-recovery-title">${heading}</h2>
          </div>
          <p${note ? "" : " hidden"}>${note}</p>
          <button class="quickvint-batch-recovery-return" type="button">${batchLocale() === "en" ? "Return to batch" : batchText("return")}</button>
        </div>
      </div>
    `;
    const closeButton = nudge.querySelector(".quickvint-batch-recovery-close");
    closeButton?.addEventListener("click", () => nudge.remove());
    const button = nudge.querySelector(".quickvint-batch-recovery-return");
    button.addEventListener("click", async () => {
      button.disabled = true;
      button.textContent = batchLocale() === "en" ? "Opening…" : batchText("opening");
      const response = await sendMessage({ type: "FOCUS_BATCH_RECOVERY" });
      if (response?.ok) {
        nudge.remove();
        return;
      }
      button.disabled = false;
      button.textContent = batchLocale() === "en" ? "Return to batch" : batchText("return");
      showToast(response?.error || "Could not return to the batch.", "error");
    });
    document.body.appendChild(nudge);
    closeButton?.focus({ preventScroll: true });
    return true;
  }

  async function getSavedBatchRecovery() {
    const response = await sendMessage({ type: "GET_BATCH_RECOVERY" });
    return response || null;
  }

  async function maybeShowSavedBatchRecovery() {
    const result = await getSavedBatchRecovery();
    if (result?.nudge && result.ownerId !== batchAuthUserId) return false;
    if (result?.nudge) return showBatchRecoveryNudge(result.recoveryStatus, result.batchId, result.includeBackPhoto);
    return result?.recovery ? showBatchRecovery(result.recovery) : false;
  }

  function lockBatchRecoveryActions(button, label) {
    // Resume and Discard operate on the same saved batch.
    const actions = Array.from(button?.closest(".batch-body")?.querySelectorAll(".batch-actions button, [data-batch-resume]") || []);
    const previous = actions.map(action => action.disabled);
    const restore = setActionButtonLoading(button, label);
    actions.forEach(action => { action.disabled = true; });
    return () => {
      restore();
      actions.forEach((action, index) => { action.disabled = previous[index]; });
    };
  }

  async function continueVerifiedPreview(message) {
    const current = () => message.origin === location.origin && /^\/items\/new\/?$/.test(location.pathname) &&
      isAuthenticated && batchAuthUserId === message.ownerId && !isBusy && !document.getElementById(BATCH_MODAL_ID);
    if (!current()) return false;
    const capacity = await fetchBatchGenerationCapacity();
    if (!current() || !capacity.allowed || capacity.requiresPaidBatch || !(capacity.available > 0)) return false;
    const saved = await sendMessage({type:"BATCH_PREVIEW_LOAD", ownerId:message.ownerId, revision:message.previewRevision});
    if (!current() || !saved?.firstCompleted || !saved.groups?.length ||
        saved.ownerId !== message.ownerId || saved.revision !== message.previewRevision) return false;
    document.querySelector("#quickvint-toast.paywall .paywall-close")?.click();
    void openGroupedPreview(saved, capacity, true);
    return true;
  }

  async function continuePaidBatch(message) {
    if (location.origin !== message.origin || !/^\/items\/new\/?$/.test(location.pathname)) return false;
    const {recovery} = await getSavedBatchRecovery() || {};
    const modal = document.getElementById(BATCH_MODAL_ID);
    if (!recovery || isBusy || !isAuthenticated || message.ownerId !== batchAuthUserId ||
        recovery.ownerId !== message.ownerId || recovery.batchId !== message.batchId ||
        recovery.updatedAt !== message.updatedAt || recovery.discardRequested ||
        recovery.status !== "paused" || (modal && (batchProgressStatus !== "paused" ||
          batchProgressContext.batchId !== message.batchId))) return false;
    document.querySelector("#quickvint-toast.paywall .paywall-close")?.click();
    if (!modal && !showBatchRecovery(recovery)) return false;
    const button = document.querySelector("#quickvint-batch-modal [data-batch-resume]");
    if (!button || button.disabled) return false;
    void resumeSavedBatch(button, message.updatedAt);
    return true;
  }

  async function resumeSavedBatch(button, checkoutUpdatedAt) {
    const completedCount = document.querySelectorAll(
      `#${BATCH_MODAL_ID} .batch-progress-card.done`,
    ).length;
    trackGrowthEvent("batch_resume", {
      ...getBatchDiagnosticContext({
        current: completedCount,
        total: batchProgressGroups.length,
      }),
      completedCount,
    });
    const restoreButton = lockBatchRecoveryActions(button, batchText("resuming"));
    const response = await sendMessage({ type: "RESUME_BATCH_GENERATION", batchId: batchProgressContext.batchId, checkoutUpdatedAt });
    restoreButton();
    if (!response?.ok) {
      if (response?.discardPending && response.recovery) { showBatchRecovery(response.recovery); return; }
      if (response?.stopped) {
        trackGrowthEvent("batch_cancelled", {
          ...getBatchDiagnosticContext({ reason: "user_stopped", current: completedCount, total: batchProgressGroups.length }),
          completedCount,
        });
        renderBatchProgress({ status: "paused", current: completedCount, total: batchProgressGroups.length,
          message: response.error, reason: "user_stopped" });
        void flushGrowthEvents();
        return;
      }
      if (response?.creditPause) {
        const batchId = batchProgressContext.batchId;
        const remaining = batchProgressGroups.length - completedCount;
        closeBatchModal({cleanup:false});
        await showPaidBatchPlans(batchId, remaining, response.creditTier, response.remainingCredits);
        return;
      }
      trackGrowthEvent("batch_resume_failed", {
        ...getBatchDiagnosticContext({
          batchId: response?.batchId,
          inputSource: response?.inputSource,
          reason: response?.expired ? "recovery_files_expired" : "resume_failed",
          current: completedCount,
          total: batchProgressGroups.length,
        }),
        completedCount,
        expired: Boolean(response?.expired),
        message: response?.error || null,
      });
      renderBatchProgress({
        status: response?.expired ? "expired" : "paused",
        current: document.querySelectorAll(
          `#${BATCH_MODAL_ID} .batch-progress-card.done`,
        ).length,
        total: batchProgressGroups.length,
        message: response?.error || "Could not resume this batch.",
        reason: response?.expired ? "recovery_files_expired" : "resume_failed",
      });
      return;
    }
    trackGrowthEvent("batch_resume_started", {
      ...response.diagnostics,
      ...getBatchDiagnosticContext({
        batchId: response.batchId,
        inputSource: response.inputSource,
        current: response.completedCount || completedCount,
        total: response.total || batchProgressGroups.length,
      }),
      completedCount: Number(response.completedCount || completedCount),
    });
    if (response.done) {
      showBatchRecovery(response.recovery);
      return;
    }
    startTabJobHeartbeat("batch", (message, recovery) => {
      if (recovery) showBatchRecovery(recovery);
      else handleBatchProgress({
        status: "failed",
        current: 0,
        total: batchProgressGroups.length,
        message,
        reason: "heartbeat_unavailable",
      });
    });
  }

  async function receiveBatchProgress(message) {
    if (!message.ownerId || message.ownerId !== batchAuthUserId ||
        !message.batchId || message.batchId !== batchProgressContext.batchId) return false;
    if (document.getElementById(BATCH_MODAL_ID) && !batchProgressStatus) return false;
    const records = await chrome.storage.local.get(["quickvintBatchRecovery", "quickvintBatchReviews"]);
    const receipt = records.quickvintBatchReviews?.[message.batchId];
    const saved = message.status === "done" && receipt?.completion?.status === "done" && Number(receipt.expiresAt) > Date.now()
      ? receipt.completion : records.quickvintBatchRecovery;
    if (!saved || saved.ownerId !== message.ownerId || saved.batchId !== message.batchId ||
        saved.sourceTabId !== message.sourceTabId ||
        (saved.discardRequested === true) !== (message.discardRequested === true) ||
        Number(saved.stopRevision || 0) !== Number(message.stopRevision || 0) ||
        Number(saved.currentItemIndex || 0) !== Number(message.itemIndex || 0) ||
        (saved.currentGenerationAttemptId || null) !== (message.generationAttemptId || null) ||
        saved.status !== message.checkpointStatus ||
        message.batchId !== batchProgressContext.batchId || message.ownerId !== batchAuthUserId) return false;
    const showingPlans = handleBatchProgress(message) === "plans";
    return {ok:true, showingPlans};
  }

  function handleBatchProgress(message) {
    if (["done", "failed", "paused"].includes(message.status) && activeTabJobHeartbeat?.kind === "batch" &&
        (!message.batchId || activeTabJobHeartbeat.batchId === message.batchId)) stopTabJobHeartbeat();
    const hasBatchModal = Boolean(document.getElementById(BATCH_MODAL_ID));
    if (message.status === "done" && Array.isArray(message.offers)) {
      queueGenerationOffers(message.offers);
    }
    if (hasBatchModal && message.status === "paused" && message.current > 0 && message.current < message.total &&
        (message.offerTopUp || (message.reason === "free_lifetime_limit" && message.current === 1))) {
      closeBatchModal({cleanup:false});
      void showPaidBatchPlans(message.batchId, message.total - message.current, message.creditTier, message.remainingCredits);
      return "plans";
    }
    renderBatchProgress(message);
    if (hasBatchModal && message.status === "failed") {
      showToast(message.message || "Batch generation stopped.", "error");
    }
  }

  // Only attach a small set of signals to a failed photo check. A grid click
  // alone is not evidence that the seller changed a photo.
  function observeBatchPhotoInput(task) {
    const controller = new AbortController();
    const signals = new Set();
    const record = event => {
      if (!event.isTrusted || !(event.target instanceof Element)) return;
      if (event.type === "change" && event.target.matches(SELECTORS.fileInput) && event.target.files?.length) {
        signals.add("file_selected");
      } else if (event.target.closest(SELECTORS.mediaGrid)) {
        if (event.type === "click" && event.target.closest("button,[role=button]")) signals.add("grid_button");
        if (event.type === "drop" || event.type === "dragstart") signals.add("grid_drag");
      }
    };
    for (const type of ["change", "click", "drop", "dragstart"]) {
      document.addEventListener(type, record, { capture: true, signal: controller.signal });
    }
    task.photoSignals = signals;
    return () => controller.abort();
  }

  function batchPhotoEvidence(targetCount, photoEvidenceSince, task) {
    try {
      const grid = document.querySelector(SELECTORS.mediaGrid);
      const images = Array.from(grid?.querySelectorAll(SELECTORS.mediaImage) || []);
      const { confirmed, count, ...counts } = AutoListerFlowEvidence.photoState(images, targetCount);
      const detail = AutoListerFlowEvidence.photoFailureEvidence(images, photoEvidenceSince, task?.photoTiming);
      const observation = task ? {
        uploadedCount: task.receipts?.count ?? undefined,
        resultStatus: task.photoRevision !== originalPhotoRevision ? "host_input_changed" :
          task.receipts?.stage || "host_observer_unavailable",
        editSnapshotReason: Array.from(task.photoSignals || []).join(",") || "no_photo_input_observed",
      } : {};
      return { ...counts, ...detail, ...observation, expectedPhotoCount: targetCount, confirmedPhotoCount: count,
        documentVisible: document.visibilityState === "visible", navigatorOnline: navigator.onLine, photoGridPresent: Boolean(grid) };
    } catch { return {}; }
  }

  function batchPhotoFormError(grid) {
    return Array.from(grid?.querySelectorAll('[aria-invalid="true"]') || [])
      .some(element => element.getClientRects().length && element.textContent?.trim());
  }

  function waitForHostUploadedPhotos(targetCount, timeoutMs = BATCH_UPLOAD_WAIT_TIMEOUT_MS, signal = null, photoEvidenceSince = null, task = null) {
    const startedAt = Date.now();
    const failure = (message, code) => {
      const error = new Error(message);
      try {
        error.batchEvidence = { ...batchPhotoEvidence(targetCount, photoEvidenceSince, task),
          errorCode: code, phase: "host_photo_confirmation", durationMs: Math.max(0, Date.now() - startedAt),
        };
      } catch { /* Observation cannot change this error or its timing. */ }
      return error;
    };
    return new Promise((resolve, reject) => {
      const check = async () => {
        if (signal?.aborted) { reject(new Error("Batch stopped. Your photos are saved.")); return; }
        const confirmed = new Set();
        const grid = document.querySelector(SELECTORS.mediaGrid);
        if (batchPhotoFormError(grid) || task?.receipts?.rejected) {
          // Fetch can report a denial before Chrome queues the resource
          // timing records. Only the failure report needs that extra turn.
          if (task?.photoTiming) await new Promise(done => setTimeout(done, 100));
          return reject(failure("Vinted could not upload these photos. Your work is saved.", "HOST_PHOTO_FORM_ERROR"));
        }
        const images = Array.from(grid?.querySelectorAll(SELECTORS.mediaImage) || []);
        for (const image of images) {
          try {
            const url = new URL(image.currentSrc || image.src);
            if (url.protocol === "https:" && /(^|\.)vinted\.(net|com)$/.test(url.hostname) && image.complete && image.naturalWidth > 0) {
              confirmed.add(url.origin + url.pathname);
            }
          } catch { /* Local previews do not establish a host upload. */ }
        }
        if (task && (task.photoRevision !== originalPhotoRevision || images.length > targetCount))
          return reject(failure("The photos changed. Check this item before retrying.", "HOST_PHOTO_CHANGED"));
        if (confirmed.size === targetCount && images.length === targetCount) return resolve();
        if (task?.receipts && images.length === targetCount && task.photoRevision === originalPhotoRevision) {
          let timer;
          try {
            const aliases = await Promise.race([
              task.receipts.match(images),
              new Promise(done => { timer = setTimeout(done, Math.min(3000, timeoutMs)); }),
            ]);
            if (aliases && !signal?.aborted && task.photoRevision === originalPhotoRevision &&
                grid.isConnected && !batchPhotoFormError(grid) &&
                grid.querySelectorAll(SELECTORS.mediaImage).length === targetCount &&
                getActiveCapturedPromptUpload()?.files.length === targetCount) {
              batchPhotoAliases = aliases;
              return resolve();
            }
          } catch { /* Unknown preview identity. Keep checking for hosted images. */ }
          finally { clearTimeout(timer); }
        }
        // Keep a longer window for genuine transfers. A static preview with
        // no outstanding request should not hold the rest of the queue.
        const transferring = ["host_upload_pending", "host_identifying_file"].includes(task?.receipts?.stage);
        const limit = task && !transferring ? Math.min(timeoutMs, 12000) : timeoutMs;
        if (Date.now() - startedAt >= limit) {
          return reject(failure("Vinted hasn't confirmed all photos. Your work is saved.", "HOST_PHOTO_CONFIRMATION_TIMEOUT"));
        }
        setTimeout(check, Date.now() - startedAt < 2000 ? 100 : 500);
      };
      check();
    });
  }

  function waitForGeneratedListingFields(
    expectedTitle,
    expectedDescription,
    timeoutMs = 2500,
    stableForMs = 0,
    onHiddenMismatch = null,
    signal = null,
  ) {
    const normalize = (value) => String(value || "").trim();
    const expectedTitleText = normalize(expectedTitle);
    const expectedDescriptionText = normalize(expectedDescription);

    return new Promise((resolve, reject) => {
      const startedAt = Date.now();
      const pollMs = 100;
      let lastCheckedAt = null;
      let observedMs = 0;
      let matchedMs = 0;
      let previouslyMatched = false;
      let hiddenNotified = false;
      const check = () => {
        if (signal?.aborted) { reject(new Error("Batch stopped. Your photos are saved.")); return; }
        const now = Date.now();
        const titleInput = document.querySelector(SELECTORS.title);
        const descInput = document.querySelector(SELECTORS.description);
        const titleMatches =
          !expectedTitleText || normalize(titleInput?.value) === expectedTitleText;
        const descriptionMatches =
          !expectedDescriptionText ||
          normalize(descInput?.value).includes(expectedDescriptionText);
        // Positive DOM evidence remains valid in a background tab. The batch
        // must not wait for the seller to foreground every generated listing.
        // Stability observations still require scheduled foreground time.
        if (titleMatches && descriptionMatches && stableForMs === 0) {
          resolve();
          return;
        }
        // A hidden tab or suspended callback is not evidence of a failed write.
        // Count observed foreground time, not time Chrome stopped scheduling us.
        if (document.visibilityState === "hidden" && !(titleMatches && descriptionMatches)) {
          if (!hiddenNotified && now - startedAt >= 5000) {
            hiddenNotified = true;
            onHiddenMismatch?.();
          }
          lastCheckedAt = null;
          matchedMs = 0;
          previouslyMatched = false;
          setTimeout(check, pollMs);
          return;
        }
        const matchingIntervalMs = lastCheckedAt === null ? 0 : Math.max(0, now - lastCheckedAt);
        const intervalMs = Math.min(matchingIntervalMs, pollMs);
        lastCheckedAt = now;
        observedMs += intervalMs;

        if (titleMatches && descriptionMatches) {
          matchedMs = previouslyMatched ? matchedMs + matchingIntervalMs : 0;
          previouslyMatched = true;
          if (matchedMs >= stableForMs) {
            resolve();
            return;
          }
        } else {
          matchedMs = 0;
          previouslyMatched = false;
          if (observedMs >= timeoutMs) {
            const error = new Error("Generated listing details did not remain in Vinted's fields.");
            error.fieldConfirmation = {
              titleFieldPresent: Boolean(titleInput),
              descriptionFieldPresent: Boolean(descInput),
              titleMatches, descriptionMatches,
              expectedTitleLength: expectedTitleText.length,
              actualTitleLength: normalize(titleInput?.value).length,
              expectedDescriptionLength: expectedDescriptionText.length,
              actualDescriptionLength: normalize(descInput?.value).length,
              documentVisible: document.visibilityState !== "hidden",
              elapsedMs: now - startedAt,
            };
            reject(error);
            return;
          }
        }
        setTimeout(check, pollMs);
      };
      check();
    });
  }

  function isBatchEditingControl(target) {
    return target instanceof Element && !target.closest("#quickvint-batch-tab-status") &&
      Boolean(target.closest('textarea, select, input:not([type="file"]):not([type="hidden"]), [contenteditable="true"]'));
  }

  async function setBatchNavigationFollowing(following, reason) {
    if (!batchNavigationState) return;
    if (following) batchNavigationEdited = false;
    const result = await sendMessage({ type: "SET_BATCH_FOLLOW", batchId: batchNavigationState.batchId, following, reason });
    if (result?.ok) { batchNavigationState = result.state; renderBatchNavigation(); }
  }

  document.addEventListener("input", event => {
    if (!event.isTrusted || !batchNavigationItem || !isBatchEditingControl(event.target)) return;
    batchNavigationEdited = true;
    if (batchNavigationState?.following) {
      batchNavigationState = { ...batchNavigationState, following: false, pauseReason: "editing" };
      renderBatchNavigation();
      void setBatchNavigationFollowing(false, "editing");
    }
  }, true);

  async function openBatchReview(target, button) {
    if (button.disabled) return;
    button.disabled = true;
    try {
      const result = await sendMessage({ type: "FOCUS_BATCH_REVIEW", ...target });
      if (!result?.ok) showToast(result?.error || "Could not open this draft.", "error");
    } finally { button.disabled = false; }
  }

  function updateBatchReviewLinks() {
    if (!batchNavigationState || batchNavigationState.batchId !== batchProgressContext.batchId) return;
    if (batchProgressStatus === "done") {
      const subtitle = document.querySelector(`#${BATCH_MODAL_ID} .batch-subtitle`);
      const missing = batchNavigationState.missing?.length || 0;
      const total = batchNavigationState.total + batchDisplayOffset;
      if (subtitle) subtitle.textContent = missing
        ? batchOpenLabel(total, missing)
        : `${total}/${total} ${batchText("ready")}`;
    }
    document.querySelectorAll(`#${BATCH_MODAL_ID} .batch-progress-card:not(.first-draft)`).forEach((card, index) => {
      const textReady = batchNavigationState.textReady === index + 1;
      if (!textReady && !batchNavigationState.readyItems.includes(index + 1)) return;
      const old = card.querySelector(".batch-progress-badge");
      if (textReady) {
        const status = document.querySelector(`#${BATCH_MODAL_ID} .batch-status:not(.warning)`);
        if (status) status.textContent = globalThis.AutoListerPhotoUI.text("Text ready · Model photos pending");
      }
      const missing = batchNavigationState.missing?.includes(index + 1) || false;
      if (!old || (old.tagName === "BUTTON" && old.dataset.missing === String(missing))) return;
      const button = document.createElement("button");
      button.type = "button"; button.className = old.className;
      button.dataset.missing = String(missing);
      button.textContent = batchText(missing ? "restore" : "review");
      const number = index + 1 + batchDisplayOffset;
      button.setAttribute("aria-label", batchReviewLabel(button.textContent, number));
      button.addEventListener("click", () => openBatchReview({ batchId: batchNavigationState.batchId, itemIndex: index + 1 }, button));
      old.replaceWith(button);
    });
  }

  function listingPosition(index, total) {
    if (batchLocale() === "en") return `Listing ${index} of ${total}`;
    if (batchLocale() === "nl") return `Item ${index} van ${total}`;
    if (batchLocale() === "pl") return `Oferta ${index} z ${total}`;
    return `${batchText("listing")} ${index}/${total}`;
  }

  function renderBatchNavigation() {
    if (!batchNavigationItem || batchNavigationState?.batchId !== batchNavigationItem.batchId) return;
    if (!batchNavigationState.readyItems.includes(batchNavigationItem.itemIndex) &&
        batchNavigationState.textReady !== batchNavigationItem.itemIndex) return;
    const bar = document.getElementById("quickvint-batch-tab-status");
    if (!bar) return;
    if (batchTabStatusTimer) { clearTimeout(batchTabStatusTimer); batchTabStatusTimer = null; }
    bar.className = "success visible has-batch-navigation";
    const state = batchNavigationState;
    const next = state.readyItems.find(index => index > batchNavigationItem.itemIndex);
    const complete = state.readyCount === state.total;
    const waitingOnModel = batchItemTask?.modelWork && listingPhotoController?.pending;
    const offset = state.firstCompleted ? 1 : 0;
    const position = listingPosition(batchNavigationItem.itemIndex + offset, state.total + offset);
    const guidance = batchNavigationItem.creditPause && batchNavigationItem.includeBackPhoto
      ? batchText("addCredits")
      : batchNavigationItem.creditPause
      ? batchText("pausedCredits")
      : complete ? batchText("checkFirst") : state.following ? batchText("autoFollow") : batchText("background");
    const reviewStatus = waitingOnModel
      ? globalThis.AutoListerPhotoUI.text("Text ready \u00b7 Model photos pending")
      : batchText("readyReview");
    bar.innerHTML = `<span class="batch-tab-status-icon" aria-hidden="true">✓</span><div class="batch-navigation-copy"><strong>${escapeHtml(position)}: ${escapeHtml(reviewStatus)}</strong>
      <span aria-live="polite">${state.readyCount + offset}/${state.total + offset} ${batchText("ready")}. ${guidance}</span></div>
      <div class="batch-navigation-actions">${!state.following && next ? `<button type="button" data-next>${batchText("next")}</button>` : ""}
      ${!complete && !batchNavigationItem.creditPause ? `<button type="button" data-follow aria-pressed="${state.following}">${state.following ? batchText("pauseFollow") : batchText("follow")}</button>` : ""}
      <button type="button" data-controller>${batchText("return")}</button></div>`;
    bar.querySelector("[data-follow]")?.addEventListener("click", () => setBatchNavigationFollowing(!state.following));
    bar.querySelector("[data-next]")?.addEventListener("click", event => openBatchReview({ batchId: state.batchId, itemIndex: next }, event.currentTarget));
    bar.querySelector("[data-controller]").addEventListener("click", async event => {
      const button = event.currentTarget;
      if (!batchNavigationItem.creditPause) return openBatchReview({batchId:state.batchId, target:"controller"}, button);
      button.disabled = true;
      const result = await sendMessage({type:"FOCUS_BATCH_RECOVERY",batchId:state.batchId});
      button.disabled = false;
      if (!result?.ok) showToast(result?.error || "Could not return to the batch.", "error");
    });
  }

  function showBatchTabStatus(message, state = "loading") {
    if (state === "success" && batchNavigationState?.batchId === batchNavigationItem?.batchId && batchNavigationState) {
      renderBatchNavigation();
      return;
    }
    let status = document.getElementById("quickvint-batch-tab-status");
    if (!status) {
      status = document.createElement("div");
      status.id = "quickvint-batch-tab-status";
    }

    const titleInput = document.querySelector(SELECTORS.title);
    const descriptionInput = document.querySelector(SELECTORS.description);
    const detailsCard =
      titleInput?.closest(".web_ui__Card__card") ||
      descriptionInput?.closest(".web_ui__Card__card");
    const fallbackAnchor =
      titleInput?.closest("label") ||
      titleInput ||
      descriptionInput?.closest("label") ||
      descriptionInput;
    const anchor = detailsCard || fallbackAnchor;

    if (anchor?.parentElement) {
      if (status.parentElement !== anchor.parentElement || status.nextSibling !== anchor) {
        anchor.parentElement.insertBefore(status, anchor);
      }
    } else if (!status.parentElement) {
      document.body.appendChild(status);
    }

    if (batchTabStatusTimer) {
      clearTimeout(batchTabStatusTimer);
      batchTabStatusTimer = null;
    }

    const iconText = state === "success" ? "✓" : state === "error" ? "!" : state === "paused" ? "Ⅱ" : "";
    status.className = state;
    status.innerHTML = `
      <span class="batch-tab-status-icon" aria-hidden="true">${iconText}</span>
      <span class="batch-tab-status-copy">
        <span>${escapeHtml(message)}</span>
        ${state === "loading" ? `<span class="batch-tab-status-guidance">${batchText("keepOpen")}</span>` : ""}
      </span>
    `;

    requestAnimationFrame(() => {
      status.classList.add("visible");
    });
  }

  function hideBatchTabStatus(delayMs = 0) {
    if (document.getElementById("quickvint-batch-tab-status")?.classList.contains("has-batch-navigation")) return;
    if (batchTabStatusTimer) {
      clearTimeout(batchTabStatusTimer);
      batchTabStatusTimer = null;
    }

    batchTabStatusTimer = setTimeout(() => {
      const status = document.getElementById("quickvint-batch-tab-status");
      if (!status) return;
      status.classList.remove("visible");
      setTimeout(() => status.remove(), 180);
    }, delayMs);
  }

  function showWardrobeRewriteStatus(message, state = "loading") {
    let status = document.getElementById(WARDROBE_REWRITE_STATUS_ID);
    if (!status) {
      status = document.createElement("div");
      status.id = WARDROBE_REWRITE_STATUS_ID;
    }
    status.className = state;
    status.textContent = message;
    const title = document.querySelector(SELECTORS.title);
    const description = document.querySelector(SELECTORS.description);
    const anchor =
      title?.closest(".web_ui__Card__card") ||
      description?.closest(".web_ui__Card__card") ||
      getWardrobeFieldWrapper(title) ||
      getWardrobeFieldWrapper(description);
    if (anchor?.parentElement && status.nextSibling !== anchor) {
      anchor.parentElement.insertBefore(status, anchor);
    } else if (!status.parentElement) {
      document.body.appendChild(status);
    }
  }

  function setListingFieldValue(field, value) {
    if (!field) return;
    setNativeInputValue(field, String(value || ""));
  }

  function wardrobeRewriteFieldsMatch(expected) {
    return (
      document.querySelector(SELECTORS.title)?.value === expected.title &&
      document.querySelector(SELECTORS.description)?.value === expected.description
    );
  }

  async function applyWardrobeRewriteOutput(route, originals, output) {
    for (let attempt = 0; attempt < WARDROBE_REWRITE_APPLY_ATTEMPTS; attempt += 1) {
      if (
        window.location.pathname !== route.pathname ||
        route.pathname !== `/items/${route.itemId}/edit` ||
        (attempt > 0 && !wardrobeRewriteFieldsMatch(originals))
      ) {
        return false;
      }
      const title = document.querySelector(SELECTORS.title);
      const description = document.querySelector(SELECTORS.description);
      if (!title || !description) return false;
      setListingFieldValue(title, output.title);
      setListingFieldValue(description, output.description);
      try {
        await waitForGeneratedListingFields(
          output.title,
          output.description,
          2500,
          WARDROBE_REWRITE_FIELD_SETTLE_MS,
        );
        return true;
      } catch (_error) {
        // Retry only while Vinted returned both fields to their original values.
      }
    }
    return false;
  }

  function isWardrobeRewriteTabReady(itemId) {
    const pathItemId = window.location.pathname.match(/^\/items\/(\d+)\/edit$/)?.[1];
    return Boolean(
      /^\d+$/.test(itemId) &&
        pathItemId === itemId &&
        document.querySelector(SELECTORS.title) &&
        document.querySelector(SELECTORS.description) &&
        getUploadedImageEntries().length,
    );
  }

  function getWardrobeFieldWrapper(field) {
    return field?.closest("label") || field?.parentElement || field;
  }

  function finishWardrobeRewriteOutput(state, removeUi = true) {
    if (state.observer) state.observer.disconnect();
    if (state.timer) clearTimeout(state.timer);
    if (state.routeTimer) clearInterval(state.routeTimer);
    for (const cleanup of [...(state.inputCleanups || [])]) cleanup();
    window.removeEventListener("pagehide", state.pagehide);
    if (removeUi) {
      document.getElementById(WARDROBE_REWRITE_STATUS_ID)?.remove();
      document.getElementById(WARDROBE_REWRITE_RESULT_ID)?.remove();
      document
        .querySelectorAll(`[id^="${WARDROBE_REWRITE_REVIEW_PREFIX}"]`)
        .forEach((node) => node.remove());
    }
    if (wardrobeRewriteOutputCleanup === state.cleanup) {
      wardrobeRewriteOutputCleanup = null;
    }
  }

  function isWardrobeRewriteOutputRouteCurrent(state) {
    return (
      window.location.pathname === state.expectedPathname &&
      (!state.itemId || window.location.pathname === `/items/${state.itemId}/edit`)
    );
  }

  function getWardrobeRewriteActionField(state, fieldName, expectedValue) {
    const field = document.querySelector(SELECTORS[fieldName]);
    if (
      !isWardrobeRewriteOutputRouteCurrent(state) ||
      !field ||
      field.value !== expectedValue
    ) {
      finishWardrobeRewriteOutput(state);
      return null;
    }
    return field;
  }

  function isWardrobeRewriteOutputResolved(state) {
    return ["title", "description"].every(
      (field) => state.status[field] === "done",
    );
  }

  function createWardrobeButton(label, onClick, ariaLabel = label) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.setAttribute("aria-label", ariaLabel);
    button.addEventListener("click", onClick);
    return button;
  }

  function attachWardrobeReplaceOutput(state) {
    if (!isWardrobeRewriteOutputRouteCurrent(state)) {
      finishWardrobeRewriteOutput(state);
      return;
    }
    if (isWardrobeRewriteOutputResolved(state)) {
      document.getElementById(WARDROBE_REWRITE_RESULT_ID)?.remove();
      finishWardrobeRewriteOutput(state);
      return;
    }
    const existing = document.getElementById(WARDROBE_REWRITE_RESULT_ID);
    if (existing) return;
    const title = document.querySelector(SELECTORS.title);
    const description = document.querySelector(SELECTORS.description);
    const anchor = getWardrobeFieldWrapper(description) || getWardrobeFieldWrapper(title);
    if (!anchor?.parentElement) return;
    const result = document.createElement("section");
    result.id = WARDROBE_REWRITE_RESULT_ID;
    result.setAttribute("aria-label", "Listing rewrite result");
    const summary = document.createElement("span");
    summary.textContent = "New title and description applied.";
    const actions = document.createElement("div");
    actions.className = "quickvint-wardrobe-actions";
    for (const fieldName of ["title", "description"]) {
      if (state.status[fieldName] === "done") continue;
      actions.append(
        createWardrobeButton(`Undo ${fieldName}`, () => {
          const field = getWardrobeRewriteActionField(
            state,
            fieldName,
            state.generated[fieldName],
          );
          if (!field) return;
          setListingFieldValue(field, state.originals[fieldName]);
          state.trackAppliedField?.(fieldName, false);
          state.status[fieldName] = "done";
          result.remove();
          attachWardrobeReplaceOutput(state);
        }),
      );
    }
    result.append(summary, actions);
    anchor.parentElement.insertBefore(result, anchor.nextSibling);
  }

  function attachWardrobeReviewOutput(state, fieldName) {
    if (!isWardrobeRewriteOutputRouteCurrent(state)) {
      finishWardrobeRewriteOutput(state);
      return;
    }
    if (state.status[fieldName] === "done") {
      document.getElementById(`${WARDROBE_REWRITE_REVIEW_PREFIX}${fieldName}`)?.remove();
      if (isWardrobeRewriteOutputResolved(state)) finishWardrobeRewriteOutput(state);
      return;
    }
    const cardId = `${WARDROBE_REWRITE_REVIEW_PREFIX}${fieldName}`;
    if (document.getElementById(cardId)) return;
    const field = document.querySelector(SELECTORS[fieldName]);
    const wrapper = getWardrobeFieldWrapper(field);
    if (!wrapper?.parentElement) return;
    const card = document.createElement("section");
    card.id = cardId;
    card.className = "quickvint-wardrobe-review-card";
    card.setAttribute("aria-label", `Suggested ${fieldName}`);
    const heading = document.createElement("h3");
    heading.textContent = `Suggested ${fieldName}`;
    const copy = document.createElement("p");
    copy.textContent = state.generated[fieldName];
    const actions = document.createElement("div");
    actions.className = "quickvint-wardrobe-actions";
    if (state.status[fieldName] === "applied") {
      card.classList.add("quickvint-wardrobe-review-applied");
      const applied = document.createElement("span");
      applied.className = "quickvint-wardrobe-applied-label";
      applied.textContent = "Suggestion applied";
      const onInput = () => {
        if (field.value === state.generated[fieldName]) return;
        cleanupInput();
        state.status[fieldName] = "done";
        card.remove();
        if (isWardrobeRewriteOutputResolved(state)) finishWardrobeRewriteOutput(state);
      };
      const cleanupInput = () => {
        field.removeEventListener("input", onInput);
        state.inputCleanups.delete(cleanupInput);
      };
      field.addEventListener("input", onInput);
      state.inputCleanups.add(cleanupInput);
      actions.append(
        createWardrobeButton("Undo", () => {
          const actionField = getWardrobeRewriteActionField(
            state,
            fieldName,
            state.generated[fieldName],
          );
          if (!actionField) return;
          cleanupInput();
          setListingFieldValue(actionField, state.originals[fieldName]);
          state.trackAppliedField?.(fieldName, false);
          state.status[fieldName] = "active";
          card.remove();
          attachWardrobeReviewOutput(state, fieldName);
        }, `Undo ${fieldName} suggestion`),
      );
      card.append(applied, actions);
    } else {
      actions.append(
        createWardrobeButton(`Use this ${fieldName}`, () => {
          const field = getWardrobeRewriteActionField(
            state,
            fieldName,
            state.originals[fieldName],
          );
          if (!field) return;
          setListingFieldValue(field, state.generated[fieldName]);
          state.trackAppliedField?.(fieldName, true);
          state.status[fieldName] = "applied";
          card.remove();
          attachWardrobeReviewOutput(state, fieldName);
        }),
        createWardrobeButton("Discard suggestion", () => {
          state.status[fieldName] = "done";
          card.remove();
          if (isWardrobeRewriteOutputResolved(state)) finishWardrobeRewriteOutput(state);
        }, `Discard ${fieldName} suggestion`),
      );
      card.append(heading, copy, actions);
    }
    wrapper.parentElement.insertBefore(card, wrapper.nextSibling);
  }

  function attachWardrobeRewriteOutput(state) {
    if (state.mode === "replace") {
      attachWardrobeReplaceOutput(state);
    } else {
      attachWardrobeReviewOutput(state, "title");
      attachWardrobeReviewOutput(state, "description");
    }
  }

  function startWardrobeRewriteOutput(mode, originals, generated, route, trackAppliedField) {
    wardrobeRewriteOutputCleanup?.("new_rewrite");
    const state = {
      mode,
      originals,
      generated,
      trackAppliedField,
      expectedPathname: route.pathname,
      itemId: route.itemId,
      status: { title: "active", description: "active" },
      observer: null,
      timer: null,
      routeTimer: null,
      pagehide: null,
      inputCleanups: new Set(),
      cleanup: null,
    };
    state.cleanup = (_reason) => finishWardrobeRewriteOutput(state, true);
    state.pagehide = () => finishWardrobeRewriteOutput(state);
    state.observer = new MutationObserver(() => attachWardrobeRewriteOutput(state));
    state.observer.observe(document.body, { childList: true, subtree: true });
    state.timer = setTimeout(() => finishWardrobeRewriteOutput(state), WARDROBE_REWRITE_RESULT_TTL_MS);
    state.routeTimer = setInterval(() => {
      if (!isWardrobeRewriteOutputRouteCurrent(state)) {
        finishWardrobeRewriteOutput(state);
      }
    }, 250);
    window.addEventListener("pagehide", state.pagehide, { once: true });
    wardrobeRewriteOutputCleanup = state.cleanup;
    attachWardrobeRewriteOutput(state);
  }

  function renderWardrobeReplaceUndo(originals, generated, route, trackAppliedField) {
    startWardrobeRewriteOutput("replace", originals, generated, route, trackAppliedField);
  }

  function renderListingReviewSuggestions(originals, generated, route, trackAppliedField) {
    startWardrobeRewriteOutput("review", originals, generated, route, trackAppliedField);
  }

  async function runWardrobeRewriteItem(message) {
    const itemId = String(message?.itemId || "");
    if (!isWardrobeRewriteTabReady(itemId)) {
      throw new Error("This tab is not ready for the selected wardrobe listing.");
    }
    if (isBusy) throw new Error("Another generation is already running.");
    wardrobeRewriteOutputCleanup?.("new_rewrite");
    const route = { pathname: window.location.pathname, itemId };
    const originals = {
      title: document.querySelector(SELECTORS.title).value || "",
      description: document.querySelector(SELECTORS.description).value || "",
    };
    isBusy = true;
    updateButtonUI();
    showWardrobeRewriteStatus("Rewriting listing…");
    try {
      const generated = await generateCurrentListing({
        manageButtonState: false,
        showMeasurementAdvice: false,
        throwOnLimit: true,
        generationMode: "batch",
        batchItemIndex: message.itemIndex,
        telemetryMode: "wardrobe_rewrite",
        applyGeneratedOutput: false,
        descriptionFooterIncludedOverride: message.descriptionFooterIncluded,
        languageOverrides: {
          titleLanguageCode: message.titleLanguageCode,
          descriptionLanguageCode: message.descriptionLanguageCode,
        },
      });
      if (!generated?.ok) return generated;
      const title = document.querySelector(SELECTORS.title);
      const description = document.querySelector(SELECTORS.description);
      if (
        window.location.pathname !== route.pathname ||
        route.pathname !== `/items/${itemId}/edit` ||
        title?.value !== originals.title ||
        description?.value !== originals.description
      ) {
        throw new Error("This listing changed while the rewrite was generated.");
      }
      const output = { title: generated.title, description: generated.description };
      if (message.applyMode === "replace") {
        if (!await applyWardrobeRewriteOutput(route, originals, output)) {
          trackGrowthEvent("wardrobe_rewrite_apply_failed", {
            mode: "replace",
            attempts: WARDROBE_REWRITE_APPLY_ATTEMPTS,
          });
          renderListingReviewSuggestions(originals, output, route, generated.beginEditTracking?.([]));
          throw new Error("Vinted did not keep the generated text. Review it before continuing.");
        }
        trackGrowthEvent("fields_applied", { mode: "wardrobe_rewrite" });
        trackGrowthEvent("listing_review", { lastConfirmedStage: "fields_applied", mode: "wardrobe_rewrite" });
        renderWardrobeReplaceUndo(originals, output, route, generated.beginEditTracking?.(["title", "description"]));
        showWardrobeRewriteStatus("New title and description applied. Review before saving.", "success");
      } else {
        renderListingReviewSuggestions(originals, output, route, generated.beginEditTracking?.([]));
        showWardrobeRewriteStatus("New title and description ready to review.", "success");
      }
      return { ok: true, offers: generated.offers || [] };
    } catch (error) {
      showWardrobeRewriteStatus(
        error?.message || "Wardrobe rewrite failed.",
        "error",
      );
      throw error;
    } finally {
      isBusy = false;
      updateButtonUI();
    }
  }

  function handleWardrobeRewriteProgress(message) {
    const terminal = ["done", "failed"].includes(message.status);
    const controller = document.querySelector(".quickvint-wardrobe-selection-controller");
    if (controller) {
      const current = Math.max(0, Number(message.current || 0));
      const total = Math.max(current, Number(message.total || 0));
      let failureMessage = message.message;
      if (message.status === "failed" && message.errorCode === "WARDROBE_MESSAGE_CHANNEL_CLOSED") {
        const reason = message.reason === "work_tab_closed"
          ? "Listing tab closed."
          : "Listing tab stopped responding.";
        const completed = Math.max(0, Math.min(total, Number(message.completedCount || 0)));
        failureMessage = completed ? `${reason} ${completed} of ${total} ready.` : reason;
      } else if (message.status === "failed" && message.reason === "background_job_stopped") {
        failureMessage = "Rewrite interrupted. Check the open listing tabs.";
      }
      setWardrobeSelectionFeedback(
        controller,
        failureMessage ||
          (message.status === "done"
            ? `${total} listing${total === 1 ? "" : "s"} ready`
            : message.status === "failed"
              ? "Could not finish rewriting these listings."
              : `Rewriting ${current} of ${total}…`),
        message.status === "done"
          ? "success"
          : message.status === "failed"
            ? "error"
            : "loading",
      );
    }
    if (terminal) {
      stopTabJobHeartbeat();
      wardrobeSelectionJobStatus = "terminal";
      updateWardrobeSelection();
      loadWardrobeRewriteCapacity().then((capacity) =>
        renderWardrobeRewriteCapacity(
          document.querySelector(".quickvint-wardrobe-rewrite-shell"),
          capacity,
        ),
      );
      if (message.status === "done") {
        setTimeout(() => {
          if (wardrobeSelectionController !== controller) return;
          stopWardrobeSelection();
          setWardrobeRewriteStep("intro");
        }, 1400);
      }
    }
  }

  // Save only the original files that actually supplied the generation.
  // Recovery is optional and must never fail a paid result or replay an API call.
  async function cacheDraft(owner, context, jobId, title, description, count) {
    const upload = getActiveCapturedPromptUpload();
    if (location.pathname !== "/items/new" || !owner || upload?.ownerId !== owner ||
        upload.currentSetTrusted === false || upload.files.length !== count) return;
    const originals = upload.files.map(entry => entry.originalFile);
    // Keep the encoded message below Chrome's per-message limit.
    if (originals.reduce((sum, file) => sum + file.size, 0) > 40 * 1024 * 1024) return;
    const files = await Promise.all(originals.map(file => new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve({ data: reader.result, name: file.name });
      reader.onerror = reject;
      reader.readAsDataURL(file);
    })));
    if (upload !== getActiveCapturedPromptUpload() || upload.currentSetTrusted === false) return;
    await sendMessage({ type: "CACHE_DRAFT", ...context, owner, files, jobId, title, description });
  }

  async function restoreDraft({ draft, batchId, itemIndex }) {
    const check = () => {
      if (!draft || draft.owner !== batchAuthUserId || draft.origin !== location.origin ||
          location.pathname !== "/items/new" || [SELECTORS.title, SELECTORS.description].some(selector =>
            document.querySelector(selector)?.value !== "")) throw new Error("Open an empty listing to restore this draft.");
    };
    check();
    if (isBusy || !isEmptyDraftForm()) throw new Error("This listing already has photos or text.");
    isBusy = true;
    updateButtonUI();
    const task = { controller: new AbortController() };
    try {
      const files = await Promise.all(draft.files.map(async ({ name, data }) => {
        const blob = await (await fetch(data)).blob();
        return new File([blob], name, { type: blob.type });
      }));
      check();
      if (!isEmptyDraftForm()) throw new Error("This listing changed.");
      showBatchTabStatus(batchText("restoring"));
      if (!injectFilesIntoVinted(files, "phone_upload_batch", { batchTask: task })) throw new Error("Could not restore photos.");
      await addRemainingBatchPhotos(files, task, check);
      await waitForHostUploadedPhotos(files.length, undefined, task.controller.signal, null, task);
      check();
      setListingFieldValue(document.querySelector(SELECTORS.title), draft.title);
      setListingFieldValue(document.querySelector(SELECTORS.description), draft.description);
      await waitForGeneratedListingFields(draft.title, draft.description);
      if (batchId) batchNavigationItem = { batchId, itemIndex };
      showBatchTabStatus(batchText("restored"), "success");
      if (draft.jobId) {
        const controller = getListingPhotoController();
        // Re-uploading the saved originals gives them new Vinted IDs.
        // Rebind the existing preview job without requesting another one.
        void controller?.start({ jobId: draft.jobId }, draft.owner, controller.sourceKey(), true);
      }
      return { ok: true };
    } catch (error) {
      showBatchTabStatus(error.message, "error");
      throw error;
    } finally {
      task.receipts?.close();
      isBusy = false;
      updateButtonUI();
    }
  }

  async function offerLastDraft() {
    const owner = batchAuthUserId;
    if (!owner || location.pathname !== "/items/new" || !isEmptyDraftForm() || batchNavigationItem) return;
    const available = await sendMessage({ type: "HAS_DRAFT", owner });
    if (!available?.ok || batchAuthUserId !== owner || isBusy || !isEmptyDraftForm() || batchNavigationItem) return;
    showBatchTabStatus(batchText("previous"), "paused");
    const bar = document.getElementById("quickvint-batch-tab-status");
    if (!bar) return;
    bar.classList.add("has-batch-navigation");
    const actions = document.createElement("div");
    actions.className = "batch-navigation-actions";
    actions.innerHTML = `<button type="button" data-restore>${batchText("restoreDraft")}</button><button type="button" data-forget>${batchText("discardDraft")}</button>`;
    bar.appendChild(actions);
    actions.addEventListener("click", async event => {
      if (event.target.tagName !== "BUTTON" || owner !== batchAuthUserId) return;
      const restore = event.target.hasAttribute("data-restore");
      const response = await sendMessage({ type: restore ? "READ_DRAFT" : "FORGET_DRAFT", owner });
      if (!restore) { if (response?.ok) bar.remove(); return; }
      try { await restoreDraft(response); } catch (error) { showToast(error.message, "error"); }
    });
  }

  function isEmptyDraftForm() {
    return getVisibleUploadedPhotoCount() === 0 && !getActiveCapturedPromptUpload()?.files?.length &&
      [SELECTORS.title, SELECTORS.description].every(selector => document.querySelector(selector)?.value === "");
  }

  function runBatchItem(message) {
    const ownerId = batchAuthUserId;
    if (!ownerId || (message.ownerId && message.ownerId !== ownerId)) return Promise.reject(new Error("This batch belongs to another account."));
    if (batchItemTask?.batchId === message.batchId && batchItemTask.itemIndex === message.itemIndex && batchItemTask.ownerId === ownerId &&
        (batchItemTask.running || batchItemTask.completed || !isEmptyDraftForm())) {
      return batchItemTask.promise;
    }
    if (batchItemTask?.running) return Promise.reject(new Error("Another batch item is still running in this tab."));
    const task = { batchId: message.batchId, itemIndex: message.itemIndex, generationAttemptId: message.generationAttemptId,
      ownerId, controller: new AbortController(), running: true };
    batchItemTask = task;
    task.promise = executeBatchItem(message, task).finally(() => { task.running = false; });
    return task.promise;
  }

  async function executeBatchItem(message, task) {
    const itemStartedAt = Date.now();
    let diagnosticPhase = "source_photo_download";
    let phaseStartedAt = itemStartedAt;
    const observePhase = phase => { diagnosticPhase = phase; phaseStartedAt = Date.now(); };
    const checkActive = () => {
      if (task.controller.signal.aborted || batchAuthUserId !== task.ownerId) throw new Error("Batch stopped. Your photos are saved.");
    };
    removeClonedBatchUiForWorkTab();
    batchNavigationItem = { batchId: message.batchId, itemIndex: Math.max(1, Number(message.itemIndex || 1)) };
    batchNavigationEdited = false;

    const remoteFiles = Array.isArray(message.files) ? message.files : [];
    const itemIndex = Math.max(1, Number(message.itemIndex || 1));
    const totalItems = Math.max(itemIndex, Number(message.totalItems || itemIndex));
    const finalItem = message.finalItem ?? (itemIndex === totalItems);
    const offset = message.firstCompleted ? 1 : 0;
    const listingPrefix = totalItems + offset > 1 ? listingPosition(itemIndex + offset, totalItems + offset)
      : batchText("listing");
    isBusy = true;
    updateButtonUI();

    if (!remoteFiles.length) {
      showBatchTabStatus(`${listingPrefix}: no photos were provided.`, "error");
      hideBatchTabStatus(9000);
      isBusy = false;
      updateButtonUI();
      throw new Error("Batch item has no photos.");
    }
    if (getVisibleUploadedPhotoCount() > 0) {
      showBatchTabStatus(`${listingPrefix}: this tab already has photos.`, "error");
      hideBatchTabStatus(9000);
      isBusy = false;
      updateButtonUI();
      throw new Error("This Vinted listing tab already has photos.");
    }

    let downloads = [];
    // A foreground seller can watch generation without an arriving response
    // overwriting text they started typing. Release only our two field locks
    // after confirmation, including all error paths. Other host fields work.
    const batchFieldLocks = [SELECTORS.title, SELECTORS.description].map(selector => document.querySelector(selector))
      .filter(Boolean).map(field => ({ field, readOnly: field.readOnly, busy: field.getAttribute("aria-busy") }));
    batchFieldLocks.forEach(({ field }) => { field.readOnly = true; field.setAttribute("aria-busy", "true"); });

    try {
      showBatchTabStatus(`${listingPrefix}: ${batchText("prepareStep")}`);
      const downloadStartedAt = Date.now();
      let waitingForPhotos = false;
      for (let attempt = 0; ; attempt += 1) {
        checkActive();
        await Promise.all(remoteFiles.map(async (file, index) => {
          if (!downloads[index]?.file) downloads[index] = await downloadPhoneUploadFile(file, {
            signal: task.controller.signal,
            timeoutMs: Math.min(30000, Math.max(1, 120000 - (Date.now() - downloadStartedAt))),
          });
        }));
        checkActive();
        const missing = downloads.filter(result => !result.file);
        if (!missing.length) break;
        if (missing.some(result => !result.retryable)) {
          throw new Error("A source photo is no longer available. Your batch is saved. Check the photos before retrying.");
        }
        const remainingMs = 120000 - (Date.now() - downloadStartedAt);
        if (remainingMs <= 0) throw new Error("Photos could not be downloaded while the connection was unavailable. Your batch is saved. Resume when your connection is back.");
        const waitingMessage = "Waiting to download photos...";
        showBatchTabStatus(waitingMessage);
        if (!waitingForPhotos) {
          waitingForPhotos = true;
          await sendMessage({ type: "BATCH_ITEM_WAITING", batchId: message.batchId, itemIndex,
            generationAttemptId: message.generationAttemptId || null, reason: "photo_download_wait", message: waitingMessage });
          trackGrowthEvent("batch_worker_progress", { batchId: message.batchId, itemIndex, phase: "photo_download_wait" }, task.ownerId);
        }
        const retryAfterMs = Math.max(0, ...missing.map(result => {
          const seconds = Number(result.retryAfter);
          return Number.isFinite(seconds) ? seconds * 1000 : Math.max(0, Date.parse(result.retryAfter) - Date.now()) || 0;
        }));
        const delay = Math.min(remainingMs, Math.max([700, 1500, 3000, 5000][Math.min(attempt, 3)], retryAfterMs));
        await new Promise((resolve, reject) => {
          const abort = () => { clearTimeout(timer); task.controller.signal.removeEventListener("abort", abort); reject(new Error("Batch stopped. Your photos are saved.")); };
          const timer = setTimeout(() => { task.controller.signal.removeEventListener("abort", abort); resolve(); }, delay);
          task.controller.signal.addEventListener("abort", abort, { once: true });
          if (task.controller.signal.aborted) abort();
        });
        if (Date.now() - downloadStartedAt >= 120000) throw new Error("Photos could not be downloaded while the connection was unavailable. Your batch is saved. Resume when your connection is back.");
      }
      if (waitingForPhotos) trackGrowthEvent("batch_worker_progress", { batchId: message.batchId, itemIndex, phase: "photo_download_recovered" }, task.ownerId);
      checkActive();
      const successfulDownloads = downloads.filter((result) => result.file);
      const filesToInject = successfulDownloads.map((result) => result.file);

      if (filesToInject.length !== remoteFiles.length) {
        throw new Error("Could not download every photo for this item.");
      }

      showBatchTabStatus(`${listingPrefix}: ${batchText("addingStep")}`);
      observePhase("photo_injection");
      task.stopPhotoInput = observeBatchPhotoInput(task);
      let photoEvidenceSince = null;
      try { photoEvidenceSince = performance.now(); } catch { /* Optional observation only. */ }
      task.photoTiming = AutoListerFlowEvidence.watchPhotoRequests?.(photoEvidenceSince);
      if (
        !injectFilesIntoVinted(filesToInject, "phone_upload_batch", {
          batchTask: task,
          generateUrls: successfulDownloads.map((result) => result.generateUrl),
        })
      ) {
        throw new Error("Could not add photos to the Vinted listing.");
      }

      observePhase("photo_preview");
      try {
        await addRemainingBatchPhotos(filesToInject, task, checkActive);
      } catch (error) {
        error.batchEvidence = batchPhotoEvidence(filesToInject.length, photoEvidenceSince, task);
        throw error;
      }
      checkActive();
      showBatchTabStatus(`${listingPrefix}: ${batchText("verifying")}`);
      observePhase("host_photo_confirmation");
      await waitForHostUploadedPhotos(filesToInject.length, undefined, task.controller.signal, photoEvidenceSince, task);
      task.stopPhotoInput();
      task.photoTiming?.close();
      task.photoTiming = null;
      task.receipts?.close();
      task.receipts = null;
      checkActive();

      showBatchTabStatus(`${listingPrefix}: ${batchText("writing")}`);
      observePhase("generation");
      const modelPhotoUpload = getActiveCapturedPromptUpload();
      const modelPhotoFiles = modelPhotoUpload?.files.map(file => file.objectUrl);
      const generatedListing = await generateCurrentListing({
        descriptionApplyChoice: "replace",
        manageButtonState: false,
        showMeasurementAdvice: false,
        throwOnLimit: true,
        generationMode: "batch",
        batchContext: { batchId: message.batchId, itemIndex },
        batchBackRequested: message.includeBackPhoto === true,
        batchSignal: task.controller.signal,
      });
      checkActive();
      // Bind model results only after native previews have stable identities.
      // Keep the generated job fenced to the exact original upload and account.
      const currentPhotoUpload = getActiveCapturedPromptUpload();
      if (generatedListing?.modelPhotos && modelPhotoUpload && currentPhotoUpload === modelPhotoUpload &&
          currentPhotoUpload?.currentSetTrusted !== false &&
          JSON.stringify(currentPhotoUpload?.files.map(file => file.objectUrl)) === JSON.stringify(modelPhotoFiles)) {
        const controller = getListingPhotoController();
        if (controller) {
          let sourcesReady;
          task.snapshot = new Promise(resolve => { sourcesReady = resolve; });
          task.modelWork = controller.start(generatedListing.modelPhotos, task.ownerId, controller.sourceKey(),
            false, { sourcesReady, signal: task.controller.signal });
        }
      }
      showBatchTabStatus(`${listingPrefix}: ${batchText("details")}`);
      observePhase("field_confirmation");
      await waitForGeneratedListingFields(
        generatedListing?.title,
        generatedListing?.description,
        2500,
        500,
        () => {
          const messageText = "Waiting for Vinted. Open this listing tab to finish checking its fields.";
          showBatchTabStatus(messageText);
          void sendMessage({ type: "BATCH_ITEM_WAITING", batchId: message.batchId, itemIndex,
            generationAttemptId: generatedListing.generationAttemptId, reason: "host_fields_hidden", message: messageText });
        },
        task.controller.signal,
      );

      if (listingPhotoController?.pending) {
        void sendMessage({ type: "BATCH_TEXT_READY", batchId: message.batchId, itemIndex });
      }
      // Text is editable while the independent photo operation finishes.
      batchFieldLocks.forEach(({ field, readOnly, busy }) => {
        field.readOnly = readOnly;
        if (busy === null) field.removeAttribute('aria-busy');
        else field.setAttribute('aria-busy', busy);
      });
      if (listingPhotoController?.pending) {
        showBatchTabStatus(globalThis.AutoListerPhotoUI.text('Text ready · Model photos pending'));
        // The next listing may start once this job no longer depends on the
        // temporary batch photos. Older servers keep the sequential path.
        const work = task.modelWork || listingPhotoController.settled;
        await (!finalItem && !message.settleForCredits && task.snapshot ? Promise.race([task.snapshot, work]) : work);
        checkActive();
      }

      if (message.batchId) {
        // This tab has settled. The final checkpoint can still be waiting
        // for earlier tabs, even while both previews here are usable.
        if (finalItem && totalItems > 1) {
          showBatchTabStatus(batchText("finishing"));
        }
        observePhase("completion_checkpoint");
        let checkpoint = null;
        for (let attempt = 0; attempt < 2 && !checkpoint?.ok; attempt += 1) {
          checkpoint = await sendMessage({
            type: "MARK_BATCH_ITEM_COMPLETE",
            awaitEarlierPhotos: (finalItem || message.settleForCredits) && totalItems > 1,
            batchId: message.batchId,
            itemIndex,
          });
        }
        if (!checkpoint?.ok) {
          throw new Error(checkpoint?.error || "Could not save this listing's completion. Your source photos are still saved.");
        }
      }

      const showReady = () => {
        if (batchItemTask !== task || task.controller.signal.aborted || batchAuthUserId !== task.ownerId ||
            location.pathname !== "/items/new") return;
        showBatchTabStatus(`${listingPrefix}: ${batchText("readyReview")}`, "success");
        hideBatchTabStatus(3500);
      };
      if (task.modelWork && listingPhotoController?.pending) task.modelWork.then(showReady, () => {});
      else showReady();
      task.completed = true;
      return { ok: true, offers: generatedListing?.offers || [] };
    } catch (err) {
      try {
        err.batchEvidence = { ...batchPhotoEvidence(remoteFiles.length),
          phase: diagnosticPhase, durationMs: Math.max(0, Date.now() - phaseStartedAt),
          ...err.batchEvidence, itemDurationMs: Math.max(0, Date.now() - itemStartedAt) };
      } catch { /* Diagnostic failure cannot replace the original interruption. */ }
      if (batchAuthUserId === task.ownerId) {
        showBatchTabStatus(err.message || `${listingPrefix}: generation failed.`, task.controller.signal.aborted ? "paused" : "error");
        hideBatchTabStatus(9000);
      }
      throw err;
    } finally {
      task.stopPhotoInput?.();
      task.photoTiming?.close();
      task.receipts?.close();
      batchFieldLocks.forEach(({ field, readOnly, busy }) => {
        field.readOnly = readOnly;
        if (busy === null) field.removeAttribute("aria-busy");
        else field.setAttribute("aria-busy", busy);
      });
      downloads.forEach((result) => {
        if (result.previewUrl) URL.revokeObjectURL(result.previewUrl);
      });
      isBusy = false;
      updateButtonUI();
    }
  }

  async function generateCurrentListing({
    descriptionApplyChoice = "replace",
    manageButtonState = true,
    showMeasurementAdvice = true,
    throwOnLimit = false,
    emojiRetry = false,
    overrideUseEmojis = null,
    generationMode = null,
    telemetryMode = null,
    applyGeneratedOutput = true,
    descriptionFooterIncludedOverride = null,
    languageOverrides = null,
    batchContext = null,
    batchBackRequested = false,
    batchItemIndex = batchContext?.itemIndex,
    batchSignal = null,
  } = {}) {
    if (manageButtonState && modelPending) return;
    const incompletePhoneUpload = manageButtonState
      ? getIncompletePhoneUploadState()
      : null;
    if (incompletePhoneUpload) {
      const blockedTrackKey = [
        incompletePhoneUpload.sessionId,
        incompletePhoneUpload.receivedCount || 0,
        incompletePhoneUpload.expectedCount || 0,
        incompletePhoneUpload.visibleAddedCount || 0,
      ].join(":");
      if (blockedTrackKey !== lastPhoneUploadBlockedTrackKey) {
        lastPhoneUploadBlockedTrackKey = blockedTrackKey;
        trackGrowthEvent("phone_upload_generate_blocked", {
          mode: "single",
          ...getPhoneUploadDebugContext(incompletePhoneUpload),
        });
      }
      showToast("Still uploading. Wait a moment.", "info");
      throw new Error("Still uploading.");
    }

    if(getListingPhotoController()?.uncertain)throw new Error(globalThis.AutoListerPhotoUI.text('Couldn’t add model photos.'));
    let imageEntries = getUploadedImageEntries();
    const modelPhotoSourceKey = getListingPhotoController()?.sourceKey();
    const generationRevision = originalPhotoRevision;
    const generationPathname = location.pathname;
    const fields = [SELECTORS.title, SELECTORS.description];
    const initialFields = fields.map(selector => document.querySelector(selector)?.value);
    const listingChanged = () => generationRevision !== originalPhotoRevision || generationPathname !== location.pathname ||
      (generationOwnerId && generationOwnerId !== batchAuthUserId) ||
      fields.some((selector, i) => document.querySelector(selector)?.value !== initialFields[i]);
    let imageUrls = imageEntries.map((entry) => entry.url);
    let imageSourceTelemetry = buildImageSourceTelemetry(imageEntries);
    let generationAttemptId = createGenerationAttemptId();
    const mode = telemetryMode || (manageButtonState ? "manual" : "batch");
    const requestGenerationMode = generationMode || mode;
    const batchBack = requestGenerationMode === "batch" && batchBackRequested && !emojiRetry &&
      imageUrls.length <= 18 && listingModelEnabled !== false;
    const includeBack = batchBack || (requestGenerationMode !== "batch" && !emojiRetry &&
      listingModelEnabled === true && !batchPhotoAliases && photoCredits >= 2 &&
      !!document.querySelector("#al-back-option:not([hidden]) input:checked"));
    let generateFetchDiagnostics = null;
    let generationOwnerId = batchAuthUserId || undefined;
    let authAction;
    let authBlockReason;
    let authRequestGenerationAttemptId = generationAttemptId;
    const trackGenerationEvent = (name, context) => trackGrowthEvent(name, { ...batchContext, generationAttemptId, parentOperationId: authAction?.operationId, ...context }, generationOwnerId);

    if (!imageUrls.length) {
      trackGenerationEvent("generate_missing_photo", { mode });
      if (manageButtonState) {
        showToast("Please upload at least one image.", "error");
      }
      throw new Error("Please upload at least one image.");
    }

    const uploadRejected = () => getActiveCapturedPromptUpload()?.nativeUpload?.rejected ||
      batchPhotoFormError(document.querySelector(SELECTORS.mediaGrid));
    if (generationPathname === "/items/new" && (imageUrls.length > 20 || uploadRejected())) {
      const problem = imageUrls.length > 20 ? "Choose up to 20 photos per item." : "Check the photos Vinted couldn’t upload.";
      if (manageButtonState) showToast(problem, "error");
      throw new Error(problem);
    }
    const reviewOriginals =
      applyGeneratedOutput && descriptionApplyChoice === "review"
        ? {
            title: document.querySelector(SELECTORS.title)?.value || "",
            description: document.querySelector(SELECTORS.description)?.value || "",
          }
        : null;
    const reviewRoute = reviewOriginals
      ? {
          pathname: window.location.pathname,
          itemId: window.location.pathname.match(/^\/items\/(\d+)\/edit$/)?.[1] || null,
        }
      : null;

    if (manageButtonState) {
      const imageSourceSummary =
        summarizeImageSourcesForTelemetry(imageSourceTelemetry);
      trackGenerationEvent("generate_click", {
        generationAttemptId,
        mode: "manual",
        descriptionApplyChoice,
        photoCount: imageUrls.length,
        imageSources: imageSourceTelemetry,
        imageSourceSummary,
        imageSourceMode: getImageSourceTelemetryMode(imageSourceSummary),
      });
    }

    if (manageButtonState) {
      isBusy = true;
      generateBusyLabel = hasManualCapturedFilesMissingStorageUrls()
        ? "Preparing..."
        : "Generating";
    }
    removeDescriptionApplyPrompt();
    if (activeGenerationOutputEditCleanup) {
      activeGenerationOutputEditCleanup("new_generation");
    }
    wardrobeRewriteOutputCleanup?.("new_generation");
    updateButtonUI();

    try {
      await waitForManualStorageUrlsForGenerate();
      if (manageButtonState) {
        setGenerateBusyLabel("Generating");
      }
      imageEntries = getUploadedImageEntries();
      imageUrls = imageEntries.map((entry) => entry.url);
      imageSourceTelemetry = buildImageSourceTelemetry(imageEntries);

      const generationPreferenceKeys = [
        "selectedLanguage",
        "selectedTitleLanguage",
        "selectedDescriptionLanguage",
        LANGUAGE_PREFERENCE_TOUCHED_KEY,
        "tone",
        "useEmojis",
        HASHTAGS_STORAGE_KEY,
        DESCRIPTION_FOOTER_STORAGE_KEY,
        OUTPUT_SHAPE_STORAGE_KEY,
        DESCRIPTION_LENGTH_STORAGE_KEY,
      ];
      const storage = await chrome.storage.local.get([...generationPreferenceKeys, "userProfile"]);
      const {
        tone = "standard",
        useEmojis = true,
        [HASHTAGS_STORAGE_KEY]: useHashtags = true,
        [DESCRIPTION_FOOTER_STORAGE_KEY]: storedDescriptionFooterText = "",
        [OUTPUT_SHAPE_STORAGE_KEY]: useBulletPoints = true,
        [DESCRIPTION_LENGTH_STORAGE_KEY]: storedDescriptionLength = "long",
        userProfile,
      } = storage;
      const descriptionLength = normalizeDescriptionLength(storedDescriptionLength);
      const languageProfile = resolveLanguageProfile(storage);
      const titleLanguageOverride = languageDefaults.getSupportedLanguageCode(
        languageOverrides?.titleLanguageCode,
      );
      const descriptionLanguageOverride = languageDefaults.getSupportedLanguageCode(
        languageOverrides?.descriptionLanguageCode,
      );
      const emojiAccess = canUseEmojiSetting(userProfile);
      const effectiveUseEmojis =
        emojiAccess &&
        (overrideUseEmojis === null
          ? useEmojis !== false
          : overrideUseEmojis === true);
      const descriptionFooterAccess = canUseDescriptionFooterSetting(userProfile);
      ensureDescriptionFooterListingState();
      const effectiveDescriptionFooterIncluded =
        descriptionFooterAccess &&
        (typeof descriptionFooterIncludedOverride === "boolean"
          ? descriptionFooterIncludedOverride
          : descriptionFooterIncludeForListing);
      const descriptionFooterText =
        effectiveDescriptionFooterIncluded &&
        typeof storedDescriptionFooterText === "string"
          ? storedDescriptionFooterText
          : "";
      const descriptionFooterValidation =
        validateDescriptionFooterText(descriptionFooterText);

      if (!descriptionFooterValidation.ok) {
        showToast(descriptionFooterValidation.error, "error");
        throw new Error(descriptionFooterValidation.error);
      }

      const effectiveDescriptionFooterText = descriptionFooterValidation.text;
      const titleLanguageCode = titleLanguageOverride || languageProfile.titleLanguageCode;
      const descriptionLanguageCode =
        descriptionLanguageOverride || languageProfile.descriptionLanguageCode;
      const legacyLanguageCode = descriptionLanguageCode || titleLanguageCode;
      const imageSourceSummary =
        summarizeImageSourcesForTelemetry(imageSourceTelemetry);
      const authActionSpec = { entryPoint: "generate", generationAttemptId,
        scope: [window.location.pathname, batchContext?.batchId, batchContext?.itemIndex,
          mode, requestGenerationMode, Boolean(emojiRetry), includeBack, descriptionApplyChoice, applyGeneratedOutput,
          titleLanguageCode, descriptionLanguageCode, tone,
          effectiveUseEmojis, useHashtags, useBulletPoints, descriptionLength, effectiveDescriptionFooterText, ...imageUrls] };
      authAction = authActionObserver?.begin(authActionSpec);
      let renewalBlocked = false;
      const settingsKeys = generationPreferenceKeys;
      const settingsSnapshot = JSON.stringify(settingsKeys.map(key => storage[key]));
      const checkPendingGenerationScope = async () => {
        if (generationOwnerId && batchAuthUserId !== generationOwnerId) throw new Error("Your account changed. This generation has not been applied.");
        if (window.location.pathname !== generationPathname) throw new Error("This listing changed while suggestions were being prepared.");
        await checkRenewalInputs();
      };
      const checkRenewalInputs = async () => {
        if (JSON.stringify(getUploadedImageEntries().map(entry => entry.url)) !== JSON.stringify(imageUrls)) {
          throw new Error("Photos changed. Click Generate to use the current photos.");
        }
        if (manageButtonState) {
          const current = await chrome.storage.local.get(settingsKeys);
          if (JSON.stringify(settingsKeys.map(key => current[key])) !== settingsSnapshot) {
            throw new Error("Settings changed. Click Generate to use the current settings.");
          }
        }
      };
      const noteAuthBlock = (reason, statusCode) => {
        authBlockReason = reason;
        if (renewalBlocked) return;
        renewalBlocked = true;
        authAction?.finish("blocked", { reason, statusCode, generationAttemptId: authRequestGenerationAttemptId });
        authAction = authActionObserver?.begin({ ...authActionSpec, generationAttemptId: authRequestGenerationAttemptId });
      };
      const getGenerationCredentials = async (forceRefresh = false) => {
        const startedAt = Date.now();
        for (;;) {
          if (batchSignal?.aborted) throw new Error("Batch stopped. Your photos are saved.");
          if (generationOwnerId && batchAuthUserId !== generationOwnerId) throw new Error("Your account changed. This generation has not been applied.");
          const reply = await sendMessage({ type: "GET_ACCESS_TOKEN", forceRefresh,
            expectedUserId: generationOwnerId,
            ...(authAction?.operationId ? { authContext: { operationId: authAction.operationId, entryPoint: "generate" } } : {}) });
          // Worker termination closes its message port with undefined. That
          // is unavailable transport, distinct from an explicit null session.
          const credentials = reply === undefined ? { renewalPending: true, userId: generationOwnerId } : reply || {};
          authAction?.observe(credentials);
          if (batchSignal?.aborted) throw new Error("Batch stopped. Your photos are saved.");
          if (credentials.accountChanged || (generationOwnerId &&
              (batchAuthUserId !== generationOwnerId || (credentials.userId && credentials.userId !== generationOwnerId)))) {
            throw new Error("Your account changed. This generation has not been applied.");
          }
          generationOwnerId = credentials.userId || generationOwnerId;
          await checkRenewalInputs();
          if (credentials.access_token) { authBlockReason = null; return credentials; }
          noteAuthBlock(reply === undefined ? "background_unavailable" : "session_missing", 0);
          if (!credentials.renewalPending) {
            isAuthenticated = false;
            throw new Error("Please sign in again.");
          }
          if (Date.now() - startedAt >= 120000) throw new Error("Connection unavailable. Please try again.");
          if (manageButtonState) setGenerateBusyLabel("Waiting for connection...");
          else showBatchTabStatus("Waiting for connection...");
          await new Promise((resolve, reject) => {
            const abort = () => { clearTimeout(timer); batchSignal?.removeEventListener("abort", abort); reject(new Error("Batch stopped. Your photos are saved.")); };
            const timer = setTimeout(() => { batchSignal?.removeEventListener("abort", abort); resolve(); }, 1500);
            batchSignal?.addEventListener("abort", abort, { once: true });
            if (batchSignal?.aborted) abort();
          });
        }
      };
      let { access_token, userId } = await getGenerationCredentials();
      if (manageButtonState) setGenerateBusyLabel("Generating");
      let durableRequest = null;
      if (batchContext) {
        const saved = await sendMessage({ type: "GET_BATCH_GENERATION_REQUEST", ...batchContext, userId });
        if (!saved?.ok) throw new Error(saved?.error || "Could not check the saved generation. Your photos are still saved.");
        durableRequest = saved.request;
        if (durableRequest) {
          generationAttemptId = JSON.parse(durableRequest.requestBodyJson).generationAttemptId;
        }
      }
      trackGenerationEvent("generate_request", {
        generationAttemptId,
        mode,
        photoCount: imageUrls.length,
        imageSources: imageSourceTelemetry,
        imageSourceSummary,
        imageSourceMode: getImageSourceTelemetryMode(imageSourceSummary),
        titleLanguageCode,
        descriptionLanguageCode,
        uiLanguageCode: languageProfile.uiLanguageCode,
        uiLanguageSource: languageProfile.uiLanguageSource,
        languageDefaultSource: languageProfile.defaultSource,
        languageDefaultCode: languageProfile.defaultLanguageCode,
        domainLanguageCode: languageProfile.domainLanguageCode,
        hasStoredLanguagePreference:
          languageProfile.hasStoredLanguagePreference,
        hasExplicitLanguagePreference:
          languageProfile.hasExplicitLanguagePreference,
        tone,
        useEmojis: effectiveUseEmojis,
        useHashtags: useHashtags !== false,
        useBulletPoints: Boolean(useBulletPoints),
        descriptionLength,
        hasDescriptionFooter: /\S/.test(effectiveDescriptionFooterText),
        descriptionFooterIncluded: effectiveDescriptionFooterIncluded,
        descriptionFooterLength: effectiveDescriptionFooterText.length,
        emojiRetry: Boolean(emojiRetry),
      });
      const baseRequestBody = {
        languageCode: legacyLanguageCode,
        titleLanguageCode,
        descriptionLanguageCode,
        tone,
        useEmojis: effectiveUseEmojis,
        useHashtags: useHashtags !== false,
        emojiRetry: Boolean(emojiRetry),
        useBulletPoints,
        descriptionLength,
        generationMode: requestGenerationMode,
        ...(requestGenerationMode === "batch" && { batchPosition: batchItemIndex === 1 ? "first" : "later" }),
        generationAttemptId,
        modelPhotosEligible: imageUrls.length <= 18 && !/\/items\/[^/]+\/edit\/?$/.test(location.pathname) && applyGeneratedOutput && !getListingPhotoController()?.hasPairForSource(),
        includeBackPhoto: batchBack || (includeBack && listingModelEnabled === true && !!document.querySelector("#al-back-option:not([hidden]) input:checked")),
        modelPhotoSourceKey,
      };

      async function buildPreparedGeneratePayload(entries, options = {}) {
        const { imageUrls: preparedImages, imageMetadata } =
          await prepareImagesForGenerate(entries, options);
        const requestBody = {
          ...baseRequestBody,
          ...(homepageVisit?.enrolledAt <= Date.now() && Date.now() - homepageVisit.enrolledAt < 7 * 86400000
            ? { analyticsClientId: homepageVisit.clientId }
            : {}),
          imageUrls: preparedImages,
          imageMetadata,
        };

        if (/\S/.test(effectiveDescriptionFooterText)) {
          requestBody.descriptionFooterText = effectiveDescriptionFooterText;
        }

        const stored = !batchContext && await storeOversizedDomImages(requestBody, {
          accessToken: access_token,
          signal: batchSignal,
          assertActive: async () => {
            if (generationOwnerId && batchAuthUserId !== generationOwnerId) throw new Error("Your account changed. This generation has not been applied.");
            await checkRenewalInputs();
          },
        });
        return stored || maybeUseRemoteImagesForOversizedGeneratePayload(requestBody);
      }

      const retryKey = JSON.stringify({
        account: userId || access_token,
        listing: window.location.pathname,
        photos: imageUrls,
        ...baseRequestBody,
        generationAttemptId: undefined,
        descriptionFooterText: effectiveDescriptionFooterText,
      });
      if (
        pendingGenerationRequest?.key !== retryKey ||
        Date.now() - pendingGenerationRequest.createdAt >= 15 * 60 * 1000
      ) {
        pendingGenerationRequest = null;
      }
      let preparedGeneratePayload =
        (durableRequest ? {
          requestBody: JSON.parse(durableRequest.requestBodyJson),
          requestBodyJson: durableRequest.requestBodyJson,
          payloadFallback: durableRequest.payloadFallback,
        } : pendingGenerationRequest?.payload) ||
        (await buildPreparedGeneratePayload(imageEntries));
      let generationRequest = durableRequest ? {
        key: retryKey,
        requestId: durableRequest.requestId,
        payload: preparedGeneratePayload,
        createdAt: durableRequest.createdAt,
        uncertain: true,
      } : pendingGenerationRequest || {
        key: retryKey,
        requestId: createGenerationRequestId(),
        payload: preparedGeneratePayload,
        createdAt: Date.now(),
        uncertain: false,
      };
      let requestBodyJson = preparedGeneratePayload.requestBodyJson;
      let requestImageUrls = preparedGeneratePayload.requestBody.imageUrls;
      let requestImageMetadata =
        preparedGeneratePayload.requestBody.imageMetadata;
      if (preparedGeneratePayload.payloadFallback) {
        trackGenerationEvent("generate_payload_remote_fallback", {
          generationAttemptId,
          mode,
          ...preparedGeneratePayload.payloadFallback,
        });
      }

      let generationResponseData;
      let manualPending = false;
      const sendGenerateRequest = async (retryReason = null, previousRequestId = null) => {
        if (generationPathname === "/items/new") {
          // Single uploads normally finish during preparation. Wait only for
          // an observed in-flight upload, never for a thumbnail to change.
          const native = getActiveCapturedPromptUpload()?.nativeUpload;
          const deadline = Date.now() + 12000;
          while (["host_upload_pending", "host_identifying_file"].includes(native?.stage) &&
              generationRevision === originalPhotoRevision && generationPathname === location.pathname) {
            if (Date.now() >= deadline) throw new Error("Still uploading. Wait a moment.");
            await new Promise(resolve => setTimeout(resolve, 100));
          }
          if (listingChanged())
            throw new Error("The listing changed. Your edits have been kept.");
          if (uploadRejected()) throw new Error("Check the photos Vinted couldn’t upload.");
        }
        // Observe the preserved payload ID without changing its replay identity.
        authRequestGenerationAttemptId = preparedGeneratePayload.requestBody.generationAttemptId || generationAttemptId;
        if (batchContext) {
          const saved = await sendMessage({
            type: "SAVE_BATCH_GENERATION_REQUEST", ...batchContext, userId,
            request: { requestId: generationRequest.requestId, requestBodyJson, payloadFallback: preparedGeneratePayload.payloadFallback },
            replaceDefinitive: retryReason === "local_captured_images",
            previousRequestId,
          });
          if (!saved?.ok) throw new Error(saved?.error || "Could not save this generation safely. Your photos are still saved.");
        }
        const fetchStartedAt = Date.now();
        generateFetchDiagnostics = {
          generationAttemptId,
          phase: "fetch",
          startedAtMs: fetchStartedAt,
          generationMode: requestGenerationMode,
          photoCount: imageUrls.length,
          requestBodyImageCount: requestImageUrls.length,
          requestBodyBytes: requestBodyJson.length,
          compressedImageBytes: getCompressedImageBytes(
            requestImageUrls,
            requestImageMetadata,
          ),
          imageSourceSummary:
            summarizeImageSourcesForTelemetry(imageSourceTelemetry),
          payloadFallback: preparedGeneratePayload.payloadFallback,
          retryReason,
        };

        pendingGenerationRequest = generationRequest;
        let generateResponse;
        // Ordinary interruptions stay in this item and replay its exact saved
        // request. A prolonged outage still leaves an explicit recovery path.
        let waitingReported = false;
        let manualNetworkFailures = 0;
        for (let attempt = 0; ; attempt += 1) {
          if (batchSignal?.aborted) throw new Error("Batch stopped. Your photos are saved.");
          if (manualPending) {
            await checkPendingGenerationScope();
            if (Date.now() - fetchStartedAt >= 120000) throw new Error("Your generation is still finishing.");
          }
          if (batchContext && attempt > 0) {
            const current = await sendMessage({ type: "GET_BATCH_GENERATION_REQUEST", ...batchContext, userId });
            if (!current?.ok || current.request?.requestId !== generationRequest.requestId) {
              throw new Error(current?.error || "The batch changed. Your photos are saved.");
            }
          }
          // Bound both transport and response-body reads after a pending result.
          const pendingRequestAbort = manualPending ? new AbortController() : null;
          const pendingRequestTimer = pendingRequestAbort
            ? setTimeout(() => pendingRequestAbort.abort(), Math.max(1, 120000 - (Date.now() - fetchStartedAt)))
            : null;
          try {
            generateResponse = await fetch(`${API_BASE}/api/generate`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${access_token}`,
                "X-Autolister-Extension-Version":
                  chrome.runtime.getManifest().version,
                "X-Autolister-Client": "extension",
                "X-Autolister-Photo-Mode": "single-v1",
                "X-Autolister-Request-Id": generationRequest.requestId,
              },
              body: requestBodyJson,
              signal: pendingRequestAbort?.signal || batchSignal || undefined,
            });
            // Only these finite idempotency wait codes can replay the same
            // manual request automatically. Other conflicts remain terminal.
            if ([409, 503].includes(generateResponse.status)) {
              const pending = await generateResponse.clone().json().catch(() => null);
              if (["generation_in_progress", "generation_commit_pending"].includes(pending?.code)) {
                const retryAfter = Number(generateResponse.headers.get("Retry-After"));
                if (!batchContext) manualPending = true;
                throw Object.assign(new Error("Your generation is still finishing."), { generationPending: true, retryDelayMs: Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 1500 });
              }
            }
            if (generateResponse.ok) {
              generationResponseData = await generateResponse.json();
            }
            if (manualPending) await checkPendingGenerationScope();
            break;
          } catch (error) {
            generationRequest.uncertain = true;
            if (pendingRequestAbort?.signal.aborted) throw new Error("Your generation is still finishing.");
            if (!batchContext && !error.generationPending) manualNetworkFailures += 1;
            if (batchSignal?.aborted || (!batchContext && manualNetworkFailures >= 2) ||
                ((batchContext || manualPending) && Date.now() - fetchStartedAt >= 120000)) throw error;
            if (manualPending) await checkPendingGenerationScope();
            if (!batchContext && error.generationPending) {
              const delay = Math.max([700, 1500, 3000, 5000][Math.min(Math.max(attempt - 1, 0), 3)], error.retryDelayMs);
              const remaining = Math.max(0, 120000 - (Date.now() - fetchStartedAt));
              await new Promise(resolve => setTimeout(resolve, Math.min(delay, remaining)));
              // A timer can wake just before the wall-clock deadline. If the
              // requested wait exhausted the budget, never start another POST.
              if (delay >= remaining) throw error;
            }
            if (batchContext && attempt >= 1) {
              const waitingMessage = "Waiting for your connection. Your photos are saved.";
              showBatchTabStatus(error.retryDelayMs ? "Your generation is still finishing. Your photos are saved." : waitingMessage);
              if (!waitingReported) {
                waitingReported = true;
                await sendMessage({ type: "BATCH_ITEM_WAITING", ...batchContext, generationAttemptId,
                  reason: error.retryDelayMs ? "generation_pending" : "network_wait", message: error.retryDelayMs ? "Your generation is still finishing. Your photos are saved." : waitingMessage });
              }
              const delay = Math.max([700, 1500, 3000, 5000][Math.min(attempt - 1, 3)], error.retryDelayMs || 0);
              await new Promise((resolve, reject) => {
                const abort = () => { clearTimeout(timer); reject(new Error("Batch stopped. Your photos are saved.")); };
                const timer = setTimeout(() => { batchSignal?.removeEventListener("abort", abort); resolve(); }, delay);
                batchSignal?.addEventListener("abort", abort, { once: true });
                if (batchSignal?.aborted) abort();
              });
            }
          } finally {
            if (pendingRequestTimer !== null) clearTimeout(pendingRequestTimer);
          }
        }
        if (waitingReported) trackGenerationEvent("batch_worker_progress", { phase: "connection_recovered", itemIndex: batchContext.itemIndex });
        const definitiveFailure = [400, 401, 403, 413, 415, 422, 429].includes(
          generateResponse.status,
        );
        if (!generateResponse.ok && !definitiveFailure) {
          generationRequest.uncertain = true;
        }
        // A new input/limit rejection can start afresh. Once a prior outcome
        // is uncertain, even an expired sign-in must not discard its identity.
        if (definitiveFailure && generateResponse.status !== 401 && !generationRequest.uncertain) {
          if (pendingGenerationRequest === generationRequest) {
            pendingGenerationRequest = null;
          }
        }
        generateFetchDiagnostics.elapsedMs = Date.now() - fetchStartedAt;
        delete generateFetchDiagnostics.startedAtMs;
        return generateResponse;
      };

      let response = await sendGenerateRequest();
      if (batchSignal?.aborted) throw new Error("Batch stopped. Your photos are saved.");
      if (generationOwnerId && batchAuthUserId !== generationOwnerId) throw new Error("Your account changed. This generation has not been applied.");

      if (response.status === 401) {
        trackGenerationEvent("generate_error", { mode, status: 401 });
        noteAuthBlock("unauthorized", 401);
        ({ access_token, userId } = await getGenerationCredentials(true));
        if (manageButtonState) setGenerateBusyLabel("Generating");
        // A 401 did not authorize generation. Replay once with the renewed
        // token and the exact saved body/ID, including any uncertain request.
        response = await sendGenerateRequest("auth_renewal");
        if (response.status === 401) {
          authBlockReason = "unauthorized";
          throw new Error("Could not authorize generation. Please try again.");
        }
      }
      if (batchSignal?.aborted) throw new Error("Batch stopped. Your photos are saved.");
      if (generationOwnerId && batchAuthUserId !== generationOwnerId) throw new Error("Your account changed. This generation has not been applied.");
      if (response.status === 429 || response.status === 403) {
        const errData = await response.json();
        if (response.status === 403 && errData.code !== "account_paused") {
          trackGenerationEvent("generate_error", {
            mode,
            status: response.status,
            code: errData.code || null,
          });
          throw new Error(errData.error || "Request blocked.");
        }
        trackGenerationEvent("generate_limit_hit", {
          mode,
          status: response.status,
          code: errData.code || null,
          currentTier: errData.currentTier || null,
          nextTier: errData.nextTier || null,
        });
        const limitMessage = buildLimitMessage(errData);
        const pricingUrl = limitMessage.actionText ? await getPricingUrl() : null;
        if (limitMessage.paywall && pricingUrl) {
          showLimitPaywall({
            title: limitMessage.title || "Usage limit reached",
            message: limitMessage.message,
            options: limitMessage.options,
            trustNote: limitMessage.trustNote,
            actionText: limitMessage.actionText,
            actionUrl: pricingUrl,
            secondaryActionText: limitMessage.secondaryActionText,
            secondaryActionUrl: pricingUrl,
            limitCode: errData.code,
            currentTier: errData.currentTier,
          });
        } else {
          const isAccountPaused = errData.code === "account_paused";
          showToast(
            limitMessage.message,
            "error",
            pricingUrl
              ? {
                  text: limitMessage.actionText,
                  onClick: isAccountPaused
                    ? () => showAccountPausedPaywall(pricingUrl)
                    : null,
                  url: isAccountPaused ? null : pricingUrl,
                  secondaryText: limitMessage.secondaryActionText,
                  secondaryUrl: limitMessage.secondaryActionUrl,
                }
              : null,
            !isAccountPaused,
            isAccountPaused,
          );
        }
        if (errData.code === "account_paused") {
          trackGenerationEvent("account_paused_shown", {
            mode,
            status: response.status,
            code: errData.code,
          });
        }
        if (manageButtonState) {
          isBusy = false;
        }
        updateButtonUI();
        if (throwOnLimit) {
          throw new Error(limitMessage.message || "Usage limit reached.");
        }
        return { ok: false, limited: true };
      }
      if (!response.ok) {
        const { error } = await response.json().catch(() => ({}));
        if (
          shouldRetryGenerateWithLocalCapturedImages(
            response.status,
            error,
            requestImageMetadata,
          ) &&
          clearCapturedPromptUploadGenerationUrls("generate_remote_image_failed")
        ) {
          trackGenerationEvent("generate_retry_local_captured_images", {
            mode,
            status: response.status,
            message: error || null,
            generationAttemptId,
          });
          imageEntries = getUploadedImageEntries();
          imageUrls = imageEntries.map((entry) => entry.url);
          imageSourceTelemetry = buildImageSourceTelemetry(imageEntries);
          preparedGeneratePayload = await buildPreparedGeneratePayload(imageEntries, {
            ignoreGenerationUrls: true,
          });
          requestBodyJson = preparedGeneratePayload.requestBodyJson;
          requestImageUrls = preparedGeneratePayload.requestBody.imageUrls;
          requestImageMetadata =
            preparedGeneratePayload.requestBody.imageMetadata;
          const previousRequestId = generationRequest.requestId;
          generationRequest = {
            key: retryKey,
            requestId: createGenerationRequestId(),
            payload: preparedGeneratePayload,
            createdAt: Date.now(),
            uncertain: false,
          };
          response = await sendGenerateRequest("local_captured_images", previousRequestId);
          if (response.ok) {
            // Continue to normal success handling below.
          } else {
            const retryError = await response.json().catch(() => ({}));
            trackGenerationEvent("generate_error", {
              mode,
              status: response.status,
              message: retryError.error || null,
              retriedWithLocalCapturedImages: true,
            });
            throw new Error(retryError.error || `HTTP ${response.status}`);
          }
        } else {
          trackGenerationEvent("generate_error", {
            mode,
            status: response.status,
            message: error || null,
          });
          throw new Error(error || `HTTP ${response.status}`);
        }
      }

      const { title, description, measurementAdvice, offers = [] } = generationResponseData;
      if (
        typeof title !== "string" ||
        !title.trim() ||
        typeof description !== "string" ||
        !description.trim()
      ) {
        throw new Error("Generated listing response was incomplete.");
      }
      if (batchContext) {
        const current = await sendMessage({ type: "GET_BATCH_GENERATION_REQUEST", ...batchContext, userId });
        if (!current?.ok || current.request?.requestId !== generationRequest.requestId) {
          throw new Error(current?.error || "This batch changed while generation was running. Your photos are still saved.");
        }
      }
      if (applyGeneratedOutput && generationPathname === "/items/new") {
        if (listingChanged()) {
          throw new Error("The listing changed. Your edits have been kept.");
        }
        if (batchContext && (batchPhotoFormError(document.querySelector(SELECTORS.mediaGrid)) ||
            modelPhotoSourceKey !== getListingPhotoController()?.sourceKey())) {
          throw new Error("The photos changed. Review them before resuming.");
        }
      }
      if (pendingGenerationRequest === generationRequest) pendingGenerationRequest = null;
      trackGenerationEvent("generate_success", {
        generationAttemptId, generationRequestId: generationRequest.requestId,
        mode,
        photoCount: imageUrls.length,
        titleLanguageCode,
        descriptionLanguageCode,
        useEmojis: effectiveUseEmojis,
        emojiRetry: Boolean(emojiRetry),
        hasMeasurementAdvice: Boolean(measurementAdvice && measurementAdvice.trim()),
      });
      if (!generationResponseData.modelPhotos && requestImageMetadata.some(isCapturedStoragePayload)) {
        clearCapturedPromptUploadGenerationUrls("generate_success");
      }
      if (
        !generationResponseData.modelPhotos &&
        requestImageMetadata.some(
          (metadata) => metadata?.capturedUploadSource === "phone_upload_single",
        )
      ) {
        finishCapturedPromptUploadPhoneSessions();
      }
      const titleInput = document.querySelector(SELECTORS.title);
      const descInput = document.querySelector(SELECTORS.description);

      if (!applyGeneratedOutput || reviewOriginals) trackGenerationEvent("listing_review", { generationAttemptId, lastConfirmedStage: "generation_received" });
      let outputEditTracker;
      const beginEditTracking = (initiallyApplied) => outputEditTracker = startGenerationOutputEditTracking({
        generationAttemptId, generationOwnerId, requestId: generationRequest.requestId, mode, photoCount: imageUrls.length,
        titleLanguageCode, descriptionLanguageCode, descriptionApplyChoice,
        generatedTitle: title, generatedDescription: description, initiallyApplied,
      });
      if (applyGeneratedOutput) {
        if (reviewOriginals) {
          if (
            window.location.pathname !== reviewRoute.pathname ||
            titleInput?.value !== reviewOriginals.title ||
            descInput?.value !== reviewOriginals.description
          ) {
            throw new Error("This listing changed while suggestions were being prepared.");
          }
          renderListingReviewSuggestions(
            reviewOriginals,
            { title, description },
            reviewRoute, beginEditTracking([]),
          );
        } else {
          if (titleInput) setListingFieldValue(titleInput, title);
          if (descInput) applyGeneratedDescription(descInput, description);
          if (generationResponseData.modelPhotos && requestGenerationMode !== "batch" && !/\/items\/\d+\/edit/.test(location.pathname)) {
            void getListingPhotoController()?.start(generationResponseData.modelPhotos, generationOwnerId, modelPhotoSourceKey);
          }

          void globalThis.AutoListerFlowEvidence?.confirmFields({
            expectedAccountId: generationOwnerId,
            operationId: generationAttemptId, expectedTitle: title, expectedDescription: description,
            titleInput, descriptionInput: descInput, wait: waitForGeneratedListingFields,
            photoCount: imageUrls.length, gridSelector: SELECTORS.mediaGrid, imageSelector: SELECTORS.mediaImage,
          });

          if (titleInput?.value === title && descInput?.value === description)
            await cacheDraft(generationOwnerId, batchContext, generationResponseData.modelPhotos?.jobId,
              title, description, imageUrls.length).catch(() => {});
          beginEditTracking(["title", "description"].filter(f =>
            f === "title" ? titleInput?.value === title : descInput?.value === description));
        }

        if (requestGenerationMode !== "batch") {
          resetBackChoice();
          void refreshPhotoCredits();
        }
        if (manageButtonState) setButtonSuccessState();
      }


      if (applyGeneratedOutput) markInlineLanguageHintDone();

      if (applyGeneratedOutput && manageButtonState) await queueGenerationOffers(offers);

      authAction?.finish("succeeded", { generationAttemptId: authRequestGenerationAttemptId, statusCode: response.status });
      return { ok: true, title, description, measurementAdvice, offers, generationAttemptId, beginEditTracking,
        modelPhotos: generationResponseData.modelPhotos };
    } catch (err) {
      authAction?.finish(authBlockReason ? "blocked" : batchSignal?.aborted ? "cancelled" : "failed", {
        generationAttemptId: authRequestGenerationAttemptId,
        ...(authBlockReason ? { reason: authBlockReason, statusCode: authBlockReason === "unauthorized" ? 401 : 0 } : {}),
      });
      if (!batchSignal?.aborted) console.error("AutoLister AI Error:", err);
      if (generateFetchDiagnostics?.startedAtMs) {
        generateFetchDiagnostics.elapsedMs =
          Date.now() - generateFetchDiagnostics.startedAtMs;
        delete generateFetchDiagnostics.startedAtMs;
      }
      const toastMessage = err.message || "An unexpected error occurred.";
      const isWaitingMessage = isGenerateWaitingMessage(toastMessage);
      if (batchSignal?.aborted) {
        trackGenerationEvent("generate_cancelled", { mode, reason: "batch_stopped" });
      } else if (!isWaitingMessage) {
        trackGenerationEvent(
          "generate_error",
          buildGenerateFailureDiagnostics(err, {
            mode,
            ...(generateFetchDiagnostics || {}),
          }),
        );
      }
      if (manageButtonState) {
        showToast(toastMessage, isWaitingMessage ? "info" : "error");
        isBusy = false;
      }
      updateButtonUI();
      throw err;
    }
  }

  async function onGenerateClick(event) {
    document.querySelector("#quickvint-toast.success .toast-close")?.click();
    if (guestListing() && !guestDraftUsed) {
      if (event?.isTrusted && !isBusy) await runGuestDraft();
      return;
    }
    if (!isAuthenticated) {
      trackGrowthEvent("generate_blocked", { reason: "signed_out" });
      if (guestListing()) return showGuestPlans("generate");
      await openSignInPopup("generate_blocked", { reason: "signed_out" });
      return;
    }

    // A settled guest receipt can precede an account refresh. Check current
    // access before prompting to replace any of the seller's existing text.
    if (guestDraftUsed && !isListingEditPage()) {
      const owner = batchAuthUserId, path = location.pathname;
      const restore = setActionButtonLoading(generateBtn, "Checking...");
      const capacity = await fetchBatchGenerationCapacity().finally(restore);
      if (owner !== batchAuthUserId || path !== location.pathname || !isAuthenticated) return;
      if (!capacity.allowed) return showBatchCapacityBlocked(capacity);
    }
    const descInputBeforeGenerate = document.querySelector(SELECTORS.description);
    const descriptionApplyChoice = descInputBeforeGenerate
      ? await getDescriptionApplyChoice(descInputBeforeGenerate)
      : "replace";

    if (descriptionApplyChoice === "cancel") {
      trackGrowthEvent("generate_cancelled", { reason: "description_apply_choice" });
      return;
    }

    try {
      await generateCurrentListing({
        descriptionApplyChoice,
        manageButtonState: true,
        showMeasurementAdvice: true,
      });
    } catch (err) {
      // generateCurrentListing already renders the user-facing error for manual clicks.
    }
  }

  function initializeListingToolsCollapse(toolsWrapper) {
    if (!toolsWrapper || toolsWrapper.dataset.collapseReady === "true") return;
    const primaryTools = toolsWrapper.querySelector(".quickvint-primary-tools");
    const toolOptions = toolsWrapper.querySelector(".quickvint-tool-options");
    if (!primaryTools || !toolOptions) return;

    toolsWrapper.dataset.collapseReady = "true";
    toolsWrapper.classList.add("is-hydrating");

    const collapseButton = document.createElement("button");
    collapseButton.type = "button";
    collapseButton.className = "quickvint-tools-collapse";
    collapseButton.setAttribute("aria-label", "Collapse AutoLister AI tools");
    collapseButton.innerHTML = `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="m7 14 5-5 5 5" />
      </svg>
    `;
    primaryTools.appendChild(collapseButton);

    const expandedShell = document.createElement("div");
    expandedShell.className = "quickvint-tools-expanded-shell";
    const expanded = document.createElement("div");
    expanded.className = "quickvint-tools-expanded";
    expanded.appendChild(primaryTools);
    expanded.appendChild(toolOptions);
    expandedShell.appendChild(expanded);

    const compactButton = document.createElement("button");
    compactButton.type = "button";
    compactButton.className = "quickvint-tools-compact";
    compactButton.setAttribute("aria-label", "Expand AutoLister AI tools");
    compactButton.innerHTML = `
      <span class="quickvint-tools-compact-mark" aria-hidden="true">
        <svg viewBox="0 0 24 24"><path d="M12 2.5c.7 5.2 4.3 8.8 9.5 9.5-5.2.7-8.8 4.3-9.5 9.5-.7-5.2-4.3-8.8-9.5-9.5 5.2-.7 8.8-4.3 9.5-9.5Z" /></svg>
      </span>
      <span>AutoLister AI</span>
      <svg class="quickvint-tools-compact-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5" /></svg>
    `;
    toolsWrapper.appendChild(expandedShell);
    toolsWrapper.appendChild(compactButton);
    let preferredCollapsed = false;

    const setCollapsed = (collapsed, persist) => {
      toolsWrapper.classList.toggle("is-collapsed", collapsed);
      collapseButton.setAttribute("aria-expanded", String(!collapsed));
      compactButton.setAttribute("aria-expanded", String(!collapsed));
      expandedShell.setAttribute("aria-hidden", String(collapsed));
      expandedShell.inert = collapsed;
      compactButton.inert = !collapsed;
      if (persist) {
        preferredCollapsed = collapsed;
        chrome.storage.local.set({ [LISTING_TOOLS_COLLAPSED_KEY]: collapsed });
      }
    };

    const syncCollapseAvailability = () => {
      const enabled = isAuthenticated === true || guestListing();
      collapseButton.hidden = !enabled;
      compactButton.hidden = !enabled;
      collapseButton.style.display = enabled ? "" : "none";
      compactButton.style.display = enabled ? "" : "none";
      setCollapsed(enabled && preferredCollapsed, false);
    };
    toolsWrapper.__quickvintSyncCollapse = syncCollapseAvailability;

    collapseButton.addEventListener("click", () => setCollapsed(true, true));
    compactButton.addEventListener("click", () => setCollapsed(false, true));
    syncCollapseAvailability();
    chrome.storage.local.get(
      { [LISTING_TOOLS_COLLAPSED_KEY]: false },
      (storage) => {
        preferredCollapsed = Boolean(storage[LISTING_TOOLS_COLLAPSED_KEY]);
        syncCollapseAvailability();
        requestAnimationFrame(() => toolsWrapper.classList.remove("is-hydrating"));
      },
    );
  }

  function isListingEditorPage() {
    return window.location.pathname === "/items/new" || isListingEditPage();
  }

  async function maybeShowReleaseUpdate() {
    if (!isListingEditorPage() || releaseUpdateCheckStarted || document.getElementById('quickvint-model-control')) return;
    releaseUpdateCheckStarted = true;

    let storage;
    try {
      storage = await chrome.storage.local.get({ [RELEASE_UPDATE_SEEN_KEY]: false });
    } catch {
      return;
    }
    if (storage[RELEASE_UPDATE_SEEN_KEY] || !isListingEditorPage()) return;

    const widget = document.createElement("aside");
    widget.id = RELEASE_UPDATE_WIDGET_ID;
    widget.setAttribute("aria-label", "AutoLister update");
    widget.innerHTML = `
      <button type="button" class="quickvint-update-trigger" aria-expanded="false">
        <span class="quickvint-update-trigger-copy">
          <strong>AutoLister AI</strong>
          <small>UPDATE · 6 AUG 2026</small>
        </span>
        <span class="quickvint-update-chevron" aria-hidden="true">›</span>
      </button>
      <section class="quickvint-update-panel" hidden>
        <header class="quickvint-update-header">
          <div>
            <div class="quickvint-update-kicker">AutoLister AI</div>
            <h2>What’s new</h2>
            <div class="quickvint-update-date">6 August 2026</div>
          </div>
          <button type="button" class="quickvint-update-close" aria-label="Dismiss update">×</button>
        </header>
        <div class="quickvint-update-notes">
          <article class="quickvint-update-note">
            <h3>Continue an interrupted batch</h3>
            <p>If Chrome stops it, pick up after the last finished listing.</p>
          </article>
          <article class="quickvint-update-note">
            <h3>Phone and computer together</h3>
            <p>Choose either upload method from the same button.</p>
          </article>
          <article class="quickvint-update-note">
            <h3>More room while listing</h3>
            <p>Collapse AutoLister tools for a cleaner page.</p>
          </article>
        </div>
      </section>
    `;

    const trigger = widget.querySelector(".quickvint-update-trigger");
    const panel = widget.querySelector(".quickvint-update-panel");
    const markSeen = () =>
      chrome.storage.local.set({ [RELEASE_UPDATE_SEEN_KEY]: true }).catch(() => {});
    trigger.addEventListener("click", () => {
      markSeen();
      trigger.hidden = true;
      trigger.setAttribute("aria-expanded", "true");
      panel.hidden = false;
    });
    widget.querySelector(".quickvint-update-close").addEventListener("click", () => {
      markSeen();
      widget.remove();
    });
    document.body.appendChild(widget);
  }

  // --- INJECTION & OBSERVATION LOGIC ---

  function injectButton() {
    if (!globalThis.AutoListerListingTools) maybeShowReleaseUpdate();
    const existingBtn = document.getElementById(BTN_ID);
    if (existingBtn) {
      generateBtn = existingBtn;
      phoneBtn = document.getElementById(PHONE_BTN_ID);
      batchBtn = document.getElementById(BATCH_BTN_ID);

      reportBtn = document.getElementById(REPORT_BTN_ID);
      if (!reportBtn) {
        reportBtn = createReportButton();
        existingBtn.closest(".quickvint-primary-tools")?.appendChild(reportBtn);
      }
      emojiToggleBtn = document.getElementById(EMOJI_TOGGLE_ID);
      hashtagsToggleBtn = document.getElementById(HASHTAGS_TOGGLE_ID);
      outputShapeToggleBtn = document.getElementById(OUTPUT_SHAPE_TOGGLE_ID);
      if (!outputShapeToggleBtn) {
        const toolOptions = document.querySelector(".quickvint-tool-options");
        outputShapeToggleBtn = createOutputShapeToggleButton();
        toolOptions?.insertBefore(outputShapeToggleBtn, hashtagsToggleBtn || null);
      }
      descriptionFooterBtn = document.getElementById(DESCRIPTION_FOOTER_BTN_ID);
      descriptionFooterEditBtn = document.getElementById(
        DESCRIPTION_FOOTER_EDIT_BTN_ID,
      );
      if (!descriptionFooterBtn) {
        document
          .querySelector(".quickvint-tool-options")
          ?.appendChild(createDescriptionFooterControl());
      }
      descriptionLengthToggle = document.getElementById(
        DESCRIPTION_LENGTH_TOGGLE_ID,
      );
      signInBtn = document.getElementById(SIGN_IN_BTN_ID);
      initializeListingToolsCollapse(existingBtn.closest(".quickvint-tools"));
      enhanceListingTools(existingBtn.closest(".quickvint-tools"));
      injectFieldLanguageControls();
      syncEmojiToggleState();
      syncHashtagsToggleState();
      syncOutputShapeToggleState();
      syncDescriptionFooterButtonState();
      syncDescriptionLengthToggleState();
      updateButtonUI();
      maybePostDomCanaryPass();
      globalThis.dispatchEvent(new CustomEvent('autolister-listing-tools-ready'));
      return true;
    }

    const titleEl = document.querySelector(SELECTORS.title);
    if (!titleEl) return false;

    const container = titleEl.closest("div");
    if (container && container.parentNode) {
      const btnContainer = document.createElement("div");
      // Fallback until the native photo section is available.
      btnContainer.style.marginTop = "16px";

      // Wrapper for primary actions and lightweight preferences.
      const toolsWrapper = document.createElement("div");
      toolsWrapper.className = "quickvint-tools";
      const primaryTools = document.createElement("div");
      primaryTools.className = "quickvint-primary-tools";
      const toolOptions = document.createElement("div");
      toolOptions.className = "quickvint-tool-options";
      const styleOptions = document.createElement("div");
      const extraOptions = document.createElement("div");
      styleOptions.className = extraOptions.className = "quickvint-preference-row";

      generateBtn = createButton();
      phoneBtn = createUploadButton("single");
      batchBtn = createUploadButton("batch");
      reportBtn = createReportButton();
      descriptionLengthToggle = createDescriptionLengthToggle();
      outputShapeToggleBtn = createOutputShapeToggleButton();
      hashtagsToggleBtn = createHashtagsToggleButton();
      const descriptionFooterControl = createDescriptionFooterControl();
      emojiToggleBtn = createEmojiToggleButton();
      signInBtn = createSignInComponent();

      primaryTools.appendChild(generateBtn);
      primaryTools.append(phoneBtn, batchBtn);
      primaryTools.appendChild(reportBtn);
      styleOptions.append(descriptionLengthToggle, outputShapeToggleBtn, hashtagsToggleBtn);
      extraOptions.append(descriptionFooterControl, emojiToggleBtn);
      toolOptions.append(styleOptions, extraOptions);
      toolsWrapper.appendChild(primaryTools);
      toolsWrapper.appendChild(toolOptions);
      btnContainer.appendChild(toolsWrapper);
      btnContainer.appendChild(signInBtn);

      container.parentNode.insertBefore(btnContainer, container.nextSibling);
      initializeListingToolsCollapse(toolsWrapper);
      enhanceListingTools(toolsWrapper);
      injectFieldLanguageControls();
      updateButtonUI();
      maybePostDomCanaryPass();
      globalThis.dispatchEvent(new CustomEvent('autolister-listing-tools-ready'));
      return true;
    }
    return false;
  }

  function startInjectionObserver() {
    if (injectButton()) return;
    const pollInterval = setInterval(() => {
      if (injectButton()) {
        clearInterval(pollInterval);
      }
    }, 100);

    const observer = new MutationObserver(() => {
      if (injectButton()) {
        observer.disconnect();
        clearInterval(pollInterval);
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }

  // The host keeps ownership of the original uploads and the Publish action.
  async function generateGuestDraft() {
    const current = guestListing;
    if (!current()) return {key: "Sign in"};
    const title = document.querySelector(SELECTORS.title);
    const description = document.querySelector(SELECTORS.description);
    const urls = getUploadedImageUrls();
    if (!urls.length) return {key: "guestPhotos"};
    if (!title || !description) return {key: "guestFailed"};
    const unchanged = () => current() && title.isConnected && description.isConnected &&
      JSON.stringify(urls) === JSON.stringify(getUploadedImageUrls());
    const photos = [];
    let remaining = 3200000;
    for (const url of urls.slice(0, 10)) {
      if (!unchanged()) return {key: "guestFailed"};
      const data = (await compressImage(url, 1024, 0.78)).split(",")[1];
      if (data.length > remaining) break;
      photos.push(data);
      remaining -= data.length;
    }
    if (!photos.length || !unchanged()) return {key: "guestFailed"};
    const settings = await chrome.storage.local.get([
      "selectedLanguage", "selectedTitleLanguage", "selectedDescriptionLanguage",
      LANGUAGE_PREFERENCE_TOUCHED_KEY, "descriptionLength", "useBulletPoints",
      "useHashtags", "useEmojis", DESCRIPTION_FOOTER_STORAGE_KEY,
    ]);
    const language = resolveListingLanguagePreferences(settings);
    ensureDescriptionFooterListingState();
    const note = descriptionFooterIncludeForListing ? settings[DESCRIPTION_FOOTER_STORAGE_KEY] : "";
    if (!unchanged()) return {key: "guestFailed"};
    const result = await sendMessage({
      type: "CREATE_FIRST_DRAFT", photos, language: language.descriptionLanguageCode,
      preferences: {
        titleLanguage: language.titleLanguageCode,
        descriptionLength: normalizeDescriptionLength(settings.descriptionLength),
        useBulletPoints: settings.useBulletPoints !== false,
        useHashtags: settings.useHashtags !== false,
        useEmojis: settings.useEmojis !== false,
        includeFront: Boolean(listingModelEnabled),
      },
    });
    if (result?.status === 429 && result.used) return {used:true, key:"guestLimit"};
    if (!result?.ok || !result.title || !result.description) return {key:"guestFailed"};
    const body = note && validateDescriptionFooterText(note).ok
      ? result.description + "\n\n" + note : result.description;
    if (!unchanged() || title.value.trim() || description.value.trim()) {
      return {used:true, review:result.title + "\n\n" + body, front:result.front};
    }
    setListingFieldValue(title, result.title);
    setListingFieldValue(description, body);
    // Attach only on the unchanged listing where the seller opted in.
    // Keep a downloadable copy if Vinted rejects the file.
    if (result.front && listingModelEnabled && unchanged() && getVisibleUploadedPhotoCount() < 20) {
      try {
        const bytes = Uint8Array.from(atob(result.front), char => char.charCodeAt(0));
        const file = new File([bytes], "autolister-primary.jpg", {type:"image/jpeg"});
        const attached = await getListingPhotoController()?.attachGuestFront(file, () =>
          current() && listingModelEnabled && title.isConnected && description.isConnected &&
          title.value === result.title && description.value === body);
        if (!attached) return {used:true, front:result.front};
      } catch { return {used:true, front:result.front}; }
    } else if (result.front) {
      return {used:true, front:result.front};
    }
    return {used:true, front:result.front};
  }

  async function runGuestDraft(fromBatch = false) {
    const toolbar = generateBtn.closest(".quickvint-tools");
    const status = document.createElement("div");
    status.className = "al-guest-result";
    status.setAttribute("role", "status");
    toolbar.querySelector(".al-guest-result")?.remove();
    toolbar.append(status);
    const copy = globalThis.AutoListerListingCopy;
    isBusy = true;
    updateButtonUI();
    try {
      const result = await generateGuestDraft();
      if (!status.isConnected || !guestListing()) return;
      if (result.used) guestDraftUsed = true;
      if (result.key && result.key !== "guestLimit") status.textContent = copy.text(result.key);
      if (result.key === "guestLimit" && !fromBatch) await showGuestPlans("generate");
      if (result.key === "guestPhotos") {
        const grid = document.querySelector(SELECTORS.mediaGrid);
        if (grid) {
          const observer = new MutationObserver(() => {
            if (getVisibleUploadedPhotoCount() || !status.isConnected) {
              observer.disconnect();
              status.remove();
            }
          });
          observer.observe(grid, {childList:true,subtree:true});
          setTimeout(() => {observer.disconnect();status.remove();}, 6000);
        }
      }
      if (result.review) {
        const text = document.createElement("p");
        text.textContent = result.review;
        status.append(text);
      }
      if (result.front) {
        const download = document.createElement("a");
        download.download = "autolister-front.jpg";
        download.href = "data:image/jpeg;base64," + result.front;
        const image = document.createElement("img");
        image.src = download.href;
        image.alt = "";
        download.append(image, copy.text("guestPhoto"));
        status.append(download);
      }
      return result;
    } catch {
      status.textContent = copy.text("guestFailed");
    } finally {
      if (!status.hasChildNodes()) status.remove();
      isBusy = false;
      updateButtonUI();
    }
  }

  function enhanceListingTools(wrapper) {
    globalThis.AutoListerListingTools?.enhance(wrapper, {
      hasPhotos: () => (!guestListing() || !guestDraftUsed) && getVisibleUploadedPhotoCount() > 0 && getUploadedImageUrls().length > 0,
      canGuide: () => (isAuthenticated === true || guestListing()) && !isBusy &&
        !isPhoneUploadGenerateInFlight && !isPhoneUploadLockInFlight &&
        !batchComputerUploadPromise && !activeTabJobHeartbeat,
    });
  }

  function getMemberId(pathname = window.location.pathname) {
    return pathname.match(/^\/member\/(\d+)(?:[-/]|$)/)?.[1] || null;
  }

  function getRenderedCurrentMemberId() {
    for (const link of document.querySelectorAll('header a[href*="/member/"]')) {
      try {
        const url = new URL(link.href, window.location.origin);
        if (url.origin === window.location.origin) {
          const memberId = getMemberId(url.pathname);
          if (memberId) return memberId;
        }
      } catch {}
    }

    const userIdPattern =
      /(?:initialUserState\\?":\{\\?"user|(?:^|[,\{])\\?"currentUser)\\?":\{[^{}]{0,500}?\\?"id\\?":(\d+)/;
    for (const script of document.scripts) {
      const memberId = script.textContent?.match(userIdPattern)?.[1];
      if (memberId) return memberId;
    }
    return null;
  }

  function isVisible(element) {
    return Boolean(
      element &&
        (element.offsetWidth || element.offsetHeight || element.getClientRects().length),
    );
  }

  async function loadWardrobeRewriteCapacity() {
    const requestId = ++wardrobeRewriteCapacityRequestId;
    wardrobeRewriteCapacityLoading = true;
    wardrobeRewriteCapacity = null;
    let capacity;
    try {
      capacity = await fetchBatchGenerationCapacity();
    } catch (error) {
      capacity = {
        allowed: false,
        available: 0,
        reason: "service_unavailable",
        error: error?.message || "Availability unavailable",
      };
    } finally {
      if (requestId === wardrobeRewriteCapacityRequestId) {
        wardrobeRewriteCapacity = capacity;
        wardrobeRewriteCapacityLoading = false;
      }
    }
    return capacity;
  }

  function refreshWardrobeRewriteCapacity(
    shell = document.querySelector(".quickvint-wardrobe-rewrite-shell"),
  ) {
    if (isAuthenticated !== true) {
      wardrobeRewriteCapacityRequestId += 1;
      wardrobeRewriteCapacityLoading = false;
      wardrobeRewriteCapacity = null;
      wardrobeRewriteCapacityPrefetch = null;
      renderWardrobeRewriteCapacity(shell, wardrobeRewriteCapacity);
      return Promise.resolve(null);
    }
    if (!shell) return Promise.resolve(null);

    const request = loadWardrobeRewriteCapacity();
    renderWardrobeRewriteCapacity(shell, wardrobeRewriteCapacity);
    return request.then(() => {
      renderWardrobeRewriteCapacity(shell, wardrobeRewriteCapacity);
      return wardrobeRewriteCapacity;
    });
  }

  function animateWardrobeRewriteCapacity(badge, delay = 0) {
    if (!badge || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    badge.animate(
      [
        { opacity: 0, transform: "translate(-50%, 8px) scale(.96)" },
        { opacity: 1, transform: "translate(-50%, 0) scale(1)" },
      ],
      {
        duration: 420,
        delay,
        easing: "cubic-bezier(.22, 1, .36, 1)",
        fill: "backwards",
      },
    );
  }

  function renderWardrobeRewriteCapacity(shell, state) {
    const badge = shell?.querySelector(".quickvint-wardrobe-rewrite-capacity");
    const cta = shell?.querySelector(".quickvint-wardrobe-rewrite-cta");
    if (!badge || !cta) return;

    const wasHidden = badge.hidden;
    const hasVerifiedCapacity = Boolean(
      state?.allowed && Number(state.available) > 0,
    );
    const hasConfirmedBlock = Boolean(
      state && !state.allowed && PAYWALL_ALLOWED_CODES.has(state.reason),
    );
    const hasCapacityError = Boolean(
      isAuthenticated === true &&
        !wardrobeRewriteCapacityLoading &&
        !hasVerifiedCapacity &&
        !hasConfirmedBlock,
    );
    badge.replaceChildren();
    badge.hidden =
      wardrobeRewriteCapacityLoading || isAuthenticated === null;
    if (isAuthenticated === false) {
      badge.textContent = "Sign in to check availability";
    } else if (wardrobeRewriteCapacityLoading || isAuthenticated === null) {
      badge.textContent = "";
    } else if (hasCapacityError) {
      badge.append("Availability unavailable");
      const retry = document.createElement("button");
      retry.type = "button";
      retry.className = "quickvint-wardrobe-rewrite-capacity-retry";
      retry.textContent = "Retry";
      retry.addEventListener("click", () => refreshWardrobeRewriteCapacity(shell));
      badge.append(retry);
    } else {
      const available = state?.available || 0;
      badge.textContent = `${available} listing${available === 1 ? "" : "s"} available`;
    }
    if (wasHidden && !badge.hidden) animateWardrobeRewriteCapacity(badge);

    cta.disabled =
      isAuthenticated === null ||
      (isAuthenticated === true &&
        (wardrobeRewriteCapacityLoading ||
          (!hasVerifiedCapacity && !hasConfirmedBlock)));
    cta.onclick = async () => {
      if (isAuthenticated === false) return openSignInPopup("wardrobe_rewrite_cta");
      if (!wardrobeRewriteCapacity?.allowed || !wardrobeRewriteCapacity.available) {
        return showBatchCapacityBlocked(wardrobeRewriteCapacity || {});
      }
      wardrobeRewriteApplyMode = null;
      wardrobeRewriteWidget
        ?.querySelector(".quickvint-wardrobe-rewrite-preference")
        ?.reset();
      setWardrobeRewriteStep("preference");
    };
  }

  function setWardrobeRewriteStep(step) {
    const widget = wardrobeRewriteWidget;
    if (!widget || !["intro", "preference", "selection"].includes(step)) return;
    const incoming = widget.querySelector(
      step === "intro"
        ? ".quickvint-wardrobe-rewrite-intro"
        : step === "preference"
          ? ".quickvint-wardrobe-rewrite-preference"
          : ".quickvint-wardrobe-rewrite-instruction",
    );
    const shouldAnimate = incoming.hidden;
    widget.querySelector(".quickvint-wardrobe-rewrite-intro").hidden = step !== "intro";
    widget.querySelector(".quickvint-wardrobe-rewrite-preference").hidden = step !== "preference";
    widget.querySelector(".quickvint-wardrobe-rewrite-instruction").hidden = step !== "selection";
    widget.classList.toggle("quickvint-wardrobe-rewrite-step-active", step !== "intro");
    for (const control of widget.querySelectorAll(
      ".quickvint-wardrobe-rewrite-minimize, .quickvint-wardrobe-rewrite-compact",
    )) {
      control.hidden = step !== "intro";
      control.disabled = step !== "intro";
    }
    if (step === "preference") {
      const selected = widget.querySelector(
        `input[name="quickvint-wardrobe-apply-mode"][value="${wardrobeRewriteApplyMode}"]`,
      );
      if (selected) selected.checked = true;
      widget.querySelector(".quickvint-wardrobe-rewrite-continue").disabled =
        !wardrobeRewriteApplyMode;
    }
    if (
      shouldAnimate &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      incoming.animate(
        [
          { opacity: 0, transform: "translateY(6px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        { duration: 220, easing: "cubic-bezier(.22, 1, .36, 1)" },
      );
    }
  }

  function readWardrobeListingCard(gridItem) {
    const root = gridItem.querySelector('[data-testid^="product-item-id-"]');
    const id = root?.dataset.testid?.match(/^product-item-id-(\d+)$/)?.[1];
    const link = root?.querySelector('a[data-testid$="--overlay-link"][href]');
    const image = root?.querySelector(`[data-testid="product-item-id-${id}--image"]`);
    if (!id || !link || !image) return null;
    let url;
    try {
      url = new URL(link.href, location.origin);
    } catch {
      return null;
    }
    if (url.origin !== location.origin || url.pathname !== `/items/${id}`) return null;
    const status =
      root.querySelector('[data-testid$="--status-text"]')?.textContent?.trim().toLowerCase() ||
      "active";
    if (status === "sold" || (status !== "active" && status !== "hidden")) return null;
    return {
      id,
      itemUrl: url.href,
      editUrl: `${location.origin}/items/${id}/edit`,
      status,
      gridItem,
      image,
    };
  }

  function isWardrobeSelectionLocked() {
    return ["starting", "active"].includes(wardrobeSelectionJobStatus);
  }

  function setWardrobeSelectionFeedback(controller, message, state = "") {
    const feedback = controller?.querySelector(".quickvint-wardrobe-selection-feedback");
    if (!feedback) return;
    feedback.textContent = message || "";
    if (state) feedback.dataset.state = state;
    else delete feedback.dataset.state;
  }

  function updateWardrobeSelection() {
    const selectedCount = wardrobeRewriteSelectedItems.size;
    const atCapacity = selectedCount >= wardrobeSelectionCapacity;
    const locked = isWardrobeSelectionLocked() || wardrobeSelectionJobStatus === "terminal";
    for (const button of document.querySelectorAll(".quickvint-wardrobe-select-item")) {
      const selected = wardrobeRewriteSelectedItems.has(button.dataset.wardrobeId);
      button.setAttribute("aria-pressed", String(selected));
      button.setAttribute(
        "aria-label",
        `${selected ? "Unselect" : "Select"} ${button.dataset.wardrobeTitle}`,
      );
      const check = button.querySelector(".quickvint-wardrobe-select-check");
      const label = selected ? "✓" : "";
      if (check?.textContent !== label) check.textContent = label;
      button.disabled = locked || (!selected && atCapacity);
      button.closest(".quickvint-wardrobe-selection-item")?.classList.toggle(
        "quickvint-wardrobe-item-selected",
        selected,
      );
    }
    const count = wardrobeSelectionController?.querySelector(
      ".quickvint-wardrobe-selection-count",
    );
    if (count) {
      count.textContent = `${selectedCount} selected`;
    }
    const start = wardrobeSelectionController?.querySelector(
      ".quickvint-wardrobe-selection-start",
    );
    if (start) {
      start.disabled =
        wardrobeSelectionJobStatus !== "idle" ||
        selectedCount === 0 ||
        selectedCount > wardrobeSelectionCapacity;
    }
    for (const trigger of
      wardrobeSelectionController?.querySelectorAll(".quickvint-lang-trigger") || []) {
      trigger.disabled = isWardrobeSelectionLocked();
    }
    const cancel = wardrobeSelectionController?.querySelector(
      ".quickvint-wardrobe-selection-cancel",
    );
    if (cancel) cancel.disabled = isWardrobeSelectionLocked();
    const exit = wardrobeRewriteWidget?.querySelector(
      ".quickvint-wardrobe-rewrite-exit",
    );
    if (exit) exit.disabled = isWardrobeSelectionLocked();
  }

  function decorateWardrobeListingCards() {
    if (!wardrobeSelectionGrid) return;
    for (const gridItem of wardrobeSelectionGrid.querySelectorAll('[data-testid="grid-item"]')) {
      const card = readWardrobeListingCard(gridItem);
      if (!card || gridItem.querySelector(".quickvint-wardrobe-select-item")) continue;
      card.image.classList.add("quickvint-wardrobe-selection-item");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "quickvint-wardrobe-select-item";
      button.innerHTML = '<span class="quickvint-wardrobe-select-check" aria-hidden="true"></span>';
      button.dataset.wardrobeId = card.id;
      button.dataset.wardrobeTitle = card.image.querySelector("img")?.alt || `Item ${card.id}`;
      button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (wardrobeRewriteSelectedItems.has(card.id)) {
          wardrobeRewriteSelectedItems.delete(card.id);
        } else if (wardrobeRewriteSelectedItems.size < wardrobeSelectionCapacity) {
          wardrobeRewriteSelectedItems.set(card.id, card);
        }
        updateWardrobeSelection();
      });
      card.image.append(button);
    }
    updateWardrobeSelection();
  }

  function stopWardrobeSelection() {
    stopTabJobHeartbeat();
    wardrobeSelectionObserver?.disconnect();
    wardrobeSelectionObserver = null;
    if (wardrobeSelectionPagehide) {
      window.removeEventListener("pagehide", wardrobeSelectionPagehide);
      wardrobeSelectionPagehide = null;
    }
    if (wardrobeSelectionOwnershipTimer) clearInterval(wardrobeSelectionOwnershipTimer);
    wardrobeSelectionOwnershipTimer = null;
    wardrobeSelectionController?.remove();
    wardrobeSelectionController = null;
    for (const node of document.querySelectorAll(".quickvint-wardrobe-select-item")) node.remove();
    for (const node of document.querySelectorAll(".quickvint-wardrobe-selection-item")) {
      node.classList.remove(
        "quickvint-wardrobe-selection-item",
        "quickvint-wardrobe-item-selected",
      );
    }
    wardrobeSelectionGrid = null;
    wardrobeSelectionPathname = null;
    wardrobeSelectionShell = null;
    wardrobeSelectionCapacity = 0;
    wardrobeSelectionJobStatus = "idle";
    wardrobeRewriteSelectedItems.clear();
  }

  function stopWardrobeSelectionForOwnershipChange() {
    const shell = wardrobeSelectionShell;
    const host = shell?.closest(".quickvint-wardrobe-rewrite-host");
    stopWardrobeSelection();
    shell?.remove();
    host?.classList.remove("quickvint-wardrobe-rewrite-host");
    wardrobeRewriteWidget = null;
  }

  async function renderWardrobeSelectionController() {
    const grid = wardrobeSelectionGrid;
    if (!grid) return;
    const controller = document.createElement("section");
    controller.className =
      "quickvint-wardrobe-selection-controller quickvint-wardrobe-selection-pending";
    controller.setAttribute("aria-label", "Rewrite selected listings");
    controller.innerHTML = `
      <div class="quickvint-wardrobe-selection-main">
        <span class="quickvint-wardrobe-selection-count" role="status" aria-live="polite"></span>
        <div class="quickvint-wardrobe-selection-languages">
          <div class="quickvint-wardrobe-selection-language"><span>Title</span><span class="quickvint-wardrobe-title-language-slot"></span></div>
          <div class="quickvint-wardrobe-selection-language"><span>Description</span><span class="quickvint-wardrobe-description-language-slot"></span></div>
        </div>
        <div class="quickvint-wardrobe-selection-actions">
          <button type="button" class="quickvint-wardrobe-selection-cancel">Cancel</button>
          <button type="button" class="quickvint-wardrobe-selection-start">Start rewrite</button>
        </div>
      </div>
      <div class="quickvint-wardrobe-selection-preferences">
        <span class="quickvint-wardrobe-selection-preferences-label">Content</span>
        <div class="quickvint-wardrobe-selection-preferences-controls"></div>
      </div>
      <p class="quickvint-wardrobe-selection-feedback" aria-live="polite"></p>`;
    const titleLanguageField = createInlineLanguageField(
      "Title",
      "Title language",
      "quickvint-wardrobe-title-language",
      "selectedTitleLanguage",
    );
    const descriptionLanguageField = createInlineLanguageField(
      "Description",
      "Description language",
      "quickvint-wardrobe-description-language",
      "selectedDescriptionLanguage",
    );
    controller.querySelector(".quickvint-wardrobe-title-language-slot").append(titleLanguageField);
    controller
      .querySelector(".quickvint-wardrobe-description-language-slot")
      .append(descriptionLanguageField);
    descriptionLengthToggle = createDescriptionLengthToggle();
    outputShapeToggleBtn = createOutputShapeToggleButton();
    hashtagsToggleBtn = createHashtagsToggleButton();
    const descriptionFooterControl = createDescriptionFooterControl();
    emojiToggleBtn = createEmojiToggleButton();
    controller
      .querySelector(".quickvint-wardrobe-selection-preferences-controls")
      .append(
        descriptionLengthToggle,
        outputShapeToggleBtn,
        hashtagsToggleBtn,
        descriptionFooterControl,
        emojiToggleBtn,
      );
    grid.before(controller);
    wardrobeSelectionController = controller;
    const titleLanguage = titleLanguageField.querySelector(".quickvint-lang-trigger");
    const descriptionLanguage = descriptionLanguageField.querySelector(".quickvint-lang-trigger");
    await syncInlineLanguageControls(controller);
    if (wardrobeSelectionController !== controller) return;
    controller.querySelector(".quickvint-wardrobe-selection-cancel").addEventListener("click", () => {
      if (isWardrobeSelectionLocked()) return;
      stopWardrobeSelection();
      setWardrobeRewriteStep("intro");
    });
    controller.querySelector(".quickvint-wardrobe-selection-start").addEventListener("click", async () => {
      if (wardrobeSelectionJobStatus !== "idle") return;
      wardrobeSelectionJobStatus = "starting";
      setWardrobeSelectionFeedback(controller, "Preparing your listings…", "loading");
      updateWardrobeSelection();
      const capacity = await loadWardrobeRewriteCapacity();
      if (wardrobeSelectionController !== controller) return;
      if (!capacity.allowed || capacity.error) {
        wardrobeSelectionJobStatus = "idle";
        const limitMessage = buildLimitMessage({
          code: capacity.reason,
          currentTier: capacity.tier,
          nextTier: capacity.nextTier,
          error: capacity.message,
        });
        setWardrobeSelectionFeedback(
          controller,
          capacity.error || limitMessage.message || capacity.message,
          "error",
        );
        updateWardrobeSelection();
        if (capacity.error) showToast(capacity.error, "error");
        else await showBatchCapacityBlocked(capacity);
        return;
      }
      wardrobeSelectionCapacity = capacity.available;
      if (wardrobeRewriteSelectedItems.size > wardrobeSelectionCapacity) {
        wardrobeSelectionJobStatus = "idle";
        setWardrobeSelectionFeedback(
          controller,
          `Deselect to the new maximum of ${wardrobeSelectionCapacity}.`,
          "error",
        );
        updateWardrobeSelection();
        return;
      }
      ensureDescriptionFooterListingState();
      const response = await sendMessage({
        type: "START_WARDROBE_REWRITE",
        items: [...wardrobeRewriteSelectedItems.values()].map(({ id, editUrl }) => ({ id, editUrl })),
        applyMode: wardrobeRewriteApplyMode,
        titleLanguageCode: titleLanguage.dataset.value,
        descriptionLanguageCode: descriptionLanguage.dataset.value,
        descriptionFooterIncluded: descriptionFooterIncludeForListing,
      });
      if (wardrobeSelectionController !== controller) return;
      if (!response?.ok) {
        stopTabJobHeartbeat();
        wardrobeSelectionJobStatus = "idle";
        setWardrobeSelectionFeedback(
          controller,
          response?.error || "Could not start wardrobe rewrite.",
          "error",
        );
        updateWardrobeSelection();
        return;
      }
      wardrobeSelectionJobStatus = "active";
      startTabJobHeartbeat("wardrobe-rewrite", (error) =>
        handleWardrobeRewriteProgress({
          status: "failed",
          current: 0,
          total: wardrobeRewriteSelectedItems.size,
          reason: "background_job_stopped",
          message: error,
        }),
      );
      updateWardrobeSelection();
    });
    updateWardrobeSelection();
    return controller;
  }

  async function startWardrobeSelection() {
    stopWardrobeSelection();
    const copy = wardrobeRewriteApplyMode === "replace"
      ? "Your new title and description will replace the current ones."
      : "You’ll review the new title and description before anything changes.";
    const modeCopy = wardrobeRewriteWidget?.querySelector(
      ".quickvint-wardrobe-rewrite-mode-copy",
    );
    if (modeCopy) modeCopy.textContent = copy;
    setWardrobeRewriteStep("selection");
    wardrobeSelectionPathname = window.location.pathname;
    wardrobeSelectionShell = wardrobeRewriteWidget?.closest(
      ".quickvint-wardrobe-rewrite-shell",
    );
    const grids = [...document.querySelectorAll('[data-testid="infinite-scroll"]')]
      .map((node) => node.parentElement)
      .filter((grid) => grid?.querySelector('[data-testid="grid-item"]'));
    wardrobeSelectionGrid = grids.find((grid) =>
      [...grid.querySelectorAll('[data-testid="grid-item"]')].some(readWardrobeListingCard),
    ) || null;
    if (!wardrobeSelectionGrid) return;
    wardrobeSelectionCapacity = Math.max(0, wardrobeRewriteCapacity?.available || 0);
    decorateWardrobeListingCards();
    const controller = await renderWardrobeSelectionController();
    if (!controller) return;
    wardrobeSelectionObserver = new MutationObserver(decorateWardrobeListingCards);
    wardrobeSelectionObserver.observe(wardrobeSelectionGrid, { childList: true, subtree: true });
    wardrobeSelectionPagehide = stopWardrobeSelection;
    window.addEventListener("pagehide", wardrobeSelectionPagehide, { once: true });
    wardrobeSelectionOwnershipTimer = setInterval(() => {
      if (
        window.location.pathname !== wardrobeSelectionPathname ||
        !wardrobeRewriteWidget?.isConnected
      ) {
        stopWardrobeSelectionForOwnershipChange();
      }
    }, 250);
    const firstItem = wardrobeSelectionGrid.querySelector('[data-testid="grid-item"]');
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const revealController = () => {
      if (!controller.isConnected) return;
      controller.classList.remove("quickvint-wardrobe-selection-pending");
      if (reduceMotion) return;
      controller.animate(
        [
          { opacity: 0, transform: "translateY(-10px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        { duration: 320, easing: "cubic-bezier(.22, 1, .36, 1)" },
      );
    };
    if (firstItem) {
      const top = firstItem.getBoundingClientRect().top + scrollY - 96;
      const targetTop = Math.max(0, top);
      if (!reduceMotion && Math.abs(scrollY - targetTop) > 4) {
        let fallback;
        const revealAfterScroll = () => {
          window.removeEventListener("scrollend", revealAfterScroll);
          clearTimeout(fallback);
          revealController();
        };
        window.addEventListener("scrollend", revealAfterScroll, { once: true });
        fallback = setTimeout(revealAfterScroll, 900);
        window.scrollTo({ top: targetTop, behavior: "smooth" });
      } else {
        window.scrollTo({ top: targetTop, behavior: "auto" });
        revealController();
      }
    } else {
      revealController();
    }
  }

  function injectWardrobeRewriteWidget(ready = false, initialCollapsed = false) {
    if (document.getElementById(WARDROBE_REWRITE_WIDGET_ID)) return true;

    const profileId = getMemberId();
    if (!profileId) return true;
    if (
      isVisible(document.querySelector('[data-testid="header--login-button"]')) ||
      isVisible(
        document.querySelector('[data-testid="profile-info-follow-button"]'),
      )
    ) {
      return true;
    }

    const currentMemberId = getRenderedCurrentMemberId();
    if (!currentMemberId) return false;
    if (currentMemberId !== profileId) return true;

    const username = document.querySelector('[data-testid="profile-username"]');
    const profileContent = username?.closest(".u-flex-grow");
    const location = profileContent?.querySelector(
      '[data-testid="profile-location-info"]',
    );
    const host = location
      ? [...profileContent.children].find((child) => child.contains(location))
      : null;
    if (!host) return false;

    if (!ready) {
      if (wardrobeRewriteScheduled) return false;
      wardrobeRewriteScheduled = true;
      if (isAuthenticated === true) {
        wardrobeRewriteCapacityPrefetch = loadWardrobeRewriteCapacity();
      }
      chrome.storage.local.get(
        { [WARDROBE_REWRITE_COLLAPSED_KEY]: false },
        (storage) => {
          const mount = () =>
            setTimeout(() => {
              wardrobeRewriteScheduled = false;
              injectWardrobeRewriteWidget(
                true,
                Boolean(storage[WARDROBE_REWRITE_COLLAPSED_KEY]),
              );
            }, 650);
          if (document.readyState === "complete") mount();
          else window.addEventListener("load", mount, { once: true });
        },
      );
      return false;
    }

    const initialHostHeight = host.getBoundingClientRect().height;
    host.classList.add("quickvint-wardrobe-rewrite-host");
    const characterUrl = chrome.runtime.getURL(
      "images/wardrobe-rewrite-character.webp",
    );
    const shell = document.createElement("div");
    shell.className = "quickvint-wardrobe-rewrite-shell";
    shell.innerHTML = '<div class="quickvint-wardrobe-rewrite-capacity"></div>';
    const widget = document.createElement("aside");
    widget.id = WARDROBE_REWRITE_WIDGET_ID;
    widget.className = "quickvint-wardrobe-rewrite-pending";
    widget.setAttribute("aria-label", "AutoLister listing rewrite");
    widget.innerHTML = `
      <div class="quickvint-wardrobe-rewrite-expanded">
        <button type="button" class="quickvint-wardrobe-rewrite-minimize" aria-label="Minimize rewrite listings" title="Minimize">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m7 14 5-5 5 5" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </button>
        <div class="quickvint-wardrobe-rewrite-intro">
          <p class="quickvint-wardrobe-rewrite-brand">AutoLister AI</p>
          <h2 id="quickvint-wardrobe-rewrite-title">Let's rewrite your listings</h2>
          <p class="quickvint-wardrobe-rewrite-copy">Refresh your titles and descriptions without starting over.</p>
          <button type="button" class="quickvint-wardrobe-rewrite-cta">Rewrite my listings</button>
        </div>
        <form class="quickvint-wardrobe-rewrite-preference" hidden>
          <fieldset>
            <legend>What should happen to your new text?</legend>
            <label><input type="radio" name="quickvint-wardrobe-apply-mode" value="review"> Review first</label>
            <label class="quickvint-wardrobe-rewrite-option-replace"><input type="radio" name="quickvint-wardrobe-apply-mode" value="replace"> Replace immediately <span class="quickvint-wardrobe-rewrite-info" tabindex="0" data-tooltip="You’ll lose your current title and description. The new versions will replace them." aria-label="You’ll lose your current title and description. The new versions will replace them."><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 11v5" /><path d="M12 8h.01" /></svg></span></label>
          </fieldset>
          <div class="quickvint-wardrobe-rewrite-actions">
            <button type="button" class="quickvint-wardrobe-rewrite-back">Back</button>
            <button type="submit" class="quickvint-wardrobe-rewrite-continue" disabled>Continue</button>
          </div>
        </form>
        <div class="quickvint-wardrobe-rewrite-instruction" hidden>
          <h2>Select listings below</h2>
          <p class="quickvint-wardrobe-rewrite-mode-copy"></p>
          <button type="button" class="quickvint-wardrobe-rewrite-exit">Exit selection</button>
        </div>
        <img class="quickvint-wardrobe-rewrite-character" src="${characterUrl}" alt="" width="560" height="568" />
      </div>
      <button type="button" class="quickvint-wardrobe-rewrite-compact" aria-label="Expand rewrite listings">
        <img src="${characterUrl}" alt="" width="42" height="42" />
        <span>Rewrite listings</span>
        <span class="quickvint-wardrobe-rewrite-chevron" aria-hidden="true">›</span>
      </button>
    `;
    wardrobeRewriteWidget = widget;
    widget.querySelector(".quickvint-wardrobe-rewrite-preference").addEventListener("change", (event) => {
      if (event.target.name !== "quickvint-wardrobe-apply-mode") return;
      wardrobeRewriteApplyMode = event.target.value;
      widget.querySelector(".quickvint-wardrobe-rewrite-continue").disabled = false;
    });
    widget.querySelector(".quickvint-wardrobe-rewrite-preference").addEventListener("submit", (event) => {
      event.preventDefault();
      if (wardrobeRewriteApplyMode) startWardrobeSelection();
    });
    widget.querySelector(".quickvint-wardrobe-rewrite-back").addEventListener("click", () =>
      setWardrobeRewriteStep("intro"),
    );
    widget.querySelector(".quickvint-wardrobe-rewrite-exit").addEventListener("click", () => {
      if (isWardrobeSelectionLocked()) return;
      stopWardrobeSelection();
      setWardrobeRewriteStep("intro");
    });
    shell.appendChild(widget);
    host.appendChild(shell);
    if (isAuthenticated === true) {
      const request =
        wardrobeRewriteCapacityPrefetch || loadWardrobeRewriteCapacity();
      wardrobeRewriteCapacityPrefetch = null;
      renderWardrobeRewriteCapacity(shell, wardrobeRewriteCapacity);
      request.then(() => renderWardrobeRewriteCapacity(shell, wardrobeRewriteCapacity));
    } else {
      renderWardrobeRewriteCapacity(shell, wardrobeRewriteCapacity);
    }
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const fitToViewport = () => {
      if (window.innerWidth > 640) {
        widget.style.removeProperty("width");
        widget.style.removeProperty("max-width");
        widget.style.removeProperty("margin-left");
        return;
      }
      const viewportWidth = document.documentElement.clientWidth;
      const width = widget.classList.contains("is-collapsed")
        ? Math.min(220, viewportWidth - 32)
        : viewportWidth - 32;
      const currentMargin = Number.parseFloat(widget.style.marginLeft) || 0;
      const naturalLeft = widget.getBoundingClientRect().left - currentMargin;
      widget.style.width = `${width}px`;
      widget.style.maxWidth = "none";
      widget.style.marginLeft = `${viewportWidth - 16 - width - naturalLeft}px`;
    };
    const setCollapsed = (
      collapsed,
      persist,
      animate = persist,
      firstHostHeightOverride,
    ) => {
      const applyState = () => {
        widget.classList.toggle("is-collapsed", collapsed);
        fitToViewport();
      };
      if (!animate || reduceMotion) {
        applyState();
      } else {
        const first = widget.getBoundingClientRect();
        const firstHostHeight =
          firstHostHeightOverride ?? host.getBoundingClientRect().height;
        const firstRadius = getComputedStyle(widget).borderRadius;
        const outgoing = widget.querySelector(
          collapsed
            ? ".quickvint-wardrobe-rewrite-expanded"
            : ".quickvint-wardrobe-rewrite-compact",
        );
        const incoming = widget.querySelector(
          collapsed
            ? ".quickvint-wardrobe-rewrite-compact"
            : ".quickvint-wardrobe-rewrite-expanded",
        );
        widget.classList.add("is-animating");
        applyState();
        const last = widget.getBoundingClientRect();
        const lastHostHeight = host.getBoundingClientRect().height;
        const lastRadius = getComputedStyle(widget).borderRadius;
        const motion = {
          duration: 420,
          easing: "cubic-bezier(.22, 1, .36, 1)",
        };
        const widgetAnimation = widget.animate(
          [
            {
              transform: `translate(${first.left - last.left}px, ${first.top - last.top}px) scale(${first.width / last.width}, ${first.height / last.height})`,
              transformOrigin: "top left",
              borderRadius: firstRadius,
            },
            {
              transform: "translate(0, 0) scale(1, 1)",
              transformOrigin: "top left",
              borderRadius: lastRadius,
            },
          ],
          motion,
        );
        const hostAnimation = host.animate(
          [
            { height: `${firstHostHeight}px` },
            { height: `${lastHostHeight}px` },
          ],
          motion,
        );
        outgoing.style.visibility = "visible";
        incoming.style.visibility = "visible";
        const outgoingAnimation = outgoing.animate(
          [{ opacity: 1 }, { opacity: 0 }],
          { duration: 220, easing: "ease-out" },
        );
        const incomingAnimation = incoming.animate(
          [
            { opacity: 0, transform: "translateY(4px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          {
            duration: 280,
            delay: 60,
            easing: "ease-out",
            fill: "backwards",
          },
        );
        Promise.allSettled([
          widgetAnimation.finished,
          hostAnimation.finished,
          outgoingAnimation.finished,
          incomingAnimation.finished,
        ]).then(() => {
          outgoing.style.removeProperty("visibility");
          incoming.style.removeProperty("visibility");
          widget.classList.remove("is-animating");
        });
      }
      if (persist) {
        chrome.storage.local.set({ [WARDROBE_REWRITE_COLLAPSED_KEY]: collapsed });
      }
    };
    widget
      .querySelector(".quickvint-wardrobe-rewrite-minimize")
      .addEventListener("click", () => setCollapsed(true, true));
    widget
      .querySelector(".quickvint-wardrobe-rewrite-compact")
      .addEventListener("click", () => setCollapsed(false, true));
    setCollapsed(true, false);
    if (!initialCollapsed) {
      setCollapsed(false, false, true, initialHostHeight);
      const badge = shell.querySelector(".quickvint-wardrobe-rewrite-capacity");
      if (!badge.hidden) animateWardrobeRewriteCapacity(badge);
    }
    widget.classList.remove("quickvint-wardrobe-rewrite-pending");
    window.addEventListener("resize", fitToViewport);
    return true;
  }

  function startWardrobeRewriteObserver() {
    if (!getMemberId() || injectWardrobeRewriteWidget()) return;

    const observer = new MutationObserver(() => {
      if (injectWardrobeRewriteWidget()) observer.disconnect();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => observer.disconnect(), 5000);
  }

  // --- INITIALIZATION ---

  function init() {
    injectStylesheet();
    maybeShowReleaseUpdate();
    bindPromptUploadFileCapture();
    bindLimitFollowupResumeListeners();
    startDomCanaryWatchdog();
    maybeRecoverDomCanaryLogin();
    setTimeout(maybeRecoverDomCanaryLogin, 3000);
    setTimeout(maybeRecoverDomCanaryLogin, 10000);
    initializeAuthState();
    startWardrobeRewriteObserver();
    startInjectionObserver();
  }

  if (document.body) {
    init();
  } else if (document.documentElement) {
    const waitForBody = new MutationObserver(() => {
      if (!document.body) return;
      waitForBody.disconnect();
      init();
    });
    waitForBody.observe(document.documentElement, { childList: true });
  }
})();
