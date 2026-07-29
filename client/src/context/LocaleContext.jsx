import { createContext, useContext, useEffect, useMemo } from 'react';
import { useAuth } from './AuthContext.jsx';

export const languageCodes = {
  English: 'en',
  Swahili: 'sw',
  French: 'fr',
  Spanish: 'es',
  German: 'de',
  Arabic: 'ar',
};

const translations = {
  en: {},
  sw: {
    dashboard: 'Dashibodi', trips: 'Safari Zangu', createTrip: 'Unda Safari', suggestions: 'Mapendekezo ya Safari', profile: 'Wasifu', settings: 'Mipangilio', logout: 'Ondoka', searchTrips: 'Tafuta maeneo, safari...', notifications: 'Arifa', markAllRead: 'Weka zote zimesomwa',
    settingsTitle: 'Mipangilio', settingsSubtitle: 'Dhibiti mapendeleo yako na ubadilishe matumizi ya TripNest AI.', appearance: 'Mwonekano', language: 'Lugha', currency: 'Sarafu', timeZone: 'Saa za eneo', notificationsSettings: 'Arifa', privacy: 'Faragha', security: 'Usalama', emailPreferences: 'Mapendeleo ya barua pepe', save: 'Hifadhi',
  },
  fr: {
    dashboard: 'Tableau de bord', trips: 'Mes voyages', createTrip: 'Créer un voyage', suggestions: 'Suggestions de voyage', profile: 'Profil', settings: 'Paramètres', logout: 'Se déconnecter', searchTrips: 'Rechercher des destinations, voyages...', notifications: 'Notifications', markAllRead: 'Tout marquer comme lu',
    settingsTitle: 'Paramètres', settingsSubtitle: 'Gérez vos préférences et personnalisez votre expérience TripNest AI.', appearance: 'Apparence', language: 'Langue', currency: 'Devise', timeZone: 'Fuseau horaire', notificationsSettings: 'Notifications', privacy: 'Confidentialité', security: 'Sécurité', emailPreferences: 'Préférences e-mail', save: 'Enregistrer',
  },
  es: { dashboard: 'Panel', trips: 'Mis viajes', createTrip: 'Crear viaje', suggestions: 'Sugerencias de viaje', profile: 'Perfil', settings: 'Configuración', logout: 'Cerrar sesión', searchTrips: 'Buscar destinos y viajes...', notifications: 'Notificaciones', markAllRead: 'Marcar todo como leído', settingsTitle: 'Configuración', settingsSubtitle: 'Gestiona tus preferencias y personaliza tu experiencia TripNest AI.', appearance: 'Apariencia', language: 'Idioma', currency: 'Moneda', timeZone: 'Zona horaria', notificationsSettings: 'Notificaciones', privacy: 'Privacidad', security: 'Seguridad', emailPreferences: 'Preferencias de correo', save: 'Guardar' },
  de: { dashboard: 'Übersicht', trips: 'Meine Reisen', createTrip: 'Reise erstellen', suggestions: 'Reisevorschläge', profile: 'Profil', settings: 'Einstellungen', logout: 'Abmelden', searchTrips: 'Reiseziele und Reisen suchen...', notifications: 'Benachrichtigungen', markAllRead: 'Alle als gelesen markieren', settingsTitle: 'Einstellungen', settingsSubtitle: 'Verwalten Sie Ihre Einstellungen und personalisieren Sie TripNest AI.', appearance: 'Darstellung', language: 'Sprache', currency: 'Währung', timeZone: 'Zeitzone', notificationsSettings: 'Benachrichtigungen', privacy: 'Datenschutz', security: 'Sicherheit', emailPreferences: 'E-Mail-Einstellungen', save: 'Speichern' },
  ar: { dashboard: 'لوحة التحكم', trips: 'رحلاتي', createTrip: 'إنشاء رحلة', suggestions: 'اقتراحات الرحلات', profile: 'الملف الشخصي', settings: 'الإعدادات', logout: 'تسجيل الخروج', searchTrips: 'ابحث عن وجهات ورحلات...', notifications: 'الإشعارات', markAllRead: 'وضع علامة مقروء على الكل', settingsTitle: 'الإعدادات', settingsSubtitle: 'أدر تفضيلاتك وخصص تجربة TripNest AI.', appearance: 'المظهر', language: 'اللغة', currency: 'العملة', timeZone: 'المنطقة الزمنية', notificationsSettings: 'الإشعارات', privacy: 'الخصوصية', security: 'الأمان', emailPreferences: 'تفضيلات البريد الإلكتروني', save: 'حفظ' },
};

const LocaleContext = createContext({ language: 'English', code: 'en', t: (_key, fallback) => fallback });

export function LocaleProvider({ children }) {
  const { user } = useAuth();
  const language = user?.preferences?.language || user?.language || 'English';
  const code = languageCodes[language] || 'en';

  useEffect(() => {
    document.documentElement.lang = code;
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  }, [code]);

  const value = useMemo(() => ({ language, code, t: (key, fallback = key) => translations[code]?.[key] || fallback }), [language, code]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() { return useContext(LocaleContext); }
