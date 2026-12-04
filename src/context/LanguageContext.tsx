import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type Language = 'ar' | 'fr' | 'en';
export type Currency = 'TND' | 'EUR' | 'USD';

const messages: Record<string, Record<Language, string>> = {
  'common.back': { en:'Back', fr:'Retour', ar:'رجوع' },
  'common.close': { en:'Close', fr:'Fermer', ar:'إغلاق' },
  'common.loading': { en:'Loading…', fr:'Chargement…', ar:'جار التحميل…' },
  'common.save': { en:'Save', fr:'Enregistrer', ar:'حفظ' },
  'common.cancel': { en:'Cancel', fr:'Annuler', ar:'إلغاء' },
  'common.search': { en:'Search', fr:'Rechercher', ar:'بحث' },
  'common.notAvailable': { en:'Not available', fr:'Indisponible', ar:'غير متاح' },
  'nav.home': { en:'Home', fr:'Accueil', ar:'الرئيسية' },
  'nav.orders': { en:'My orders', fr:'Mes commandes', ar:'طلباتي' },
  'nav.sell': { en:'Sell parts', fr:'Vendre des pièces', ar:'بيع القطع' },
  'nav.owner': { en:'Owner dashboard', fr:'Tableau de bord', ar:'لوحة المالك' },
  'nav.security': { en:'Security', fr:'Sécurité', ar:'الأمان' },
  'nav.signOut': { en:'Sign out', fr:'Déconnexion', ar:'تسجيل الخروج' },
  'auth.welcome': { en:'Welcome back', fr:'Bon retour', ar:'مرحباً بعودتك' },
  'auth.createTitle': { en:'Create your TUNCAR account', fr:'Créer votre compte TUNCAR', ar:'أنشئ حسابك في TUNCAR' },
  'auth.signInDescription': { en:'Sign in securely with your email and password.', fr:'Connectez-vous avec votre adresse e-mail et votre mot de passe.', ar:'سجّل الدخول بأمان باستخدام بريدك الإلكتروني وكلمة المرور.' },
  'auth.signUpDescription': { en:'New accounts start with customer access. Seller access requires approval.', fr:'Les nouveaux comptes ont un accès client. Le statut vendeur nécessite une approbation.', ar:'تبدأ الحسابات الجديدة بصلاحيات العملاء. يتطلب حساب البائع موافقة الإدارة.' },
  'auth.google': { en:'Continue with Google', fr:'Continuer avec Google', ar:'المتابعة باستخدام Google' },
  'auth.facebook': { en:'Continue with Facebook', fr:'Continuer avec Facebook', ar:'المتابعة باستخدام Facebook' },
  'auth.orEmail': { en:'or use your email', fr:'ou utilisez votre e-mail', ar:'أو استخدم بريدك الإلكتروني' },
  'auth.fullName': { en:'Full name', fr:'Nom complet', ar:'الاسم الكامل' },
  'auth.email': { en:'Email address', fr:'Adresse e-mail', ar:'البريد الإلكتروني' },
  'auth.password': { en:'Password', fr:'Mot de passe', ar:'كلمة المرور' },
  'auth.passwordHint': { en:'At least 8 characters', fr:'Au moins 8 caractères', ar:'8 أحرف على الأقل' },
  'auth.signIn': { en:'Sign in', fr:'Se connecter', ar:'تسجيل الدخول' },
  'auth.signUp': { en:'Create account', fr:'Créer un compte', ar:'إنشاء حساب' },
  'auth.wait': { en:'Please wait…', fr:'Veuillez patienter…', ar:'يرجى الانتظار…' },
  'auth.switchToSignUp': { en:'New to TUNCAR? Create an account', fr:'Nouveau sur TUNCAR ? Créez un compte', ar:'جديد في TUNCAR؟ أنشئ حساباً' },
  'auth.switchToSignIn': { en:'Already have an account? Sign in', fr:'Vous avez déjà un compte ? Connectez-vous', ar:'لديك حساب بالفعل؟ سجّل الدخول' },
  'auth.nameError': { en:'Enter your name (at least 2 characters).', fr:'Saisissez votre nom (2 caractères minimum).', ar:'أدخل اسمك (حرفان على الأقل).' },
  'auth.passwordError': { en:'Use a password with at least 8 characters.', fr:'Utilisez un mot de passe de 8 caractères minimum.', ar:'استخدم كلمة مرور من 8 أحرف على الأقل.' },
  'auth.configError': { en:'Authentication service is not configured.', fr:'Le service d’authentification n’est pas configuré.', ar:'خدمة تسجيل الدخول غير مهيأة.' },
  'auth.created': { en:'Account created. Check your email to confirm the address, then sign in.', fr:'Compte créé. Vérifiez votre e-mail pour confirmer votre adresse, puis connectez-vous.', ar:'تم إنشاء الحساب. تحقق من بريدك لتأكيد العنوان ثم سجّل الدخول.' },
  'security.title': { en:'Account security', fr:'Sécurité du compte', ar:'أمان الحساب' },
  'security.description': { en:'Protect your account with an authenticator app such as Google Authenticator.', fr:'Protégez votre compte avec une application d’authentification comme Google Authenticator.', ar:'احمِ حسابك باستخدام تطبيق مصادقة مثل Google Authenticator.' },
  'security.setup': { en:'Set up Google Authenticator', fr:'Configurer Google Authenticator', ar:'إعداد Google Authenticator' },
  'security.enabled': { en:'Authenticator is enabled on this account.', fr:'L’authentification est activée sur ce compte.', ar:'المصادقة مفعّلة لهذا الحساب.' },
  'security.scan': { en:'Open Google Authenticator and scan this QR code.', fr:'Ouvrez Google Authenticator et scannez ce code QR.', ar:'افتح Google Authenticator وامسح رمز QR.' },
  'security.code': { en:'6-digit authenticator code', fr:'Code d’authentification à 6 chiffres', ar:'رمز المصادقة المكوّن من 6 أرقام' },
  'security.enable': { en:'Enable authenticator', fr:'Activer l’authentification', ar:'تفعيل المصادقة' },
  'security.verify': { en:'Verify and continue', fr:'Vérifier et continuer', ar:'تحقق ومتابعة' },
  'security.required': { en:'Owner accounts must enable Google Authenticator before accessing the platform.', fr:'Les comptes propriétaire doivent activer Google Authenticator avant d’accéder à la plateforme.', ar:'يجب على حساب المالك تفعيل Google Authenticator قبل دخول المنصة.' },
  'seller.title': { en:'Apply to become a TUNCAR seller', fr:'Devenir vendeur sur TUNCAR', ar:'قدّم طلباً لتصبح بائعاً على TUNCAR' },
  'seller.description': { en:'Your account stays a customer account until an administrator reviews and approves this application.', fr:'Votre compte reste un compte client jusqu’à validation de la demande par un administrateur.', ar:'يبقى حسابك حساب عميل حتى تراجع الإدارة طلبك وتوافق عليه.' },
  'seller.business': { en:'Business name', fr:'Nom de l’entreprise', ar:'اسم النشاط التجاري' },
  'seller.phone': { en:'Contact phone', fr:'Téléphone de contact', ar:'رقم الهاتف' },
  'seller.governorate': { en:'Governorate', fr:'Gouvernorat', ar:'الولاية' },
  'seller.tax': { en:'Tax identifier (optional)', fr:'Identifiant fiscal (facultatif)', ar:'المعرّف الجبائي (اختياري)' },
  'seller.submit': { en:'Submit seller application', fr:'Envoyer la demande vendeur', ar:'إرسال طلب البائع' },
  'seller.pending': { en:'Application submitted. Seller permissions remain disabled until an administrator approves it.', fr:'Demande envoyée. Les droits vendeur restent désactivés jusqu’à l’approbation.', ar:'تم إرسال الطلب. تبقى صلاحيات البائع معطّلة حتى موافقة الإدارة.' },
  'seller.signIn': { en:'Sign in required', fr:'Connexion requise', ar:'يلزم تسجيل الدخول' },
  'seller.approved': { en:'Seller account approved', fr:'Compte vendeur approuvé', ar:'تمت الموافقة على حساب البائع' },
  'owner.title': { en:'Owner dashboard', fr:'Tableau de bord propriétaire', ar:'لوحة تحكم المالك' },
  'owner.users': { en:'Registered users', fr:'Utilisateurs inscrits', ar:'المستخدمون المسجلون' },
  'owner.listings': { en:'Active listings', fr:'Annonces actives', ar:'الإعلانات النشطة' },
  'owner.orders': { en:'Orders', fr:'Commandes', ar:'الطلبات' },
  'owner.parts': { en:'Catalogue parts', fr:'Pièces du catalogue', ar:'قطع الكتالوج' },
  'owner.fitments': { en:'Verified fitments', fr:'Compatibilités vérifiées', ar:'التوافقات المؤكدة' },
  'owner.applications': { en:'Pending seller applications', fr:'Demandes vendeur en attente', ar:'طلبات البائعين المعلّقة' },
  'owner.live': { en:'Live database count', fr:'Données réelles de la base', ar:'عدد مباشر من قاعدة البيانات' },
  'vehicle.title': { en:'Build your vehicle', fr:'Configurez votre véhicule', ar:'حدّد مواصفات سيارتك' },
  'vehicle.subtitle': { en:'Choose a specification and the next step opens automatically.', fr:'Choisissez une spécification pour passer automatiquement à l’étape suivante.', ar:'اختر المواصفات للانتقال تلقائياً إلى الخطوة التالية.' },
  'vehicle.brand': { en:'Brand', fr:'Marque', ar:'العلامة' },
  'vehicle.model': { en:'Model', fr:'Modèle', ar:'الطراز' },
  'vehicle.generation': { en:'Generation', fr:'Génération', ar:'الجيل' },
  'vehicle.year': { en:'Year', fr:'Année', ar:'السنة' },
  'vehicle.engine': { en:'Engine', fr:'Moteur', ar:'المحرك' },
  'vehicle.details': { en:'Fuel & gearbox', fr:'Carburant et boîte', ar:'الوقود وناقل الحركة' },
  'vehicle.chooseBrand': { en:'Choose a brand', fr:'Choisir une marque', ar:'اختر العلامة' },
  'vehicle.chooseModel': { en:'Choose a model', fr:'Choisir un modèle', ar:'اختر الطراز' },
  'vehicle.chooseGeneration': { en:'Choose a generation', fr:'Choisir une génération', ar:'اختر الجيل' },
  'vehicle.chooseYear': { en:'Choose the production year', fr:'Choisir l’année de production', ar:'اختر سنة الصنع' },
  'vehicle.chooseEngine': { en:'Choose an engine', fr:'Choisir un moteur', ar:'اختر المحرك' },
  'vehicle.chooseDetails': { en:'Choose fuel and transmission', fr:'Choisir le carburant et la boîte', ar:'اختر الوقود وناقل الحركة' },
  'vehicle.search': { en:'Search', fr:'Rechercher', ar:'بحث' },
  'vehicle.back': { en:'Back', fr:'Retour', ar:'رجوع' },
  'vehicle.reset': { en:'Start over', fr:'Recommencer', ar:'ابدأ من جديد' },
  'vehicle.summary': { en:'Selection summary', fr:'Récapitulatif', ar:'ملخص الاختيار' },
  'vehicle.notSelected': { en:'Not selected yet', fr:'Pas encore sélectionné', ar:'لم يتم الاختيار بعد' },
  'parts.map': { en:'Vehicle map', fr:'Carte du véhicule', ar:'خريطة السيارة' },
  'parts.systems': { en:'Systems', fr:'Systèmes', ar:'الأنظمة' },
  'parts.index': { en:'Catalogue index', fr:'Index du catalogue', ar:'فهرس الكتالوج' },
  'parts.allSystems': { en:'All systems', fr:'Tous les systèmes', ar:'كل الأنظمة' },
  'parts.subassemblies': { en:'System subassemblies', fr:'Sous-ensembles du système', ar:'المجموعات الفرعية للنظام' },
  'parts.componentMap': { en:'Component map', fr:'Carte des composants', ar:'خريطة المكونات' },
  'parts.explore': { en:'Explore your vehicle', fr:'Explorer votre véhicule', ar:'استكشف سيارتك' },
  'parts.interactive': { en:'Interactive parts map', fr:'Carte interactive des pièces', ar:'خريطة قطع تفاعلية' },
  'parts.search': { en:'Find a component…', fr:'Rechercher un composant…', ar:'ابحث عن مكوّن…' },
  'parts.showOffers': { en:'Show matching offers', fr:'Afficher les offres compatibles', ar:'عرض العروض المتوافقة' },
  'parts.selected': { en:'Selected component', fr:'Composant sélectionné', ar:'المكوّن المحدد' },
  'parts.ref': { en:'Reference', fr:'Référence', ar:'المرجع' },
  'parts.clear': { en:'Clear selection', fr:'Effacer la sélection', ar:'إلغاء التحديد' },
  'parts.backLevel': { en:'Back one level', fr:'Revenir au niveau précédent', ar:'العودة مستوى واحداً' },
  'currency.unavailable': { en:'Live exchange rates unavailable. Prices are shown in TND.', fr:'Taux de change indisponibles. Les prix sont affichés en TND.', ar:'أسعار الصرف المباشرة غير متاحة. الأسعار معروضة بالدينار التونسي.' },
  'currency.updated': { en:'Rates updated', fr:'Taux mis à jour', ar:'تم تحديث أسعار الصرف' },
  'currency.base': { en:'Prices are stored in Tunisian dinars (TND).', fr:'Les prix sont enregistrés en dinars tunisiens (TND).', ar:'تُخزّن الأسعار بالدينار التونسي (TND).' },
};

interface LanguageContextType {
  lang: Language;
  setLang: (language: Language) => void;
  currency: Currency;
  setCurrency: (currency: Currency) => void;
  t: (key: string) => string;
  formatMoney: (amountTnd: number) => string;
  rateStatus: 'loading' | 'ready' | 'error';
  rateUpdatedAt: string | null;
}

const LanguageContext = createContext<LanguageContextType>({
  lang: 'fr',
  setLang: () => {},
  currency: 'TND',
  setCurrency: () => {},
  t: key => messages[key]?.fr ?? key,
  formatMoney: amount => new Intl.NumberFormat('fr-TN', { style: 'currency', currency: 'TND', maximumFractionDigits: 3 }).format(amount),
  rateStatus: 'loading',
  rateUpdatedAt: null,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('tuncar.language') : null;
    return saved === 'ar' || saved === 'en' || saved === 'fr' ? saved : 'fr';
  });
  const [currency, setCurrencyState] = useState<Currency>(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('tuncar.currency') : null;
    return saved === 'EUR' || saved === 'USD' || saved === 'TND' ? saved : 'TND';
  });
  const [rates, setRates] = useState<Record<string, number> | null>(null);
  const [rateStatus, setRateStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [rateUpdatedAt, setRateUpdatedAt] = useState<string | null>(null);

  const setLang = (next: Language) => {
    setLangState(next);
    window.localStorage.setItem('tuncar.language', next);
  };
  const setCurrency = (next: Currency) => {
    setCurrencyState(next);
    window.localStorage.setItem('tuncar.currency', next);
  };

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    const controller = new AbortController();
    const cached = window.localStorage.getItem('tuncar.fx');
    if (cached) {
      try {
        const parsed = JSON.parse(cached) as { rates: Record<string, number>; time_last_update_utc?: string; fetchedAt?: number };
        if (parsed.rates && Date.now() - (parsed.fetchedAt ?? 0) < 12 * 60 * 60 * 1000) {
          setRates(parsed.rates);
          setRateUpdatedAt(parsed.time_last_update_utc ?? null);
          setRateStatus('ready');
        }
      } catch { /* ignore invalid local cache */ }
    }
    const loadRates = async () => {
      try {
        const response = await fetch('https://open.er-api.com/v6/latest/TND', { signal: controller.signal });
        if (!response.ok) throw new Error('Exchange rate request failed');
        const data = await response.json() as { result?: string; rates?: Record<string, number>; time_last_update_utc?: string };
        if (data.result !== 'success' || !data.rates?.EUR || !data.rates?.USD) throw new Error('Exchange rates are incomplete');
        setRates(data.rates);
        setRateUpdatedAt(data.time_last_update_utc ?? null);
        setRateStatus('ready');
        window.localStorage.setItem('tuncar.fx', JSON.stringify({ rates: data.rates, time_last_update_utc: data.time_last_update_utc, fetchedAt: Date.now() }));
      } catch (error) {
        if (controller.signal.aborted) return;
        setRateStatus(current => current === 'ready' ? 'ready' : 'error');
      }
    };
    void loadRates();
    return () => controller.abort();
  }, []);

  const t = (key: string) => messages[key]?.[lang] ?? messages[key]?.en ?? key;
  const formatMoney = (amountTnd: number) => {
    const value = currency === 'TND' ? amountTnd : rates?.[currency] ? amountTnd * rates[currency] : null;
    const effectiveCurrency = value === null ? 'TND' : currency;
    const locale = lang === 'ar' ? 'ar-TN' : lang === 'fr' ? 'fr-TN' : 'en-TN';
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: effectiveCurrency,
      maximumFractionDigits: effectiveCurrency === 'TND' ? 3 : 2,
    }).format(value ?? amountTnd);
  };

  const value = useMemo(() => ({ lang, setLang, currency, setCurrency, t, formatMoney, rateStatus, rateUpdatedAt }), [lang, currency, rates, rateStatus, rateUpdatedAt]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export const useLanguage = () => useContext(LanguageContext);
