/**
 * 国际化 (i18n) 模块
 * 
 * 提供多语言支持功能：
 * - 动态加载语言包
 * - 语言检测 (浏览器语言 -> 用户设置)
 * - 支持的语言自动发现
 * 
 * 语言包存放在 src/i18n/locales/ 目录
 * 每个语言包为独立的 .json 文件
 */

export interface LanguageInfo {
  code: string;      // 语言代码，如 'zh', 'en'
  name: string;      // 显示名称，如 '中文', 'English'
  nativeName: string; // 本地名称，如 '中文', 'English'
}

export interface LocaleMessages {
  [key: string]: string | LocaleMessages;
}

export type SupportedLanguages = 'zh' | 'en';

// 语言元数据配置 - 用于显示名称和自动发现支持的语言
const LANGUAGE_META: Record<string, { name: string; nativeName: string }> = {
  zh: { name: 'Chinese', nativeName: '中文' },
  en: { name: 'English', nativeName: 'English' },
};

// 默认语言
export const DEFAULT_LANGUAGE: SupportedLanguages = 'zh';

// 静态语言包注册表 - 编译时确定
// 注意：由于 Next.js 静态分析，需要手动注册
export const REGISTERED_LOCALES: SupportedLanguages[] = ['zh', 'en'];

/**
 * 获取支持的语言列表
 * 动态发现 locales 目录中的语言包
 */
export function getSupportedLanguages(): LanguageInfo[] {
  return REGISTERED_LOCALES.map(code => ({
    code,
    name: LANGUAGE_META[code]?.name || code,
    nativeName: LANGUAGE_META[code]?.nativeName || code,
  }));
}

/**
 * 获取语言显示名称
 */
export function getLanguageName(code: string): string {
  return LANGUAGE_META[code]?.name || code;
}

/**
 * 获取语言本地名称
 */
export function getLanguageNativeName(code: string): string {
  return LANGUAGE_META[code]?.nativeName || code;
}

/**
 * 验证语言代码是否支持
 */
export function isSupportedLanguage(code: string): code is SupportedLanguages {
  return REGISTERED_LOCALES.includes(code as SupportedLanguages);
}

/**
 * 语言包缓存
 */
const localeCache: Map<string, LocaleMessages> = new Map();

/**
 * 加载语言包
 * 使用动态导入避免 SSR 问题
 */
export async function loadLocale(code: string): Promise<LocaleMessages> {
  // 检查缓存
  if (localeCache.has(code)) {
    return localeCache.get(code)!;
  }

  // 验证语言支持
  if (!isSupportedLanguage(code)) {
    console.warn(`Unsupported locale: ${code}, falling back to ${DEFAULT_LANGUAGE}`);
    if (code !== DEFAULT_LANGUAGE) {
      return loadLocale(DEFAULT_LANGUAGE);
    }
    return {};
  }

  try {
    // 动态导入语言包
    const messages = await import(`./locales/${code}.json`);
    localeCache.set(code, messages.default);
    return messages.default;
  } catch (error) {
    console.error(`Failed to load locale: ${code}`, error);
    return {};
  }
}

/**
 * 同步加载语言包 (用于客户端)
 * 需要确保语言包已加载
 */
export function loadLocaleSync(code: string): LocaleMessages {
  if (localeCache.has(code)) {
    return localeCache.get(code)!;
  }
  return {};
}

/**
 * 获取嵌套对象中的值
 */
function getNestedValue(obj: LocaleMessages, path: string): string | undefined {
  const keys = path.split('.');
  let current: LocaleMessages | string = obj;
  
  for (const key of keys) {
    if (typeof current === 'object' && current !== null && key in current) {
      current = current[key];
    } else {
      return undefined;
    }
  }
  
  return typeof current === 'string' ? current : undefined;
}

/**
 * 翻译函数类型
 */
export type TranslateFunction = (key: string, params?: Record<string, string | number>) => string;

/**
 * 创建翻译函数
 */
export function createTranslator(messages: LocaleMessages, fallbackMessages?: LocaleMessages): TranslateFunction {
  return (key: string, params?: Record<string, string | number>): string => {
    // 尝试从主语言包获取
    let value = getNestedValue(messages, key);
    
    // 如果没有，尝试从备用语言包获取
    if (value === undefined && fallbackMessages) {
      value = getNestedValue(fallbackMessages, key);
    }
    
    // 如果还是没有，返回原始 key
    if (value === undefined) {
      console.warn(`Missing translation: ${key}`);
      return key;
    }
    
    // 替换参数
    if (params) {
      return value.replace(/\{\{(\w+)\}\}/g, (_, paramKey) => {
        return params[paramKey]?.toString() ?? `{{${paramKey}}}`;
      });
    }
    
    return value;
  };
}

/**
 * 检测浏览器语言
 */
export function detectBrowserLanguage(): SupportedLanguages {
  if (typeof window === 'undefined') {
    return DEFAULT_LANGUAGE;
  }

  const browserLang = navigator.language.toLowerCase();
  
  // 精确匹配
  if (isSupportedLanguage(browserLang)) {
    return browserLang;
  }
  
  // 前缀匹配 (如 'zh-CN' -> 'zh')
  const prefix = browserLang.split('-')[0];
  if (isSupportedLanguage(prefix)) {
    return prefix;
  }
  
  return DEFAULT_LANGUAGE;
}

/**
 * 获取用户保存的语言设置
 */
export function getSavedLanguage(): SupportedLanguages | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const saved = localStorage.getItem('mission-control-language');
    if (saved && isSupportedLanguage(saved)) {
      return saved;
    }
  } catch {
    // localStorage 不可用
  }
  
  return null;
}

/**
 * 保存用户语言设置
 */
export function saveLanguage(lang: SupportedLanguages): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    localStorage.setItem('mission-control-language', lang);
  } catch {
    // localStorage 不可用
  }
}

/**
 * 获取当前应该使用的语言
 * 优先级：用户设置 > 浏览器语言 > 默认语言
 */
export function getCurrentLanguage(): SupportedLanguages {
  // 1. 优先使用用户保存的设置
  const saved = getSavedLanguage();
  if (saved) {
    return saved;
  }
  
  // 2. 检测浏览器语言
  const browser = detectBrowserLanguage();
  if (browser) {
    return browser;
  }
  
  // 3. 使用默认语言
  return DEFAULT_LANGUAGE;
}
