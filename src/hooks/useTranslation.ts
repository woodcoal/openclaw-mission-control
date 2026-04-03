/**
 * useTranslation Hook
 * 
 * 提供简洁的翻译接口给 React 组件使用
 * 
 * 用法示例：
 * ```tsx
 * const { t, language, setLanguage, languages } = useTranslation();
 * 
 * // 翻译文本
 * <h1>{t('workspace.title')}</h1>
 * 
 * // 带参数的翻译
 * <p>{t('task.assignTo', { name: agentName })}</p>
 * 
 * // 切换语言
 * <select onChange={e => setLanguage(e.target.value as SupportedLanguages)}>
 *   {languages.map(lang => (
 *     <option key={lang.code} value={lang.code}>{lang.nativeName}</option>
 *   ))}
 * </select>
 * ```
 */

'use client';

import { useEffect, useCallback, useState } from 'react';
import { useI18n } from '@/stores/i18n';
import type { SupportedLanguages, LanguageInfo } from '@/i18n';

interface UseTranslationReturn {
  /** 翻译函数 */
  t: (key: string, params?: Record<string, string | number>) => string;
  /** 当前语言代码 */
  language: SupportedLanguages;
  /** 切换语言 */
  setLanguage: (lang: SupportedLanguages) => Promise<void>;
  /** 支持的语言列表 */
  languages: LanguageInfo[];
  /** 是否正在加载 */
  isLoading: boolean;
  /** 获取指定语言的翻译 (不切换当前语言) */
  translate: (key: string, lang: SupportedLanguages, params?: Record<string, string | number>) => string;
}

/**
 * useTranslation Hook
 * 
 * @param autoInit - 是否在挂载时自动初始化语言 (默认 true)
 */
export function useTranslation(autoInit = true): UseTranslationReturn {
  const {
    currentLanguage,
    messages,
    t,
    supportedLanguages,
    isLoading,
    initialize,
    setLanguage: storeSetLanguage,
  } = useI18n();

  // 初始化语言
  useEffect(() => {
    if (autoInit && isLoading && currentLanguage === 'zh' && Object.keys(messages).length === 0) {
      initialize();
    }
  }, [autoInit, isLoading, currentLanguage, messages, initialize]);

  /**
   * 切换语言
   */
  const setLanguage = useCallback(async (lang: SupportedLanguages) => {
    await storeSetLanguage(lang);
  }, [storeSetLanguage]);

  /**
   * 获取指定语言的翻译 (不切换当前语言)
   */
  const translate = useCallback((key: string, lang: SupportedLanguages, params?: Record<string, string | number>): string => {
    // 简单实现：获取嵌套值
    const keys = key.split('.');
    let value: unknown = messages;
    
    for (const k of keys) {
      if (typeof value === 'object' && value !== null && k in value) {
        value = (value as Record<string, unknown>)[k];
      } else {
        return key;
      }
    }
    
    if (typeof value !== 'string') {
      return key;
    }
    
    if (params) {
      return value.replace(/\{\{(\w+)\}\}/g, (_, paramKey) => {
        return params[paramKey]?.toString() ?? `{{${paramKey}}}`;
      });
    }
    
    return value;
  }, [messages]);

  return {
    t,
    language: currentLanguage,
    setLanguage,
    languages: supportedLanguages,
    isLoading,
    translate,
  };
}

/**
 * 带延迟初始化的 useTranslation
 * 用于在组件需要时才初始化
 */
export function useTranslationLazy(): UseTranslationReturn & { isInitialized: boolean } {
  const i18n = useI18n();
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    if (i18n.isLoading && i18n.currentLanguage === 'zh' && Object.keys(i18n.messages).length === 0) {
      i18n.initialize().then(() => setIsInitialized(true));
    } else {
      setIsInitialized(true);
    }
  }, [i18n]);

  return {
    ...useTranslation(false),
    isInitialized,
  };
}
