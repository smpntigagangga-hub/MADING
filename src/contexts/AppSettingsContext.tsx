import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { listPublishedArticles } from '@/src/services/articleService';
import { listCategories } from '@/src/services/categoryService';
import { getAppSettings } from '@/src/services/settingsService';
import {
  DEFAULT_APP_SETTINGS,
  type AppSettingsInput,
  type FirestoreArticle,
  type FirestoreCategory,
} from '@/src/types/settings';

export interface AppSettingsContextValue {
  settings: AppSettingsInput;
  categories: FirestoreCategory[];
  publishedArticles: FirestoreArticle[];
  settingsLoaded: boolean;
  refreshAppSettings: () => Promise<void>;
}

export const AppSettingsContext = createContext<AppSettingsContextValue | undefined>(
  undefined
);

export function AppSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettingsInput>(DEFAULT_APP_SETTINGS);
  const [categories, setCategories] = useState<FirestoreCategory[]>([]);
  const [publishedArticles, setPublishedArticles] = useState<FirestoreArticle[]>([]);
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  const refreshAppSettings = useCallback(async () => {
    const [loadedSettings, loadedCategories, loadedArticles] = await Promise.all([
      getAppSettings(),
      listCategories(),
      listPublishedArticles(),
    ]);
    setSettings(loadedSettings);
    setCategories(loadedCategories);
    setPublishedArticles(loadedArticles);
    if (loadedSettings.appName) {
      document.title = loadedSettings.appName;
    }
    setSettingsLoaded(true);
  }, []);

  useEffect(() => {
    refreshAppSettings();
  }, [refreshAppSettings]);

  const value = useMemo<AppSettingsContextValue>(
    () => ({
      settings,
      categories,
      publishedArticles,
      settingsLoaded,
      refreshAppSettings,
    }),
    [settings, categories, publishedArticles, settingsLoaded, refreshAppSettings]
  );

  return (
    <AppSettingsContext.Provider value={value}>
      {children}
    </AppSettingsContext.Provider>
  );
}
