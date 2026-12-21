import { useContext } from 'react';
import {
  AppSettingsContext,
  type AppSettingsContextValue,
} from '@/src/contexts/AppSettingsContext';

export function useAppSettings(): AppSettingsContextValue {
  const context = useContext(AppSettingsContext);
  if (!context) {
    throw new Error('useAppSettings harus digunakan di dalam AppSettingsProvider.');
  }
  return context;
}
