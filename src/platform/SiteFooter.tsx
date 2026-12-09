import { useState } from 'react';
import { FaFacebookF } from 'react-icons/fa';
import { FileText, Info, Mail, ShieldCheck, Cookie, RotateCcw, Scale, Settings, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

type FooterPage='rights'|'about'|'contact'|'admin'|'terms'|'privacy'|'cookies'|'returns';
const contentByLang={
 ar:{
  rights:{title:'حقوق الموقع',body:'جميع الحقوق المتعلقة باسم TUNCAR وتصميم المنصة ومحتواها محفوظة لأصحابها. لا يجوز نسخ المحتوى أو إعادة استخدامه تجارياً دون إذن، مع احترام حقوق الأطراف الثالثة والعلامات التجارية.'},
  about:{title:'من نحن',body:'TUNCAR منصة تونسية متخصصة في سوق قطع غيار السيارات. هدفنا تسهيل العثور على القطعة المناسبة، توضيح التوافق مع السيارة، وتنظيم الطلب والتوصيل عبر تجربة موحدة تحت إشراف TUNCAR.'},
  contact:{title:'الاتصالات',body:'للاستفسارات أو المساعدة المتعلقة بطلبك، استخدم قنوات الدعم داخل حسابك عند توفرها. سيتم نشر بيانات الاتصال الرسمية وأوقات العمل هنا بعد اعتمادها.'},
  admin:{title:'إدارة TUNCAR',body:'هذه المنصة تُدار عبر فرق مختصة في مراجعة بيانات القطع والتوافق، متابعة العملاء والطلبات، ومراقبة البائعين. أدوات الإدارة متاحة فقط للحسابات المخوّلة، وتخضع العمليات الحساسة للتسجيل والمراجعة.'},
  terms:{title:'الشروط العامة',body:'باستخدامك TUNCAR فإنك توافق على تقديم بيانات صحيحة، واحترام القوانين المعمول بها، وعدم إساءة استخدام المنصة. تُعرض بيانات القطع والتوافق حسب المعلومات المتاحة ويجب التثبت من المرجع ورقم القطعة قبل الشراء. الطلب لا يصبح مؤكداً إلا بعد تأكيده داخل المنصة. لا يجوز التحايل أو نشر قطع مجهولة المصدر على أنها موثقة. هذه صيغة أولية للنشر وتحتاج مراجعة قانونية قبل اعتمادها نهائياً.'},
  privacy:{title:'سياسة الخصوصية',body:'نعالج البيانات اللازمة لإنشاء الحساب، وإدارة الطلبات والتوصيل، ومنع الاحتيال، وحماية المنصة. قد تشمل البيانات الاسم ووسائل الاتصال والعناوين ومعلومات الطلب وسجلات الدخول والأمان. لا نعرض بيانات البائع الخاصة للمشتري دون حاجة تشغيلية. نطبق ضوابط وصول وتدابير حماية مناسبة، ولا نشارك البيانات إلا لتقديم الخدمة أو عند وجود أساس قانوني. يمكن طلب الاستفسار أو التصحيح عبر قنوات الدعم الرسمية عند نشرها. هذه السياسة أولية وتخضع للمراجعة القانونية.'},
  cookies:{title:'سياسة الكوكيز',body:'قد تستخدم TUNCAR ملفات تعريف الارتباط والتخزين المحلي لحفظ الجلسة والتفضيلات مثل اللغة والمظهر والسلة، وتحسين أداء الموقع وحمايته. يمكنك إدارة ملفات تعريف الارتباط من إعدادات المتصفح؛ وقد يؤدي تعطيل الضروري منها إلى التأثير في بعض الوظائف. لا نعلن عن استخدام أدوات إعلانية أو تتبع غير ضرورية قبل تهيئتها والإفصاح عنها.'},
  returns:{title:'سياسة الإرجاع',body:'يجب الإبلاغ عن القطعة الخاطئة أو التالفة أو غير المطابقة عبر TUNCAR مع رقم الطلب والصور أو الأدلة المتاحة. تُراجع الحالة وفق وصف القطعة وحالتها وشروط البيع والقوانين التونسية المعمول بها. لا ترسل القطعة قبل الحصول على تعليمات الإرجاع ورقم العملية. تختلف أهلية الإرجاع بحسب سبب الطلب وطبيعة القطعة وحالتها، ولا تُلغى الحقوق القانونية الإلزامية للمستهلك. هذه صيغة أولية ويجب اعتماد الإجراءات والمدد النهائية قبل إطلاق الخدمة.'}
 },
 fr:{
  rights:{title:'Droits du site',body:'Les droits relatifs au nom TUNCAR, au design de la plateforme et à ses contenus sont réservés à leurs titulaires. Toute reproduction ou réutilisation commerciale nécessite une autorisation, sous réserve des droits des tiers et des marques.'},
  about:{title:'À propos',body:'TUNCAR est une plateforme tunisienne dédiée aux pièces automobiles. Notre objectif est de faciliter la recherche de la bonne pièce, de clarifier sa compatibilité et d’organiser les commandes et la livraison dans un parcours centralisé.'},
  contact:{title:'Contact',body:'Pour toute question concernant une commande, utilisez les canaux d’assistance de votre compte lorsqu’ils sont disponibles. Les coordonnées officielles et les horaires seront publiés ici après validation.'},
  admin:{title:'Administration TUNCAR',body:'La plateforme est gérée par des équipes chargées de vérifier les pièces et leur compatibilité, de suivre les clients et les commandes et de contrôler les vendeurs. Les outils d’administration sont réservés aux comptes autorisés et les opérations sensibles sont journalisées.'},
  terms:{title:'Conditions générales',body:'En utilisant TUNCAR, vous vous engagez à fournir des informations exactes, à respecter la loi et à ne pas détourner la plateforme. Les informations de compatibilité reposent sur les données disponibles ; vérifiez la référence et le numéro de pièce avant achat. Une commande n’est confirmée qu’après validation sur la plateforme. La fraude et la présentation trompeuse de pièces non vérifiées sont interdites. Ce texte est un projet qui doit faire l’objet d’une validation juridique avant adoption définitive.'},
  privacy:{title:'Politique de confidentialité',body:'Nous traitons les données nécessaires à la création du compte, à la gestion des commandes et livraisons, à la prévention de la fraude et à la sécurité. Elles peuvent inclure identité, coordonnées, adresses, commandes et journaux de sécurité. Les coordonnées privées du vendeur ne sont pas affichées à l’acheteur sans nécessité opérationnelle. L’accès est limité et des mesures de protection adaptées sont appliquées. Les données ne sont partagées que pour fournir le service ou sur une base légale. Cette politique est provisoire et doit être validée juridiquement.'},
  cookies:{title:'Politique des cookies',body:'TUNCAR peut utiliser des cookies et le stockage local pour maintenir la session, mémoriser les préférences (langue, apparence, panier), améliorer les performances et protéger le site. Vous pouvez gérer les cookies dans votre navigateur ; le blocage des cookies essentiels peut affecter certaines fonctions. Aucun outil publicitaire ou de suivi non essentiel ne doit être activé sans information préalable.'},
  returns:{title:'Politique de retour',body:'Signalez toute pièce erronée, endommagée ou non conforme via TUNCAR en indiquant la commande et en joignant les preuves disponibles. Chaque demande est examinée selon la description, l’état de la pièce, les conditions de vente et le droit tunisien applicable. N’expédiez aucun retour avant d’avoir reçu les instructions et la référence de retour. Les droits légaux impératifs du consommateur restent applicables. Cette politique est provisoire et les délais et procédures définitifs doivent être validés avant le lancement.'}
 },
 en:{
  rights:{title:'Website rights',body:'Rights in the TUNCAR name, platform design and original content are reserved by their respective owners. Commercial copying or reuse requires permission, subject to third-party and trademark rights.'},
  about:{title:'About us',body:'TUNCAR is a Tunisia-focused automotive parts marketplace. We aim to make it easier to find the right part, understand vehicle fitment and manage orders and delivery through one coordinated experience.'},
  contact:{title:'Contact',body:'For order-related questions, use the support channels inside your account when available. Official contact details and business hours will be published here once confirmed.'},
  admin:{title:'TUNCAR administration',body:'The platform is operated by teams responsible for parts and fitment review, customer and order support, and seller oversight. Administration tools are restricted to authorized accounts and sensitive actions are logged.'},
  terms:{title:'General terms',body:'By using TUNCAR, you agree to provide accurate information, comply with applicable laws and refrain from misuse. Part and fitment information is based on available data; verify the reference and part number before purchase. An order is confirmed only after confirmation on the platform. Fraud and misrepresenting unverified parts are prohibited. This is a preliminary draft and requires legal review before final adoption.'},
  privacy:{title:'Privacy policy',body:'We process information needed to create accounts, manage orders and delivery, prevent fraud and secure the platform. This may include identity and contact details, addresses, order information and security logs. Private seller contact details are not shown to buyers unless operationally necessary. Access controls and appropriate safeguards are applied. Data is shared only to provide the service or where there is a lawful basis. This draft requires legal review.'},
  cookies:{title:'Cookie policy',body:'TUNCAR may use cookies and local storage to maintain sessions, remember preferences such as language and appearance, retain the cart, improve performance and protect the site. You can manage cookies in your browser; disabling essential cookies may affect functionality. Non-essential advertising or tracking tools should not be enabled without prior disclosure.'},
  returns:{title:'Returns policy',body:'Report an incorrect, damaged or non-conforming part through TUNCAR with your order reference and available evidence. Requests are reviewed against the listing, part condition, sale terms and applicable Tunisian law. Do not ship an item back before receiving return instructions and a return reference. Mandatory consumer rights are not waived. This draft requires final procedures and time limits to be approved before launch.'}
 }
} as const;
export default function SiteFooter({onAdmin}:{onAdmin:()=>boolean}){
 const {lang}=useLanguage();
 const [active,setActive]=useState<FooterPage|null>(null);
 const t=contentByLang[lang]||contentByLang.en;
 const links: {id:FooterPage;icon:any;label:{ar:string;fr:string;en:string}}[]=[
  {id:'rights',icon:FileText,label:{ar:'حقوق الموقع',fr:'Droits du site',en:'Website rights'}},
  {id:'about',icon:Info,label:{ar:'من نحن',fr:'À propos',en:'About us'}},
  {id:'contact',icon:Mail,label:{ar:'الاتصالات',fr:'Contact',en:'Contact'}},
  {id:'admin',icon:Settings,label:{ar:'الإدارة',fr:'Administration',en:'Administration'}},
  {id:'terms',icon:Scale,label:{ar:'الشروط العامة',fr:'Conditions générales',en:'General terms'}},
  {id:'privacy',icon:ShieldCheck,label:{ar:'الخصوصية',fr:'Confidentialité',en:'Privacy'}},
  {id:'cookies',icon:Cookie,label:{ar:'الكوكيز',fr:'Cookies',en:'Cookies'}},
  {id:'returns',icon:RotateCcw,label:{ar:'سياسة الإرجاع',fr:'Retours',en:'Returns policy'}}
 ];
 const copy={ar:'جميع الحقوق محفوظة',fr:'Tous droits réservés',en:'All rights reserved'}[lang];
 return <footer className="tuncar-site-footer" dir={lang==='ar'?'rtl':'ltr'}>
  <div className="tuncar-footer-brand"><strong>TUNCAR<span>.TN</span></strong><small>{copy} © {new Date().getFullYear()}</small></div>
  <nav className="tuncar-footer-links" aria-label="Site information">
   {links.map(({id,icon:Icon,label})=><button key={id} onClick={()=>id==='admin'?(onAdmin()||setActive('admin')):setActive(id)}><Icon size={15}/>{label[lang]}</button>)}
   <span className="tuncar-footer-facebook" aria-label="Facebook"><FaFacebookF size={15}/> Facebook <small>{lang==='ar'?'الصفحة الرسمية قريباً':lang==='fr'?'Page officielle bientôt':'Official page coming soon'}</small></span>
  </nav>
  {active&&<div className="tuncar-legal-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setActive(null);}}>
   <section className="tuncar-legal-modal" role="dialog" aria-modal="true" aria-labelledby="tuncar-legal-title">
    <button className="tuncar-legal-close" onClick={()=>setActive(null)} aria-label="Close"><X size={18}/></button>
    <div className="tuncar-legal-eyebrow">TUNCAR.TN · {lang.toUpperCase()}</div>
    <h2 id="tuncar-legal-title">{t[active].title}</h2>
    <p>{t[active].body}</p>
    <small>{lang==='ar'?'محتوى أولي للمراجعة قبل الإطلاق الرسمي.':lang==='fr'?'Contenu provisoire à valider avant publication officielle.':'Preliminary content to be reviewed before official launch.'}</small>
   </section>
  </div>}
 </footer>;
}