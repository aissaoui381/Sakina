import { useMemo } from 'react';

import { darkTheme, greenTheme, type AppColors } from '@/constants/colors';
import { useAppStore } from '@/stores/useAppStore';

export function useTheme(): AppColors {
  const theme = useAppStore((s) => s.theme);
  return useMemo(() => (theme === 'green' ? greenTheme : darkTheme), [theme]);
}
