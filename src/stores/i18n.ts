/**
 * i18n 状态管理 (Zustand Store)
 * 
 * 管理全局语言状态，包括：
 * - 当前语言
 * - 语言包消息
 * - 翻译函数
 * - 支持的语言列表
 */

'use client';

import { create } from 'zustand';
import {
  type SupportedLanguages,
  type LanguageInfo,
  type LocaleMessages,
  type TranslateFunction,
  loadLocale,
  getSupportedLanguages,
  getCurrentLanguage,
  saveLanguage,
  createTranslator,
  DEFAULT_LANGUAGE,
} from '@/i18n';

interface I18nState {
  // 当前语言
  currentLanguage: SupportedLanguages;
  
  // 语言包消息
  messages: LocaleMessages;
  
  // 备用语言包 (用于回退)
  fallbackMessages: LocaleMessages;
  
  // 翻译函数
  t: TranslateFunction;
  
  // 支持的语言列表
  supportedLanguages: LanguageInfo[];
  
  // 加载状态
  isLoading: boolean;
  
  // 初始化语言
  initialize: () => Promise<void>;
  
  // 切换语言
  setLanguage: (lang: SupportedLanguages) => Promise<void>;
}

export const useI18n = create<I18nState>((set, get) => ({
  // 初始状态
  currentLanguage: DEFAULT_LANGUAGE,
  messages: {},
  fallbackMessages: {},
  t: (key: string) => key,
  supportedLanguages: getSupportedLanguages(),
  isLoading: true,

  /**
   * 初始化语言
   * 从 localStorage 或浏览器语言加载用户设置
   */
  initialize: async () => {
    set({ isLoading: true });
    
    try {
      // 获取当前应该使用的语言
      const currentLang = getCurrentLanguage();
      
      // 加载当前语言包
      const messages = await loadLocale(currentLang);
      
      // 加载默认语言包作为备用
      const fallbackMessages = currentLang !== DEFAULT_LANGUAGE 
        ? await loadLocale(DEFAULT_LANGUAGE) 
        : {};
      
      // 创建翻译函数
      const t = createTranslator(messages, fallbackMessages);
      
      set({
        currentLanguage: currentLang,
        messages,
        fallbackMessages,
        t,
        isLoading: false,
      });
    } catch (error) {
      console.error('Failed to initialize i18n:', error);
      set({ isLoading: false });
    }
  },

  /**
   * 切换语言
   */
  setLanguage: async (lang: SupportedLanguages) => {
    const state = get();
    
    // 如果语言没变，不做处理
    if (lang === state.currentLanguage) {
      return;
    }
    
    set({ isLoading: true });
    
    try {
      // 保存用户设置
      saveLanguage(lang);
      
      // 加载新语言包
      const messages = await loadLocale(lang);
      
      // 加载默认语言包作为备用
      const fallbackMessages = lang !== DEFAULT_LANGUAGE 
        ? await loadLocale(DEFAULT_LANGUAGE) 
        : state.fallbackMessages;
      
      // 创建翻译函数
      const t = createTranslator(messages, fallbackMessages);
      
      set({
        currentLanguage: lang,
        messages,
        fallbackMessages,
        t,
        isLoading: false,
      });
      
      // 触发语言变更事件，允许其他组件响应
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('languagechange', { detail: { language: lang } }));
      }
    } catch (error) {
      console.error('Failed to switch language:', error);
      set({ isLoading: false });
    }
  },
}));
