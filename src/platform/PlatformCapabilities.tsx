import { ArrowUpRight, Bot, Boxes, CarFront, Globe2, Layers3, ScanSearch, ShieldCheck, Sparkles, Waypoints } from 'lucide-react';

type Props = {
  lang: 'en' | 'fr' | 'ar';
  onFindByVin: () => void;
  onFitment: () => void;
  onMagicMap: () => void;
  onSuppliers: () => void;
  onAssistant: () => void;
};

const content = {
  en: {
    eyebrow: 'THE TUNCAR ECOSYSTEM',
    title: 'More than a parts marketplace.',
    subtitle: 'One connected workspace for identifying, validating and sourcing automotive parts.',
    open: 'Explore',
    live: 'Available workspace',
    building: 'Advanced capability',
    cards: [
      ['Smart Parts Finder', 'Start with a VIN or vehicle details and move into the parts catalogue.', 'VIN identification', 'VIN'],
      ['Vehicle Fitment', 'Explore vehicle-specific parts and technical references. Compatibility is only confirmed when supported by evidence.', 'Fitment workspace', 'FIT'],
      ['Magic Map', 'Navigate vehicle systems visually and select a component from the technical map.', 'Interactive catalogue', 'MAP'],
      ['Global Supplier Network', 'Discover the supplier workspace and prepare a structured marketplace for cross-border sourcing.', 'Seller workspace', 'NET'],
      ['AI Diagnostic Assistant', 'Use the mechanic workspace to organize symptoms and diagnostic information. AI-backed recommendations require a connected model service.', 'Diagnostic workspace', 'AI']
    ],
    trust: 'Evidence-led compatibility',
    trustText: 'No invented fitments, stock or prices. Source and verification status should remain visible on every part record.'
  },
  fr: {
    eyebrow: 'L’ÉCOSYSTÈME TUNCAR',
    title: 'Bien plus qu’un marketplace de pièces.',
    subtitle: 'Un espace connecté pour identifier, vérifier et trouver les pièces automobiles.',
    open: 'Explorer',
    live: 'Espace disponible',
    building: 'Fonction avancée',
    cards: [
      ['Recherche intelligente', 'Commencez par le VIN ou les caractéristiques du véhicule.', 'Identification VIN', 'VIN'],
      ['Compatibilité véhicule', 'Explorez les pièces et références techniques adaptées au véhicule. La compatibilité exige une preuve.', 'Catalogue de compatibilité', 'FIT'],
      ['Magic Map', 'Explorez visuellement les systèmes du véhicule et sélectionnez un composant.', 'Catalogue interactif', 'MAP'],
      ['Réseau fournisseurs', 'Accédez à l’espace vendeur et préparez le sourcing international.', 'Espace vendeur', 'NET'],
      ['Assistant diagnostic IA', 'Organisez symptômes et informations de diagnostic. Les recommandations IA nécessitent un service de modèle connecté.', 'Espace diagnostic', 'IA']
    ],
    trust: 'Compatibilité fondée sur des preuves',
    trustText: 'Aucune compatibilité, disponibilité ou tarification inventée. La source et le niveau de vérification doivent rester visibles.'
  },
  ar: {
    eyebrow: 'منظومة TUNCAR المتكاملة',
    title: 'أكثر من مجرد سوق لقطع الغيار.',
    subtitle: 'فضاء موحّد لتحديد القطعة والتحقق من توافقها والعثور على المورد المناسب.',
    open: 'استكشف',
    live: 'فضاء متاح',
    building: 'ميزة متقدمة',
    cards: [
      ['البحث الذكي عن القطع', 'ابدأ برقم الهيكل VIN أو مواصفات السيارة للوصول إلى الكتالوج.', 'تحديد السيارة بالـ VIN', 'VIN'],
      ['توافق القطع والسيارات', 'استكشف القطع والمراجع التقنية الخاصة بسيارتك. لا نؤكد التوافق دون دليل.', 'فضاء التوافق', 'FIT'],
      ['الخريطة السحرية Magic Map', 'تنقّل بصرياً بين أنظمة السيارة واختر القطعة من المخطط التقني.', 'كتالوج تفاعلي', 'MAP'],
      ['شبكة الموردين العالمية', 'اكتشف فضاء البائعين ونحضّر المنصة للتوريد عبر الأسواق.', 'فضاء الموردين', 'NET'],
      ['المساعد الذكي للتشخيص', 'استعمل فضاء الميكانيك لتنظيم الأعراض ومعلومات التشخيص. التوصيات بالذكاء الاصطناعي تتطلب ربط خدمة نموذج حقيقية.', 'فضاء التشخيص', 'AI']
    ],
    trust: 'توافق مبني على الأدلة',
    trustText: 'لا نختلق توافقاً أو مخزوناً أو أسعاراً. مصدر كل معلومة ومستوى التحقق يجب أن يكونا واضحين.'
  }
};

export default function PlatformCapabilities({ lang, onFindByVin, onFitment, onMagicMap, onSuppliers, onAssistant }: Props) {
  const t = content[lang] || content.en;
  const actions = [onFindByVin, onFitment, onMagicMap, onSuppliers, onAssistant];
  const icons = [ScanSearch, ShieldCheck, Layers3, Globe2, Bot];
  const available = [true, true, true, true, false];
  return <section className="capabilities-section" aria-labelledby="capabilities-title">
    <div className="capabilities-heading">
      <div><span className="capabilities-eyebrow"><Sparkles size={14}/>{t.eyebrow}</span><h2 id="capabilities-title">{t.title}</h2><p>{t.subtitle}</p></div>
      <span className="capabilities-count"><Boxes size={16}/> 5 connected modules</span>
    </div>
    <div className="capabilities-grid">
      {t.cards.map((card, index) => {
        const Icon = icons[index];
        return <article className="capability-card" key={card[0]}>
          <div className="capability-card-top"><span className="capability-icon"><Icon size={20}/></span><span className={available[index] ? 'capability-status is-available' : 'capability-status is-building'}>{available[index] ? t.live : t.building}</span></div>
          <h3>{card[0]}</h3><p>{card[1]}</p>
          <div className="capability-card-foot"><span>{card[2]}</span><button type="button" onClick={actions[index]} aria-label={t.open + ' ' + card[0]}>{t.open}<ArrowUpRight size={15}/></button></div>
        </article>;
      })}
    </div>
    <div className="capabilities-trust"><span><ShieldCheck size={19}/></span><div><strong>{t.trust}</strong><p>{t.trustText}</p></div></div>
  </section>;
}
