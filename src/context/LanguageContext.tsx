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
  'auth.phone': { en:'Phone number', fr:'Numéro de téléphone', ar:'رقم الهاتف' },
  'auth.phoneHint': { en:'e.g. +216 20 123 456', fr:'ex. +216 20 123 456', ar:'مثال: +216 20 123 456' },
  'auth.phoneError': { en:'Enter a valid phone number (at least 8 digits).', fr:'Saisissez un numéro de téléphone valide (8 chiffres minimum).', ar:'أدخل رقم هاتف صحيحاً (8 أرقام على الأقل).' },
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
  'account.updateInfo': { en:'Update my info', fr:'Modifier mes informations', ar:'تحديث معلوماتي' },
  'account.profileTitle': { en:'Personal information', fr:'Informations personnelles', ar:'المعلومات الشخصية' },
  'account.save': { en:'Save changes', fr:'Enregistrer les modifications', ar:'حفظ التغييرات' },
  'account.saved': { en:'Your information has been updated.', fr:'Vos informations ont été mises à jour.', ar:'تم تحديث معلوماتك.' },
  'account.emailNote': { en:'Changing your email may require confirmation at the new address.', fr:'La modification de l’e-mail peut nécessiter une confirmation à la nouvelle adresse.', ar:'قد يتطلب تغيير البريد الإلكتروني تأكيد العنوان الجديد.' },
  'account.error': { en:'Could not update your information.', fr:'Impossible de mettre à jour vos informations.', ar:'تعذر تحديث معلوماتك.' },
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
  'vehicle.identification': { en:'Vehicle identification', fr:'Identification du véhicule', ar:'تحديد السيارة' },
  'vehicle.step': { en:'STEP', fr:'ÉTAPE', ar:'الخطوة' },
  'vehicle.petrolManual': { en:'Petrol · Manual', fr:'Essence · Manuelle', ar:'بنزين · يدوي' },
  'vehicle.petrolAuto': { en:'Petrol · Automatic', fr:'Essence · Automatique', ar:'بنزين · أوتوماتيك' },
  'vehicle.dieselManual': { en:'Diesel · Manual', fr:'Diesel · Manuelle', ar:'ديزل · يدوي' },
  'vehicle.dieselAuto': { en:'Diesel · Automatic', fr:'Diesel · Automatique', ar:'ديزل · أوتوماتيك' },
  'vehicle.hybridOther': { en:'Hybrid / Other', fr:'Hybride / Autre', ar:'هجين / أخرى' },
  'vehicle.notSure': { en:'Not sure', fr:'Je ne sais pas', ar:'غير متأكد' },
  'vehicle.manufacturer': { en:'Vehicle manufacturer', fr:'Constructeur automobile', ar:'الشركة المصنعة' },
  'vehicle.modelFamily': { en:'Model family', fr:'Famille de modèles', ar:'عائلة الطراز' },
  'vehicle.platform': { en:'Platform / generation', fr:'Plateforme / génération', ar:'المنصة / الجيل' },
  'vehicle.modelYear': { en:'Model year', fr:'Année modèle', ar:'سنة الطراز' },
  'vehicle.engineVerify': { en:'Engine option · verify engine code', fr:'Motorisation · vérifier le code moteur', ar:'خيار المحرك · تحقق من رمز المحرك' },
  'vehicle.fuelGearbox': { en:'Fuel and transmission', fr:'Carburant et transmission', ar:'الوقود وناقل الحركة' },
  'vehicle.autoAdvance': { en:'Select an option once to continue automatically.', fr:'Sélectionnez une option pour passer automatiquement à la suite.', ar:'اختر خياراً واحداً للانتقال تلقائياً إلى الخطوة التالية.' },
  'vehicle.yourVehicle': { en:'YOUR VEHICLE', fr:'VOTRE VÉHICULE', ar:'سيارتك' },
  'vehicle.noConfirm': { en:'No separate confirmation button: each selection advances immediately.', fr:'Aucun bouton de confirmation séparé : chaque sélection fait avancer immédiatement.', ar:'لا يوجد زر تأكيد منفصل: ينتقل الاختيار مباشرة إلى الخطوة التالية.' },
  'vehicle.disclaimer': { en:'Vehicle and engine options are an initial catalogue sample. Exact fitment must be validated against engine code, VIN and manufacturer data before purchase.', fr:'Les véhicules et motorisations proposés sont un échantillon initial. La compatibilité exacte doit être vérifiée avec le code moteur, le VIN et les données constructeur avant achat.', ar:'خيارات السيارات والمحركات عينة أولية. يجب التحقق من التوافق الدقيق عبر رمز المحرك ورقم VIN وبيانات الشركة المصنعة قبل الشراء.' },
  'catalog.system.engine': { en:'Engine', fr:'Moteur', ar:'المحرك' },
  'catalog.system.brakes': { en:'Braking system', fr:'Système de freinage', ar:'نظام الفرامل' },
  'catalog.system.transmission': { en:'Transmission', fr:'Transmission', ar:'ناقل الحركة' },
  'catalog.system.suspension': { en:'Suspension & steering', fr:'Suspension et direction', ar:'التعليق والتوجيه' },
  'catalog.system.electrical': { en:'Electrical', fr:'Électricité', ar:'الكهرباء' },
  'catalog.system.body': { en:'Body & interior', fr:'Carrosserie et intérieur', ar:'الهيكل والمقصورة' },
  'catalog.sub.cooling': { en:'Cooling system', fr:'Circuit de refroidissement', ar:'نظام التبريد' },
  'catalog.sub.air-intake': { en:'Air intake', fr:'Admission d’air', ar:'سحب الهواء' },
  'catalog.sub.engine-mounting': { en:'Engine mounting', fr:'Supports moteur', ar:'حوامل المحرك' },
  'catalog.sub.lubrication': { en:'Lubrication', fr:'Lubrification', ar:'التزييت' },
  'catalog.sub.front-brakes': { en:'Front brakes', fr:'Freins avant', ar:'الفرامل الأمامية' },
  'catalog.sub.rear-brakes': { en:'Rear brakes', fr:'Freins arrière', ar:'الفرامل الخلفية' },
  'catalog.sub.clutch': { en:'Clutch assembly', fr:'Embrayage', ar:'مجموعة القابض' },
  'catalog.sub.front-suspension': { en:'Front suspension', fr:'Suspension avant', ar:'التعليق الأمامي' },
  'catalog.sub.charging': { en:'Charging system', fr:'Circuit de charge', ar:'نظام الشحن' },
  'catalog.sub.front-body': { en:'Front body', fr:'Face avant', ar:'الهيكل الأمامي' },
  'catalog.part.water-pump': { en:'Water pump', fr:'Pompe à eau', ar:'مضخة الماء' },
  'catalog.part.thermostat': { en:'Thermostat', fr:'Thermostat', ar:'منظم الحرارة' },
  'catalog.part.radiator': { en:'Radiator', fr:'Radiateur', ar:'المشعاع' },
  'catalog.part.air-filter': { en:'Air filter', fr:'Filtre à air', ar:'فلتر الهواء' },
  'catalog.part.intake-manifold': { en:'Intake manifold', fr:'Collecteur d’admission', ar:'مجمع السحب' },
  'catalog.part.engine-mount-right': { en:'Right engine mount', fr:'Support moteur droit', ar:'حامل المحرك الأيمن' },
  'catalog.part.oil-filter': { en:'Oil filter', fr:'Filtre à huile', ar:'فلتر الزيت' },
  'catalog.part.brake-discs': { en:'Front brake discs', fr:'Disques de frein avant', ar:'أقراص الفرامل الأمامية' },
  'catalog.part.brake-pads': { en:'Brake pads', fr:'Plaquettes de frein', ar:'بطانات الفرامل' },
  'catalog.part.rear-discs': { en:'Rear brake discs', fr:'Disques de frein arrière', ar:'أقراص الفرامل الخلفية' },
  'catalog.part.clutch-kit': { en:'Clutch kit', fr:'Kit d’embrayage', ar:'طقم القابض' },
  'catalog.part.shock-absorber': { en:'Front shock absorber', fr:'Amortisseur avant', ar:'ممتص الصدمات الأمامي' },
  'catalog.part.alternator': { en:'Alternator', fr:'Alternateur', ar:'المولد الكهربائي' },
  'catalog.part.headlamp': { en:'Headlamp', fr:'Phare avant', ar:'المصباح الأمامي' },
  'parts.hintSystems': { en:'Select a highlighted zone or use the system index.', fr:'Sélectionnez une zone ou utilisez l’index des systèmes.', ar:'اختر منطقة محددة أو استخدم فهرس الأنظمة.' },
  'parts.hintSub': { en:'Choose a subassembly in the diagram.', fr:'Choisissez un sous-ensemble dans le schéma.', ar:'اختر مجموعة فرعية من الرسم.' },
  'parts.hintComponent': { en:'Select a numbered part to inspect its details.', fr:'Sélectionnez une pièce numérotée pour voir ses détails.', ar:'اختر قطعة مرقمة لعرض تفاصيلها.' },
  'parts.groups': { en:'groups', fr:'groupes', ar:'مجموعات' },
  'parts.parts': { en:'parts', fr:'pièces', ar:'قطع' },
  'parts.components': { en:'components', fr:'composants', ar:'مكونات' },
  'parts.systemOnline': { en:'SYSTEM ONLINE · VEHICLE PROFILE LOADED', fr:'SYSTÈME EN LIGNE · PROFIL VÉHICULE CHARGÉ', ar:'النظام يعمل · تم تحميل ملف السيارة' },
  'parts.activeSystem': { en:'ACTIVE SYSTEM', fr:'SYSTÈME ACTIF', ar:'النظام النشط' },
  'parts.subassembly': { en:'SUBASSEMBLY', fr:'SOUS-ENSEMBLE', ar:'مجموعة فرعية' },
  'parts.vehicleInterface': { en:'VEHICLE INTERFACE', fr:'INTERFACE VÉHICULE', ar:'واجهة السيارة' },
  'parts.systemMap': { en:'SYSTEM MAP', fr:'CARTE DES SYSTÈMES', ar:'خريطة الأنظمة' },
  'parts.systemsCount': { en:'main systems', fr:'systèmes principaux', ar:'أنظمة رئيسية' },
  'parts.groupsCount': { en:'subsystems', fr:'sous-systèmes', ar:'أنظمة فرعية' },
  'parts.componentCount': { en:'components', fr:'composants', ar:'مكونات' },
  'parts.description.engine': { en:'Engine assembly, lubrication, cooling and air intake.', fr:'Ensemble moteur, lubrification, refroidissement et admission.', ar:'مجموعة المحرك والتزييت والتبريد وسحب الهواء.' },
  'parts.description.brakes': { en:'Hydraulic and friction components for vehicle braking.', fr:'Composants hydrauliques et de friction du freinage.', ar:'مكونات هيدروليكية واحتكاكية لنظام الفرامل.' },
  'parts.description.transmission': { en:'Gearbox, clutch and drivetrain.', fr:'Boîte de vitesses, embrayage et transmission.', ar:'علبة السرعات والقابض ومجموعة نقل الحركة.' },
  'parts.description.suspension': { en:'Springs, dampers, arms and steering components.', fr:'Ressorts, amortisseurs, bras et direction.', ar:'النوابض وممتصات الصدمات والأذرع والتوجيه.' },
  'parts.description.electrical': { en:'Starting, charging, lighting and electronic systems.', fr:'Démarrage, charge, éclairage et systèmes électroniques.', ar:'التشغيل والشحن والإضاءة والأنظمة الإلكترونية.' },
  'parts.description.body': { en:'Exterior panels, trim and interior components.', fr:'Panneaux extérieurs, garnitures et éléments intérieurs.', ar:'ألواح الهيكل الخارجية والتجهيزات والمكونات الداخلية.' },
  'seller.signInHelp': { en:'Create a customer account before applying to sell on TUNCAR.', fr:'Créez un compte client avant de demander l’accès vendeur sur TUNCAR.', ar:'أنشئ حساب عميل قبل تقديم طلب البيع على TUNCAR.' },
  'seller.approvedHelp': { en:'Your account has seller permissions. Listing creation and inventory tools are the next marketplace module.', fr:'Votre compte dispose des droits vendeur. La gestion des annonces et du stock sera ajoutée dans le prochain module.', ar:'حسابك لديه صلاحيات البائع. ستتم إضافة أدوات الإعلانات والمخزون في المرحلة القادمة.' },
  'seller.preview': { en:'Seller workspace preview', fr:'Aperçu de l’espace vendeur', ar:'معاينة مساحة البائع' },
  'seller.ownerHelp': { en:'Owner access does not create or impersonate a seller account. Use a separate approved seller account to test seller operations.', fr:'L’accès propriétaire ne crée pas et n’usurpe pas un compte vendeur. Utilisez un compte vendeur distinct et approuvé pour tester ces opérations.', ar:'صلاحيات المالك لا تنشئ حساب بائع ولا تنتحل صفته. استخدم حساب بائع منفصلاً ومعتمداً لاختبار العمليات.' },
  'seller.latest': { en:'Latest application', fr:'Dernière demande', ar:'آخر طلب' },
  'owner.accessRequired': { en:'Owner access required', fr:'Accès propriétaire requis', ar:'يلزم حساب المالك' },
  'owner.accessHelp': { en:'This workspace is restricted to accounts granted the owner or super-admin role.', fr:'Cet espace est réservé aux comptes ayant le rôle propriétaire ou super-administrateur.', ar:'هذه المساحة مخصصة للحسابات التي لديها صلاحية المالك أو المدير العام.' },
  'owner.description': { en:'Live counts from the TUNCAR database. Financial analytics appear after real payments are integrated.', fr:'Données en direct de la base TUNCAR. Les indicateurs financiers seront disponibles après intégration des paiements.', ar:'أرقام مباشرة من قاعدة بيانات TUNCAR. ستظهر التحليلات المالية بعد ربط نظام الدفع.' },
  'owner.authenticated': { en:'Authenticated owner', fr:'Propriétaire authentifié', ar:'مالك موثّق' },
  'owner.loadError': { en:'Unable to load live metrics', fr:'Impossible de charger les indicateurs', ar:'تعذر تحميل المؤشرات المباشرة' },
  'owner.readiness': { en:'Platform readiness', fr:'État de préparation', ar:'جاهزية المنصة' },
  'owner.authentication': { en:'User authentication', fr:'Authentification utilisateur', ar:'مصادقة المستخدم' },
  'owner.connected': { en:'Connected', fr:'Connecté', ar:'متصل' },
  'owner.roleAccess': { en:'Role-based access', fr:'Accès par rôle', ar:'صلاحيات حسب الدور' },
  'owner.enforced': { en:'Database enforced', fr:'Appliqué par la base', ar:'مطبق في قاعدة البيانات' },
  'owner.catalogueImport': { en:'Catalogue import', fr:'Import du catalogue', ar:'استيراد الكتالوج' },
  'owner.pending': { en:'Pending data source', fr:'Source de données en attente', ar:'في انتظار مصدر البيانات' },
  'owner.payments': { en:'Payments and escrow', fr:'Paiements et séquestre', ar:'الدفع والضمان المالي' },
  'owner.notConnected': { en:'Not connected', fr:'Non connecté', ar:'غير متصل' },
  'parts.disclaimer': { en:'Catalogue entries are illustrative until validated against manufacturer data and engine code.', fr:'Les éléments du catalogue sont illustratifs jusqu’à validation avec les données constructeur et le code moteur.', ar:'بيانات الكتالوج توضيحية إلى حين التحقق منها باستخدام بيانات الشركة المصنعة ورمز المحرك.' },
  'parts.subdesc.cooling': { en:'Coolant circulation and engine temperature control.', fr:'Circulation du liquide de refroidissement et régulation de la température moteur.', ar:'دوران سائل التبريد والتحكم في حرارة المحرك.' },
  'parts.subdesc.air-intake': { en:'Air filtration and intake path.', fr:'Filtration et circuit d’admission d’air.', ar:'ترشيح الهواء ومسار السحب.' },
  'parts.subdesc.engine-mounting': { en:'Mounts and supports the engine assembly.', fr:'Fixation et support du groupe moteur.', ar:'تثبيت ودعم مجموعة المحرك.' },
  'parts.subdesc.lubrication': { en:'Oil circulation and filtration.', fr:'Circulation et filtration de l’huile.', ar:'دوران الزيت وترشيحه.' },
  'parts.subdesc.front-brakes': { en:'Front axle discs, pads and calipers.', fr:'Disques, plaquettes et étriers de l’essieu avant.', ar:'الأقراص والبطانات والفرامل للعجلات الأمامية.' },
  'parts.subdesc.rear-brakes': { en:'Rear axle braking components.', fr:'Composants de freinage de l’essieu arrière.', ar:'مكونات فرامل المحور الخلفي.' },
  'parts.subdesc.clutch': { en:'Clutch actuation and friction components.', fr:'Commande d’embrayage et composants de friction.', ar:'آلية تشغيل القابض ومكونات الاحتكاك.' },
  'parts.subdesc.front-suspension': { en:'Front strut and control arm assembly.', fr:'Jambes de force et bras de suspension avant.', ar:'مساعدات وأذرع التعليق الأمامي.' },
  'parts.subdesc.charging': { en:'Alternator and belt drive.', fr:'Alternateur et entraînement par courroie.', ar:'المولد ونظام تشغيل السير.' },
  'parts.subdesc.front-body': { en:'Bumper, grille and front lighting.', fr:'Pare-chocs, calandre et éclairage avant.', ar:'الصدام والشبك والإضاءة الأمامية.' },
  'catalog.partdesc.water-pump': { en:'Circulates coolant through the engine and radiator.', fr:'Fait circuler le liquide de refroidissement dans le moteur et le radiateur.', ar:'تدوّر سائل التبريد داخل المحرك والمشعاع.' },
  'catalog.partdesc.thermostat': { en:'Controls coolant flow according to temperature.', fr:'Régule le débit du liquide selon la température.', ar:'ينظم تدفق سائل التبريد حسب درجة الحرارة.' },
  'catalog.partdesc.radiator': { en:'Transfers heat from engine coolant to ambient air.', fr:'Transfère la chaleur du liquide moteur vers l’air ambiant.', ar:'ينقل حرارة سائل المحرك إلى الهواء المحيط.' },
  'catalog.partdesc.air-filter': { en:'Filters incoming air.', fr:'Filtre l’air entrant.', ar:'يرشح الهواء الداخل.' },
  'catalog.partdesc.intake-manifold': { en:'Distributes intake air to cylinders.', fr:'Distribue l’air admis aux cylindres.', ar:'يوزع هواء السحب على الأسطوانات.' },
  'catalog.partdesc.engine-mount-right': { en:'Supports the engine and isolates vibration.', fr:'Soutient le moteur et absorbe les vibrations.', ar:'يدعم المحرك ويعزل الاهتزازات.' },
  'catalog.partdesc.oil-filter': { en:'Removes contaminants from engine oil.', fr:'Élimine les impuretés de l’huile moteur.', ar:'يزيل الشوائب من زيت المحرك.' },
  'catalog.partdesc.brake-discs': { en:'Friction discs for the front axle.', fr:'Disques de friction de l’essieu avant.', ar:'أقراص احتكاك للمحور الأمامي.' },
  'catalog.partdesc.brake-pads': { en:'Friction material pressed against the disc.', fr:'Matériau de friction appliqué contre le disque.', ar:'مادة احتكاك تضغط على القرص.' },
  'catalog.partdesc.rear-discs': { en:'Rear axle brake discs.', fr:'Disques de frein de l’essieu arrière.', ar:'أقراص فرامل المحور الخلفي.' },
  'catalog.partdesc.clutch-kit': { en:'Clutch disc, pressure plate and release bearing.', fr:'Disque, mécanisme et butée d’embrayage.', ar:'قرص القابض وصحن الضغط ومحمل الفصل.' },
  'catalog.partdesc.shock-absorber': { en:'Dampens suspension movement.', fr:'Amortit les mouvements de suspension.', ar:'يمتص حركة نظام التعليق.' },
  'catalog.partdesc.alternator': { en:'Generates electrical power and charges the battery.', fr:'Produit l’électricité et recharge la batterie.', ar:'يولد الكهرباء ويشحن البطارية.' },
  'catalog.partdesc.headlamp': { en:'Front lighting unit.', fr:'Bloc d’éclairage avant.', ar:'وحدة الإضاءة الأمامية.' },
  'platform.marketplace': { en:'AUTOMOTIVE PARTS MARKETPLACE · TUNISIA', fr:'MARCHÉ DES PIÈCES AUTOMOBILES · TUNISIE', ar:'سوق قطع غيار السيارات · تونس' },
  'platform.onePart': { en:'One part. Right fit.', fr:'Une pièce. La bonne compatibilité.', ar:'قطعة واحدة. توافق صحيح.' },
  'platform.compare': { en:'Compare sellers, check compatibility and follow your order from confirmation to delivery.', fr:'Comparez les vendeurs, vérifiez la compatibilité et suivez votre commande jusqu’à la livraison.', ar:'قارن البائعين وتحقق من التوافق وتابع طلبك من التأكيد حتى التسليم.' },
  'platform.buyerProtection': { en:'Buyer protection', fr:'Protection acheteur', ar:'حماية المشتري' },
  'platform.sellerVerified': { en:'Seller verified', fr:'Vendeur vérifié', ar:'بائع موثّق' },
  'platform.exploreBeforeOffers': { en:'Explore your vehicle before seeing offers', fr:'Explorez votre véhicule avant de voir les offres', ar:'استكشف سيارتك قبل عرض المنتجات' },
  'platform.exploreHelp': { en:'Choose your vehicle, then select systems, subassemblies and parts directly on the interactive map. Matching marketplace listings appear after you select a component.', fr:'Choisissez votre véhicule, puis sélectionnez les systèmes, sous-ensembles et pièces sur la carte interactive. Les annonces compatibles apparaissent après la sélection.', ar:'اختر سيارتك ثم حدد الأنظمة والمجموعات والقطع مباشرة من الخريطة التفاعلية. ستظهر العروض المطابقة بعد اختيار المكوّن.' },
  'platform.openMap': { en:'Open parts map', fr:'Ouvrir la carte des pièces', ar:'افتح خريطة القطع' },
  'platform.clearSteps': { en:'Clear information at every step.', fr:'Des informations claires à chaque étape.', ar:'معلومات واضحة في كل خطوة.' },
  'platform.partRecord': { en:'OEM references, vehicle fitment and seller information are connected to one component record.', fr:'Les références OEM, la compatibilité véhicule et les informations vendeur sont réunies dans une fiche composant.', ar:'تُجمع مراجع OEM وتوافق السيارة ومعلومات البائع في سجل واحد للمكوّن.' },
  'platform.changeVehicle': { en:'Change vehicle', fr:'Changer de véhicule', ar:'تغيير السيارة' },
  'platform.yourSelectedVehicle': { en:'YOUR SELECTED VEHICLE', fr:'VOTRE VÉHICULE SÉLECTIONNÉ', ar:'سيارتك المحددة' },
  'platform.chooseVehicleFirst': { en:'Choose a vehicle first to explore its parts.', fr:'Choisissez d’abord un véhicule pour explorer ses pièces.', ar:'اختر سيارة أولاً لاستكشاف قطعها.' },
  'platform.chooseVehicle': { en:'Choose vehicle', fr:'Choisir un véhicule', ar:'اختر السيارة' },
  'platform.engineNotConfirmed': { en:'Engine not confirmed', fr:'Moteur non confirmé', ar:'المحرك غير مؤكد' },
  'platform.confirmedUnlocked': { en:'COMPONENT CONFIRMED · MARKETPLACE UNLOCKED', fr:'COMPOSANT CONFIRMÉ · MARCHÉ DÉVERROUILLÉ', ar:'تم تأكيد المكوّن · تم فتح السوق' },
  'platform.chooseAnother': { en:'Choose another component', fr:'Choisir un autre composant', ar:'اختر مكوّناً آخر' },
  'platform.noExactOffers': { en:'No demo offer is linked to this exact component yet. The real catalogue will only show offers with validated compatibility.', fr:'Aucune offre de démonstration n’est encore liée à ce composant. Le vrai catalogue affichera uniquement les offres dont la compatibilité est validée.', ar:'لا يوجد عرض تجريبي مرتبط بهذا المكوّن بعد. سيعرض الكتالوج الحقيقي العروض ذات التوافق المؤكد فقط.' },
  'platform.noVehicleOffers': { en:'No demo offers are loaded for this vehicle yet. Your component selection is saved; offers will appear when compatible catalogue records are added.', fr:'Aucune offre de démonstration n’est chargée pour ce véhicule. Votre sélection est conservée ; les offres apparaîtront lorsque des données compatibles seront ajoutées.', ar:'لم يتم تحميل عروض تجريبية لهذه السيارة بعد. تم حفظ اختيارك وستظهر العروض عند إضافة بيانات متوافقة.' },
  'platform.vin': { en:'VEHICLE IDENTIFICATION', fr:'IDENTIFICATION DU VÉHICULE', ar:'تحديد السيارة' },
  'platform.vinLabel': { en:'VIN', fr:'VIN', ar:'رقم الهيكل VIN' },
  'platform.vinNotice': { en:'VIN decoding depends on manufacturer coverage. We will ask you to confirm engine, gearbox and production details when the decoder cannot verify them.', fr:'Le décodage VIN dépend de la couverture constructeur. Nous vous demanderons de confirmer le moteur, la boîte et l’année lorsque les données ne suffisent pas.', ar:'يعتمد فك رقم VIN على تغطية الشركة المصنعة. سنطلب تأكيد المحرك وناقل الحركة وسنة الصنع عندما لا تتوفر بيانات كافية.' },
  'platform.vinPreview': { en:'VIN format accepted for preview. A real VIN decoding provider and catalog match are not connected yet.', fr:'Format VIN accepté pour l’aperçu. Aucun service réel de décodage VIN ni catalogue associé n’est encore connecté.', ar:'تم قبول تنسيق VIN للمعاينة. لم يتم ربط خدمة فك VIN أو الكتالوج الحقيقي بعد.' },
  'platform.change': { en:'Change', fr:'Modifier', ar:'تغيير' },
  'platform.orderTimeline': { en:'Order timeline', fr:'Historique de commande', ar:'مراحل الطلب' },
  'platform.orderTimelineHelp': { en:'Status updates are time-stamped and visible to buyer and seller.', fr:'Les mises à jour sont horodatées et visibles par l’acheteur et le vendeur.', ar:'تحديثات الحالة مؤرخة ومرئية للمشتري والبائع.' },
  'platform.orderPlaced': { en:'Order placed · payment recorded', fr:'Commande passée · paiement enregistré', ar:'تم إنشاء الطلب · تسجيل الدفع' },
  'platform.sellerConfirmed': { en:'Seller confirmed availability', fr:'Disponibilité confirmée par le vendeur', ar:'أكد البائع توفر القطعة' },
  'platform.packed': { en:'Packed · condition evidence saved', fr:'Colis préparé · preuves d’état enregistrées', ar:'تم التغليف · حفظ أدلة الحالة' },
  'platform.collected': { en:'Collected by carrier · tracking active', fr:'Pris en charge par le transporteur · suivi actif', ar:'استلمها الناقل · التتبع نشط' },
  'platform.delivered': { en:'Delivered · awaiting buyer confirmation', fr:'Livré · en attente de confirmation acheteur', ar:'تم التسليم · في انتظار تأكيد المشتري' },
  'platform.pending': { en:'Pending', fr:'En attente', ar:'قيد الانتظار' },
  'platform.carrierNotice': { en:'The live carrier feed is not connected in this preview. In production, tracking events will be signed by the carrier integration or recorded by authorized seller actions.', fr:'Le suivi transporteur en direct n’est pas connecté dans cet aperçu. En production, les événements seront fournis par le transporteur ou enregistrés par un vendeur autorisé.', ar:'تتبع شركة النقل المباشر غير مرتبط في هذه المعاينة. في النسخة الفعلية ستأتي الأحداث من شركة النقل أو من إجراءات البائع المصرح بها.' },
  'platform.deliveryProtection': { en:'Delivery protection', fr:'Protection de livraison', ar:'حماية التسليم' },
  'platform.deliveryHelp': { en:'Record the package opening and product condition when it arrives.', fr:'Enregistrez l’ouverture du colis et l’état du produit à sa réception.', ar:'سجّل فتح الطرد وحالة المنتج عند وصوله.' },
  'platform.uploadEvidence': { en:'Upload unboxing photos or video', fr:'Téléverser des photos ou vidéo du déballage', ar:'رفع صور أو فيديو فتح الطرد' },
  'platform.evidenceSelected': { en:'Evidence selected in this preview', fr:'Preuves sélectionnées dans cet aperçu', ar:'تم اختيار الأدلة في هذه المعاينة' },
  'platform.evidencePreview': { en:'Evidence upload is a preview only. Secure storage and dispute case creation are not connected.', fr:'Le téléversement est uniquement une démonstration. Le stockage sécurisé et la création de litige ne sont pas connectés.', ar:'رفع الأدلة للمعاينة فقط. التخزين الآمن وإنشاء ملف النزاع غير مرتبطين.' },
  'platform.confirmPreview': { en:'Receipt confirmation previewed. Production will record the timestamp and activate the applicable inspection/warranty workflow.', fr:'Confirmation de réception simulée. La version réelle enregistrera l’heure et lancera le processus d’inspection ou de garantie applicable.', ar:'تمت معاينة تأكيد الاستلام. ستسجل النسخة الفعلية الوقت وتفعّل إجراءات الفحص أو الضمان.' },
  'platform.disputePreview': { en:'A dispute workflow will collect evidence from both parties and apply the marketplace rules.', fr:'La procédure de litige recueillera les preuves des deux parties et appliquera les règles du marché.', ar:'ستجمع آلية النزاع الأدلة من الطرفين وتطبق قواعد السوق.' },
  'platform.orderStatus': { en:'In transit · Demo', fr:'En transit · Démo', ar:'في الطريق · تجريبي' },
  'platform.rateLoading': { en:'Loading live exchange rates…', fr:'Chargement des taux de change…', ar:'جار تحميل أسعار الصرف المباشرة…' },
  'platform.ratesUpdated': { en:'Exchange rates updated', fr:'Taux de change mis à jour', ar:'تم تحديث أسعار الصرف' },
  'platform.language': { en:'Language', fr:'Langue', ar:'اللغة' },
  'platform.currency': { en:'Currency', fr:'Devise', ar:'العملة' },
  'seller.status.pending': { en:'Pending', fr:'En attente', ar:'قيد الانتظار' },
  'seller.status.approved': { en:'Approved', fr:'Approuvé', ar:'مقبول' },
  'seller.status.rejected': { en:'Rejected', fr:'Refusé', ar:'مرفوض' },
  'security.verified': { en:'Authenticator verified. Your session is now protected.', fr:'Authentification vérifiée. Votre session est maintenant protégée.', ar:'تم التحقق من المصادقة. جلستك محمية الآن.' },
  'security.removed': { en:'Authenticator removed from this account.', fr:'L’application d’authentification a été retirée de ce compte.', ar:'تمت إزالة تطبيق المصادقة من هذا الحساب.' },
  'security.twoStep': { en:'Two-step verification', fr:'Vérification en deux étapes', ar:'التحقق بخطوتين' },
  'security.requiredTitle': { en:'Authenticator setup required', fr:'Configuration de l’authentificateur requise', ar:'يلزم إعداد تطبيق المصادقة' },
  'security.enterCurrent': { en:'Enter the current code from Google Authenticator to continue.', fr:'Saisissez le code actuel de Google Authenticator pour continuer.', ar:'أدخل الرمز الحالي من Google Authenticator للمتابعة.' },
  'security.noScan': { en:'Can’t scan the QR code?', fr:'Impossible de scanner le code QR ?', ar:'لا تستطيع مسح رمز QR؟' },
  'security.manualKey': { en:'Enter this setup key manually:', fr:'Saisissez manuellement cette clé de configuration :', ar:'أدخل مفتاح الإعداد هذا يدوياً:' },
  'security.app': { en:'Authenticator app', fr:'Application d’authentification', ar:'تطبيق المصادقة' },
  'security.appHelp': { en:'Add a time-based code from Google Authenticator, Authy, 1Password or another TOTP app.', fr:'Ajoutez un code temporaire depuis Google Authenticator, Authy, 1Password ou une autre application TOTP.', ar:'أضف رمزاً زمنياً من Google Authenticator أو Authy أو 1Password أو أي تطبيق TOTP آخر.' },
  'security.remove': { en:'Remove authenticator', fr:'Supprimer l’authentificateur', ar:'إزالة تطبيق المصادقة' },
  'security.challengeError': { en:'Could not start the security challenge.', fr:'Impossible de démarrer la vérification de sécurité.', ar:'تعذر بدء التحقق الأمني.' },
  'parts.vehicleProfile': { en:'VEHICLE PROFILE', fr:'PROFIL VÉHICULE', ar:'ملف السيارة' },
  'parts.engineNotSpecified': { en:'Engine not specified', fr:'Moteur non précisé', ar:'المحرك غير محدد' },
  'platform.product.waterPump': { en:'Water pump – 1.2 TSI', fr:'Pompe à eau – 1.2 TSI', ar:'مضخة ماء – 1.2 TSI' },
  'platform.product.brakeDiscs': { en:'Front brake disc set', fr:'Jeu de disques de frein avant', ar:'طقم أقراص الفرامل الأمامية' },
  'platform.product.alternator': { en:'Alternator 140A', fr:'Alternateur 140A', ar:'مولد كهربائي 140A' },
  'platform.product.turbo': { en:'Turbocharger assembly', fr:'Ensemble turbocompresseur', ar:'مجموعة الشاحن التوربيني' },
  'platform.product.oilFilter': { en:'Oil filter', fr:'Filtre à huile', ar:'فلتر الزيت' },
  'platform.product.engineMount': { en:'Engine mount right', fr:'Support moteur droit', ar:'حامل المحرك الأيمن' },
  'platform.condition.new': { en:'New', fr:'Neuf', ar:'جديد' },
  'platform.condition.used': { en:'Used', fr:'Occasion', ar:'مستعمل' },
  'vehicle.helpBrand': { en:'Start with the vehicle manufacturer.', fr:'Commencez par le constructeur du véhicule.', ar:'ابدأ باختيار الشركة المصنعة للسيارة.' },
  'vehicle.helpModel': { en:'Select the exact model family.', fr:'Sélectionnez la famille exacte du modèle.', ar:'اختر عائلة الطراز بدقة.' },
  'vehicle.helpGeneration': { en:'Choose the correct generation or chassis.', fr:'Choisissez la bonne génération ou le bon châssis.', ar:'اختر الجيل أو الهيكل الصحيح.' },
  'vehicle.helpYear': { en:'Select the model year of your vehicle.', fr:'Sélectionnez l’année modèle de votre véhicule.', ar:'اختر سنة طراز سيارتك.' },
  'vehicle.helpEngine': { en:'Choose the engine version. If unsure, choose “Not sure” where available and verify later.', fr:'Choisissez la motorisation. En cas de doute, sélectionnez « Je ne sais pas » si disponible et vérifiez plus tard.', ar:'اختر نسخة المحرك. إذا لم تكن متأكداً، اختر «غير متأكد» إن توفر وتحقق لاحقاً.' },
  'vehicle.helpDetails': { en:'Select the fuel type and gearbox.', fr:'Sélectionnez le carburant et la boîte de vitesses.', ar:'اختر نوع الوقود وناقل الحركة.' },
  'platform.orderMilestones': { en:'Order milestones, delivery confirmation and evidence-based disputes.', fr:'Étapes de commande, confirmation de livraison et litiges fondés sur des preuves.', ar:'مراحل الطلب وتأكيد التسليم والنزاعات القائمة على الأدلة.' },
  'platform.selectVehicle': { en:'Select your vehicle to continue', fr:'Sélectionnez votre véhicule pour continuer', ar:'اختر سيارتك للمتابعة' },
  'vehicle.of': { en:'OF', fr:'SUR', ar:'من' },
  'vehicle.fallbackPetrol': { en:'Petrol engine', fr:'Moteur essence', ar:'محرك بنزين' },
  'vehicle.fallbackDiesel': { en:'Diesel engine', fr:'Moteur diesel', ar:'محرك ديزل' },
  'vehicle.fallbackOther': { en:'Other / not sure', fr:'Autre / incertain', ar:'أخرى / غير متأكد' },
  'security.qrAlt': { en:'Authenticator setup QR code', fr:'Code QR de configuration de l’authentificateur', ar:'رمز QR لإعداد تطبيق المصادقة' },
  'auth.socialError': { en:'Social sign-in failed. Please try again.', fr:'La connexion via ce service a échoué. Veuillez réessayer.', ar:'فشل تسجيل الدخول عبر هذا الحساب. حاول مرة أخرى.' },
  'auth.failure': { en:'Authentication failed. Please try again.', fr:'Échec de l’authentification. Veuillez réessayer.', ar:'فشل التحقق من الهوية. حاول مرة أخرى.' },
  'currency.note': { en:'Converted amounts are indicative display estimates only. Checkout and settlement remain in TND.', fr:'Les montants convertis sont indicatifs et destinés à l’affichage. Le paiement et le règlement restent en TND.', ar:'المبالغ المحوّلة تقديرية للعرض فقط. يبقى الدفع والتسوية بالدينار التونسي.' },
  'vehicle.fuel.petrol': { en:'Petrol', fr:'Essence', ar:'بنزين' },
  'vehicle.fuel.diesel': { en:'Diesel', fr:'Diesel', ar:'ديزل' },
  'vehicle.fuel.hybrid': { en:'Hybrid', fr:'Hybride', ar:'هجين' },
  'vehicle.transmission.manual': { en:'Manual', fr:'Manuelle', ar:'يدوي' },
  'vehicle.transmission.automatic': { en:'Automatic', fr:'Automatique', ar:'أوتوماتيك' },
  'platform.fit.waterPump': { en:'VW Golf VI · 1.2 TSI', fr:'VW Golf VI · 1.2 TSI', ar:'VW Golf VI · 1.2 TSI' },
  'platform.fit.brakeDiscs': { en:'VW Golf VI · 1.6 / 2.0', fr:'VW Golf VI · 1.6 / 2.0', ar:'VW Golf VI · 1.6 / 2.0' },
  'platform.fit.alternator': { en:'VW / Audi compatible', fr:'Compatible VW / Audi', ar:'متوافق مع VW / Audi' },
  'platform.fit.turbo': { en:'1.2 TSI · verify engine code', fr:'1.2 TSI · vérifier le code moteur', ar:'1.2 TSI · تحقق من رمز المحرك' },
  'platform.fit.oilFilter': { en:'VW Golf / Polo', fr:'VW Golf / Polo', ar:'VW Golf / Polo' },
  'platform.fit.engineMount': { en:'Golf VI · selected engines', fr:'Golf VI · motorisations sélectionnées', ar:'Golf VI · محركات محددة' },
  'vehicle.fuel.unknown': { en:'Unknown fuel', fr:'Carburant inconnu', ar:'وقود غير معروف' },
  'vehicle.transmission.other': { en:'Other transmission', fr:'Autre transmission', ar:'ناقل حركة آخر' },
  'vehicle.transmission.unknown': { en:'Unknown transmission', fr:'Transmission inconnue', ar:'ناقل حركة غير معروف' },
  'platform.orderRef': { en:'Demo order', fr:'Commande de démonstration', ar:'طلب تجريبي' },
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
    let hasFreshCache = false;
    if (cached) {
      try {
        const parsed = JSON.parse(cached) as { rates: Record<string, number>; time_last_update_utc?: string; time_next_update_unix?: number; fetchedAt?: number };
        const freshUntil = parsed.time_next_update_unix ? parsed.time_next_update_unix * 1000 : (parsed.fetchedAt ?? 0) + 24 * 60 * 60 * 1000;
        if (parsed.rates && Date.now() < freshUntil) {
          hasFreshCache = true;
          setRates(parsed.rates);
          setRateUpdatedAt(parsed.time_last_update_utc ?? null);
          setRateStatus('ready');
        }
      } catch { /* ignore invalid local cache */ }
    }
    const loadRates = async () => {
      if (hasFreshCache) return;
      try {
        const response = await fetch('https://open.er-api.com/v6/latest/TND', { signal: controller.signal });
        if (!response.ok) throw new Error('Exchange rate request failed');
        const data = await response.json() as { result?: string; rates?: Record<string, number>; time_last_update_utc?: string; time_next_update_unix?: number };
        if (data.result !== 'success' || !data.rates?.EUR || !data.rates?.USD) throw new Error('Exchange rates are incomplete');
        setRates(data.rates);
        setRateUpdatedAt(data.time_last_update_utc ?? null);
        setRateStatus('ready');
        window.localStorage.setItem('tuncar.fx', JSON.stringify({ rates: data.rates, time_last_update_utc: data.time_last_update_utc, time_next_update_unix: data.time_next_update_unix, fetchedAt: Date.now() }));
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
