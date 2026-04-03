/**
 * I18nProvider 组件
 * 
 * 在应用启动时初始化国际化功能
 * 需要在客户端渲染
 */

'use client';

import { useEffect } from 'react';
import { useI18n } from '@/stores/i18n';

interface I18nProviderProps {
  children: React.ReactNode;
}

/**
 * I18nProvider 组件
 * 
 * 在挂载时初始化 i18n 状态
 * 确保在应用渲染任何需要翻译的内容之前加载完成
 */
export function I18nProvider({ children }: I18nProviderProps) {
  const { initialize, isLoading } = useI18n();

  useEffect(() => {
    // 只在首次加载时初始化
    if (isLoading) {
      initialize();
    }
  }, [initialize, isLoading]);

  return <>{children}</>;
}
