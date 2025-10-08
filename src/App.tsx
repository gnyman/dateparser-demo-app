import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Calendar, Play, Warning, Check, CircleNotch, Globe, Gear, CaretDown, Code } from '@phosphor-icons/react'
import { useKV } from '@github/spark/hooks'

// Type declaration for Pyodide
declare global {
  interface Window {
    loadPyodide: () => Promise<any>
  }
}

interface ParseResult {
  success: boolean
  parsed_date?: string
  formatted_outputs?: {
    iso: string
    human: string
    timestamp: number
  }
  error?: string
  debug_info?: string
  locale_used?: string
  language_used?: string
  date_order_used?: string
}

interface AdvancedSettings {
  dateOrder: string
  strictParsing: boolean
  skipTokens: string[]
  dateDetection: number // 0.0 to 1.0
  preferDayOfMonth: 'first' | 'last' | 'current'
  preferDateFrom: 'past' | 'future' | 'current_period'
  returnTimezoneAware: boolean
  timezone: string
  toTimezone: string
  skipTokensInput: string // For UI input
}

// Common timezone options for quick selection
const COMMON_TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver', 
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Europe/Rome',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Asia/Kolkata',
  'Australia/Sydney',
  'Pacific/Honolulu'
]

// Extended locale configurations with their display names and date order
const LOCALE_OPTIONS = [
  // English variants
  { code: 'en-US', name: 'English (US)', dateOrder: 'MDY', example: '02/03/2024 = Feb 3rd' },
  { code: 'en-GB', name: 'English (UK)', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'en-AU', name: 'English (Australia)', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'en-CA', name: 'English (Canada)', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'en-NZ', name: 'English (New Zealand)', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'en-ZA', name: 'English (South Africa)', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  
  // European languages
  { code: 'de-DE', name: 'German (Germany)', dateOrder: 'DMY', example: '02.03.2024 = Mar 2nd' },
  { code: 'de-AT', name: 'German (Austria)', dateOrder: 'DMY', example: '02.03.2024 = Mar 2nd' },
  { code: 'de-CH', name: 'German (Switzerland)', dateOrder: 'DMY', example: '02.03.2024 = Mar 2nd' },
  { code: 'fr-FR', name: 'French (France)', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'fr-CA', name: 'French (Canada)', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'fr-BE', name: 'French (Belgium)', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'fr-CH', name: 'French (Switzerland)', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'es-ES', name: 'Spanish (Spain)', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'es-MX', name: 'Spanish (Mexico)', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'es-AR', name: 'Spanish (Argentina)', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'es-CO', name: 'Spanish (Colombia)', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'it-IT', name: 'Italian (Italy)', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'it-CH', name: 'Italian (Switzerland)', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'pt-PT', name: 'Portuguese (Portugal)', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'pt-BR', name: 'Portuguese (Brazil)', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'nl-NL', name: 'Dutch (Netherlands)', dateOrder: 'DMY', example: '02-03-2024 = Mar 2nd' },
  { code: 'nl-BE', name: 'Dutch (Belgium)', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'sv-SE', name: 'Swedish', dateOrder: 'YMD', example: '2024-03-02 = Mar 2nd' },
  { code: 'no-NO', name: 'Norwegian', dateOrder: 'DMY', example: '02.03.2024 = Mar 2nd' },
  { code: 'da-DK', name: 'Danish', dateOrder: 'DMY', example: '02-03-2024 = Mar 2nd' },
  { code: 'fi-FI', name: 'Finnish', dateOrder: 'DMY', example: '2.3.2024 = Mar 2nd' },
  { code: 'pl-PL', name: 'Polish', dateOrder: 'DMY', example: '02.03.2024 = Mar 2nd' },
  { code: 'cs-CZ', name: 'Czech', dateOrder: 'DMY', example: '2.3.2024 = Mar 2nd' },
  { code: 'sk-SK', name: 'Slovak', dateOrder: 'DMY', example: '2.3.2024 = Mar 2nd' },
  { code: 'hu-HU', name: 'Hungarian', dateOrder: 'YMD', example: '2024.03.02 = Mar 2nd' },
  { code: 'ro-RO', name: 'Romanian', dateOrder: 'DMY', example: '02.03.2024 = Mar 2nd' },
  { code: 'bg-BG', name: 'Bulgarian', dateOrder: 'DMY', example: '2.03.2024 = Mar 2nd' },
  { code: 'hr-HR', name: 'Croatian', dateOrder: 'DMY', example: '2.3.2024 = Mar 2nd' },
  { code: 'sl-SI', name: 'Slovenian', dateOrder: 'DMY', example: '2.3.2024 = Mar 2nd' },
  { code: 'et-EE', name: 'Estonian', dateOrder: 'DMY', example: '2.03.2024 = Mar 2nd' },
  { code: 'lv-LV', name: 'Latvian', dateOrder: 'DMY', example: '02.03.2024 = Mar 2nd' },
  { code: 'lt-LT', name: 'Lithuanian', dateOrder: 'YMD', example: '2024-03-02 = Mar 2nd' },
  { code: 'el-GR', name: 'Greek', dateOrder: 'DMY', example: '2/3/2024 = Mar 2nd' },
  
  // Asian languages
  { code: 'ja-JP', name: 'Japanese', dateOrder: 'YMD', example: '2024/03/02 = Mar 2nd' },
  { code: 'ko-KR', name: 'Korean', dateOrder: 'YMD', example: '2024.03.02 = Mar 2nd' },
  { code: 'zh-CN', name: 'Chinese (Simplified)', dateOrder: 'YMD', example: '2024/03/02 = Mar 2nd' },
  { code: 'zh-TW', name: 'Chinese (Traditional)', dateOrder: 'YMD', example: '2024/03/02 = Mar 2nd' },
  { code: 'zh-HK', name: 'Chinese (Hong Kong)', dateOrder: 'YMD', example: '2024/03/02 = Mar 2nd' },
  { code: 'th-TH', name: 'Thai', dateOrder: 'DMY', example: '2/3/2024 = Mar 2nd' },
  { code: 'vi-VN', name: 'Vietnamese', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'id-ID', name: 'Indonesian', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'ms-MY', name: 'Malay (Malaysia)', dateOrder: 'DMY', example: '2/3/2024 = Mar 2nd' },
  { code: 'tl-PH', name: 'Filipino', dateOrder: 'MDY', example: '02/03/2024 = Feb 3rd' },
  { code: 'hi-IN', name: 'Hindi', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'bn-BD', name: 'Bengali (Bangladesh)', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'ta-IN', name: 'Tamil', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'te-IN', name: 'Telugu', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'ml-IN', name: 'Malayalam', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'kn-IN', name: 'Kannada', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'gu-IN', name: 'Gujarati', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'pa-IN', name: 'Punjabi', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'ur-PK', name: 'Urdu', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  
  // Middle Eastern and African languages  
  { code: 'ar-SA', name: 'Arabic (Saudi Arabia)', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'ar-EG', name: 'Arabic (Egypt)', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'ar-AE', name: 'Arabic (UAE)', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'he-IL', name: 'Hebrew', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'fa-IR', name: 'Persian (Farsi)', dateOrder: 'YMD', example: '1403/12/12 = Mar 2nd' },
  { code: 'tr-TR', name: 'Turkish', dateOrder: 'DMY', example: '02.03.2024 = Mar 2nd' },
  { code: 'sw-KE', name: 'Swahili (Kenya)', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'am-ET', name: 'Amharic', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  
  // Russian and Eastern European
  { code: 'ru-RU', name: 'Russian', dateOrder: 'DMY', example: '02.03.2024 = Mar 2nd' },
  { code: 'uk-UA', name: 'Ukrainian', dateOrder: 'DMY', example: '02.03.2024 = Mar 2nd' },
  { code: 'be-BY', name: 'Belarusian', dateOrder: 'DMY', example: '02.03.2024 = Mar 2nd' },
  { code: 'kk-KZ', name: 'Kazakh', dateOrder: 'DMY', example: '02.03.2024 = Mar 2nd' },
  { code: 'ky-KG', name: 'Kyrgyz', dateOrder: 'DMY', example: '02.03.2024 = Mar 2nd' },
  { code: 'uz-UZ', name: 'Uzbek', dateOrder: 'DMY', example: '02.03.2024 = Mar 2nd' },
  
  // Additional locales
  { code: 'is-IS', name: 'Icelandic', dateOrder: 'DMY', example: '2.3.2024 = Mar 2nd' },
  { code: 'mt-MT', name: 'Maltese', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'eu-ES', name: 'Basque', dateOrder: 'YMD', example: '2024/03/02 = Mar 2nd' },
  { code: 'ca-ES', name: 'Catalan', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'gl-ES', name: 'Galician', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'cy-GB', name: 'Welsh', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'ga-IE', name: 'Irish', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'gd-GB', name: 'Scottish Gaelic', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' }
]

// Detect browser locale and find best match
const detectBrowserLocale = (): string => {
  const browserLocale = navigator.language || 'en-US'
  const match = LOCALE_OPTIONS.find(locale => locale.code === browserLocale)
  if (match) return browserLocale
  
  // Try language only (e.g., 'en' from 'en-CA')
  const langOnly = browserLocale.split('-')[0]
  const langMatch = LOCALE_OPTIONS.find(locale => locale.code.startsWith(langOnly))
  return langMatch?.code || 'en-US'
}

// Locale-specific example dates
const LOCALE_EXAMPLES = {
  'en-US': ["tomorrow", "in two weeks", "December 25th", "3 days ago", "yesterday", "next month", "in 2 hours", "02/03/2024"],
  'en-GB': ["tomorrow", "in two weeks", "25th December", "3 days ago", "yesterday", "next month", "in 2 hours", "02/03/2024"],
  'de-DE': ["morgen", "in zwei Wochen", "25. Dezember", "vor 3 Tagen", "gestern", "nächster Monat", "in 2 Stunden", "02.03.2024"],
  'fr-FR': ["demain", "dans deux semaines", "25 décembre", "il y a 3 jours", "hier", "le mois prochain", "dans 2 heures", "02/03/2024"],
  'es-ES': ["mañana", "en dos semanas", "25 de diciembre", "hace 3 días", "ayer", "el próximo mes", "en 2 horas", "02/03/2024"],
  'it-IT': ["domani", "tra due settimane", "25 dicembre", "3 giorni fa", "ieri", "il prossimo mese", "tra 2 ore", "02/03/2024"],
  'pt-PT': ["amanhã", "em duas semanas", "25 de dezembro", "há 3 dias", "ontem", "próximo mês", "em 2 horas", "02/03/2024"],
  'nl-NL': ["morgen", "over twee weken", "25 december", "3 dagen geleden", "gisteren", "volgende maand", "over 2 uur", "02-03-2024"],
  'sv-SE': ["imorgon", "om två veckor", "25 december", "för 3 dagar sedan", "igår", "nästa månad", "om 2 timmar", "2024-03-02"],
  'no-NO': ["i morgen", "om to uker", "25. desember", "for 3 dager siden", "i går", "neste måned", "om 2 timer", "02.03.2024"],
  'da-DK': ["i morgen", "om to uger", "25. december", "for 3 dage siden", "i går", "næste måned", "om 2 timer", "02-03-2024"],
  'fi-FI': ["huomenna", "kahden viikon kuluttua", "25. joulukuuta", "3 päivää sitten", "eilen", "ensi kuussa", "2 tunnin kuluttua", "2.3.2024"],
  'pl-PL': ["jutro", "za dwa tygodnie", "25 grudnia", "3 dni temu", "wczoraj", "w przyszłym miesiącu", "za 2 godziny", "02.03.2024"],
  'ru-RU': ["завтра", "через две недели", "25 декабря", "3 дня назад", "вчера", "в следующем месяце", "через 2 часа", "02.03.2024"],
  'ja-JP': ["明日", "2週間後", "12月25日", "3日前", "昨日", "来月", "2時間後", "2024/03/02"],
  'ko-KR': ["내일", "2주 후", "12월 25일", "3일 전", "어제", "다음 달", "2시간 후", "2024.03.02"],
  'zh-CN': ["明天", "两周后", "12月25日", "3天前", "昨天", "下个月", "2小时后", "2024/03/02"],
  'ar-SA': ["غدا", "في أسبوعين", "25 ديسمبر", "منذ 3 أيام", "أمس", "الشهر القادم", "في ساعتين", "02/03/2024"],
  'he-IL': ["מחר", "בעוד שבועיים", "25 בדצמבר", "לפני 3 ימים", "אתמול", "החודש הבא", "בעוד שעתיים", "02/03/2024"],
  'th-TH': ["พรุ่งนี้", "ในสองสัปดาห์", "25 ธันวาคม", "3 วันที่แล้ว", "เมื่อวาน", "เดือนหน้า", "ในอีก 2 ชั่วโมง", "2/3/2024"],
  'hi-IN': ["कल", "दो सप्ताह में", "25 दिसंबर", "3 दिन पहले", "कल", "अगले महीने", "2 घंटे में", "02/03/2024"],
  'tr-TR': ["yarın", "iki hafta sonra", "25 Aralık", "3 gün önce", "dün", "gelecek ay", "2 saat sonra", "02.03.2024"]
}

const DEFAULT_EXAMPLES = ["tomorrow", "in two weeks", "December 25th", "3 days ago", "yesterday", "next month", "in 2 hours", "02/03/2024"]

function App() {
  const [pyodide, setPyodide] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [loadingError, setLoadingError] = useState<string | null>(null)
  const [loadStartTime, setLoadStartTime] = useState<number>(Date.now())
  const [loadTime, setLoadTime] = useState<number | null>(null)
  const [loadingPhase, setLoadingPhase] = useState<string>('Initializing Python environment...')
  const [showApology, setShowApology] = useState(false)
  const [input, setInput] = useState('')
  const [parsing, setParsing] = useState(false)
  const [result, setResult] = useState<ParseResult | null>(null)
  const [selectedLocale, setSelectedLocale] = useKV<string>("selected-locale", detectBrowserLocale())
  const [showAdvancedOptions, setShowAdvancedOptions] = useKV<boolean>("show-advanced-options", false)
  const [showDebugInfo, setShowDebugInfo] = useState(false)
  
  // Get browser timezone
  const getBrowserTimezone = () => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone
    } catch {
      return 'UTC'
    }
  }
  
  const [advancedSettings, setAdvancedSettings] = useKV<AdvancedSettings>("advanced-settings", {
    dateOrder: 'auto',
    strictParsing: false,
    skipTokens: [],
    dateDetection: 0.5,
    preferDayOfMonth: 'first',
    preferDateFrom: 'future',
    returnTimezoneAware: true,
    timezone: getBrowserTimezone(),
    toTimezone: getBrowserTimezone(),
    skipTokensInput: ''
  })
  
  const pyodideRef = useRef<any>(null)
  const apologyTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    setLoadStartTime(Date.now())
    initializePyodide()
    
    // Set up apology timeout
    apologyTimeoutRef.current = setTimeout(() => {
      setShowApology(true)
    }, 1000)
    
    return () => {
      if (apologyTimeoutRef.current) {
        clearTimeout(apologyTimeoutRef.current)
      }
    }
  }, [])

  const initializePyodide = async () => {
    try {
      setLoading(true)
      setLoadingError(null)
      setLoadingPhase('Loading Python environment...')
      
      // @ts-ignore - Dynamic import for Pyodide
      const pyodideModule = await import("https://cdn.jsdelivr.net/pyodide/v0.28.3/full/pyodide.mjs")
      setLoadingPhase('Initializing Python interpreter...')
      const pyodideInstance = await pyodideModule.loadPyodide()
      
      setLoadingPhase('Loading core Python packages...')
      await pyodideInstance.loadPackage(["micropip", "regex"])
      
      setLoadingPhase('Installing dateparser and timezone libraries...')
      await pyodideInstance.runPythonAsync(`
import micropip
await micropip.install(["dateparser==1.2.0", "pytz"])
`)

      setLoadingPhase('Setting up parsing functions...')
      await pyodideInstance.runPythonAsync(`
import dateparser
from datetime import datetime
import json
import pytz

def parse_date_input(input_text, locale_code='en-US', settings_dict=None):
    try:
        if not input_text or not input_text.strip():
            return {
                "success": False,
                "error": "Please enter a date to parse",
                "debug_info": "Input was empty or whitespace only",
                "locale_used": locale_code
            }
        
        # Default settings - use correct dateparser setting names
        settings = {
            'PREFER_DAY_OF_MONTH': 'first',
            'PREFER_DATES_FROM': 'future',
            'RETURN_AS_TIMEZONE_AWARE': True
        }
        
        # Override with provided settings, mapping to correct names
        if settings_dict:
            if settings_dict.get('prefer_day_of_month'):
                settings['PREFER_DAY_OF_MONTH'] = settings_dict['prefer_day_of_month']
            if settings_dict.get('prefer_dates_from'):
                settings['PREFER_DATES_FROM'] = settings_dict['prefer_dates_from']
            if settings_dict.get('return_as_timezone_aware') is not None:
                settings['RETURN_AS_TIMEZONE_AWARE'] = settings_dict['return_as_timezone_aware']
            if settings_dict.get('strict_parsing') is not None:
                settings['STRICT_PARSING'] = settings_dict['strict_parsing']
            if settings_dict.get('skip_tokens'):
                settings['SKIP_TOKENS'] = settings_dict['skip_tokens']
            if settings_dict.get('timezone'):
                settings['TIMEZONE'] = settings_dict['timezone']
            if settings_dict.get('to_timezone'):
                settings['TO_TIMEZONE'] = settings_dict['to_timezone']
        
        # Set date order based on locale or override - use correct setting name
        date_order = None
        if settings_dict and settings_dict.get('dateOrder') and settings_dict.get('dateOrder') != 'auto':
            date_order = settings_dict['dateOrder']
        elif locale_code in ['en-US', 'tl-PH']:
            date_order = 'MDY'
        elif locale_code in ['ja-JP', 'ko-KR', 'zh-CN', 'zh-TW', 'zh-HK', 'sv-SE', 'hu-HU', 'lt-LT', 'fa-IR', 'eu-ES']:
            date_order = 'YMD'
        else:  # Most other locales use DMY
            date_order = 'DMY'
        
        # Only set date order if we have one
        if date_order:
            settings['DATE_ORDER'] = date_order
        
        # Get language code for dateparser
        language_code = locale_code.split('-')[0]
        
        # Parse with locale-specific settings
        parsed = dateparser.parse(input_text.strip(), settings=settings, languages=[language_code])
        
        if parsed is None:
            # More detailed error message
            locale_name = {
                'en': 'English', 'de': 'German', 'fr': 'French', 'es': 'Spanish', 'it': 'Italian',
                'pt': 'Portuguese', 'nl': 'Dutch', 'sv': 'Swedish', 'no': 'Norwegian', 'da': 'Danish',
                'fi': 'Finnish', 'pl': 'Polish', 'ru': 'Russian', 'ja': 'Japanese', 'ko': 'Korean',
                'zh': 'Chinese', 'ar': 'Arabic', 'he': 'Hebrew', 'th': 'Thai', 'hi': 'Hindi',
                'tr': 'Turkish', 'cs': 'Czech', 'sk': 'Slovak', 'hu': 'Hungarian', 'ro': 'Romanian',
                'bg': 'Bulgarian', 'hr': 'Croatian', 'sl': 'Slovenian', 'et': 'Estonian', 'lv': 'Latvian',
                'lt': 'Lithuanian', 'el': 'Greek', 'vi': 'Vietnamese', 'id': 'Indonesian', 'ms': 'Malay',
                'tl': 'Filipino', 'bn': 'Bengali', 'ta': 'Tamil', 'te': 'Telugu', 'ml': 'Malayalam',
                'kn': 'Kannada', 'gu': 'Gujarati', 'pa': 'Punjabi', 'ur': 'Urdu', 'fa': 'Persian',
                'sw': 'Swahili', 'am': 'Amharic', 'uk': 'Ukrainian', 'be': 'Belarusian', 'kk': 'Kazakh',
                'ky': 'Kyrgyz', 'uz': 'Uzbek', 'is': 'Icelandic', 'mt': 'Maltese', 'eu': 'Basque',
                'ca': 'Catalan', 'gl': 'Galician', 'cy': 'Welsh', 'ga': 'Irish', 'gd': 'Scottish Gaelic'
            }.get(language_code, language_code.upper())
            
            return {
                "success": False,
                "error": f"Could not parse '{input_text}' using {locale_name} locale ({locale_code}) with {date_order or 'default'} date format. Try natural language phrases in {locale_name} or explicit date formats.",
                "debug_info": f"dateparser.parse() returned None for input: '{input_text}' with locale {locale_code}, language {language_code}, and date order {date_order}. Settings used: {settings}",
                "locale_used": locale_code,
                "language_used": language_code,
                "date_order_used": date_order
            }
        
        # Get timezone information
        timezone_name = 'UTC'
        if parsed.tzinfo:
            try:
                timezone_name = str(parsed.tzinfo)
                if hasattr(parsed.tzinfo, 'zone'):
                    timezone_name = parsed.tzinfo.zone
            except:
                timezone_name = str(parsed.tzinfo)
        
        # Format the date in multiple ways
        iso_format = parsed.isoformat()
        
        # Use 24-hour format for locales that prefer it, 12-hour for others
        use_24h = locale_code in ['de-DE', 'de-AT', 'de-CH', 'fr-FR', 'fr-CA', 'fr-BE', 'fr-CH', 
                                  'es-ES', 'es-MX', 'es-AR', 'es-CO', 'it-IT', 'it-CH', 'pt-PT', 'pt-BR',
                                  'nl-NL', 'nl-BE', 'sv-SE', 'no-NO', 'da-DK', 'fi-FI', 'pl-PL', 
                                  'cs-CZ', 'sk-SK', 'hu-HU', 'ro-RO', 'bg-BG', 'hr-HR', 'sl-SI',
                                  'et-EE', 'lv-LV', 'lt-LT', 'el-GR', 'ru-RU', 'uk-UA', 'be-BY',
                                  'kk-KZ', 'ky-KG', 'uz-UZ', 'is-IS', 'mt-MT', 'eu-ES', 'ca-ES',
                                  'gl-ES', 'cy-GB', 'ga-IE', 'gd-GB', 'tr-TR', 'fa-IR']
        
        if use_24h:
            human_format = parsed.strftime("%A, %B %d, %Y at %H:%M")
        else:
            human_format = parsed.strftime("%A, %B %d, %Y at %I:%M %p")
        
        # Add timezone info to human format
        if parsed.tzinfo:
            human_format += f" ({timezone_name})"
        
        timestamp = int(parsed.timestamp())
        
        return {
            "success": True,
            "parsed_date": str(parsed),
            "formatted_outputs": {
                "iso": iso_format,
                "human": human_format,
                "timestamp": timestamp
            },
            "locale_used": locale_code,
            "language_used": language_code,
            "date_order_used": date_order,
            "timezone_used": timezone_name,
            "debug_info": f"dateparser.parse('{input_text.strip()}', settings={settings}, languages=['{language_code}'])"
        }
        
    except Exception as e:
        return {
            "success": False,
            "error": f"Parsing error: {str(e)}",
            "debug_info": f"Exception occurred: {type(e).__name__}: {str(e)}",
            "locale_used": locale_code
        }
`)
      
      pyodideRef.current = pyodideInstance
      setPyodide(pyodideInstance)
      
      const endTime = Date.now()
      const totalLoadTime = (endTime - loadStartTime) / 1000
      setLoadTime(totalLoadTime)
      
      if (apologyTimeoutRef.current) {
        clearTimeout(apologyTimeoutRef.current)
      }
      
      setLoading(false)
    } catch (error) {
      console.error('Failed to initialize Pyodide:', error)
      setLoadingError(`Failed to load Python environment: ${error}`)
      if (apologyTimeoutRef.current) {
        clearTimeout(apologyTimeoutRef.current)
      }
      setLoading(false)
    }
  }

  const parseDate = async (inputText: string) => {
    if (!pyodideRef.current || !inputText.trim()) return
    
    setParsing(true)
    setResult(null)
    
    try {
      // Convert advanced settings to Python format
      const settings = advancedSettings || {
        dateOrder: 'auto',
        strictParsing: false,
        skipTokens: [],
        dateDetection: 0.5,
        preferDayOfMonth: 'first',
        preferDateFrom: 'future',
        returnTimezoneAware: true,
        timezone: getBrowserTimezone(),
        toTimezone: getBrowserTimezone(),
        skipTokensInput: ''
      }
      
      const settingsForPython = {
        dateOrder: settings.dateOrder === 'auto' ? 'auto' : settings.dateOrder,
        prefer_day_of_month: settings.preferDayOfMonth,
        prefer_dates_from: settings.preferDateFrom,
        return_as_timezone_aware: settings.returnTimezoneAware,
        strict_parsing: settings.strictParsing,
        skip_tokens: settings.skipTokens,
        timezone: settings.timezone,
        to_timezone: settings.toTimezone
      }
      
      // Convert JavaScript values to Python-compatible format
      pyodideRef.current.globals.set('input_text', inputText)
      pyodideRef.current.globals.set('locale_code', selectedLocale)
      pyodideRef.current.globals.set('settings_dict', pyodideRef.current.toPy(settingsForPython))
      
      const pythonResult = pyodideRef.current.runPython(`parse_date_input(input_text, locale_code, settings_dict)`)
      const result = pythonResult.toJs({ dict_converter: Object.fromEntries })
      
      setResult(result)
    } catch (error) {
      setResult({
        success: false,
        error: 'Unexpected error occurred during parsing',
        debug_info: `JavaScript error: ${error}`,
        locale_used: selectedLocale
      })
    } finally {
      setParsing(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    parseDate(input)
  }

  const handleExampleClick = (example: string) => {
    setInput(example)
    parseDate(example)
  }

  const handleLocaleChange = (newLocale: string) => {
    setSelectedLocale(newLocale)
    // Re-parse current input if there is one
    if (input.trim()) {
      parseDate(input)
    }
  }

  const updateAdvancedSetting = <K extends keyof AdvancedSettings>(key: K, value: AdvancedSettings[K]) => {
    setAdvancedSettings(current => {
      const currentSettings = current || {
        dateOrder: 'auto',
        strictParsing: false,
        skipTokens: [],
        dateDetection: 0.5,
        preferDayOfMonth: 'first',
        preferDateFrom: 'future',
        returnTimezoneAware: true,
        timezone: getBrowserTimezone(),
        toTimezone: getBrowserTimezone(),
        skipTokensInput: ''
      }
      
      const updated = { ...currentSettings, [key]: value }
      
      if (key === 'skipTokensInput') {
        // Parse comma-separated tokens
        updated.skipTokens = value.toString().split(',').map(s => s.trim()).filter(s => s.length > 0)
      }
      
      // Auto-reparse when settings change if we have input
      setTimeout(() => {
        if (input.trim()) {
          parseDate(input)
        }
      }, 100) // Small delay to ensure state updates
      
      return updated
    })
  }

  const currentLocaleInfo = LOCALE_OPTIONS.find(locale => locale.code === selectedLocale)
  const currentExamples = LOCALE_EXAMPLES[selectedLocale as keyof typeof LOCALE_EXAMPLES] || DEFAULT_EXAMPLES

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center space-y-4">
              <CircleNotch size={32} className="text-primary animate-spin" />
              <div className="text-center">
                <h3 className="font-semibold">Loading Python in Browser</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {loadingPhase}
                </p>
                {showApology && (
                  <div className="mt-3 p-3 bg-muted rounded-lg">
                    <p className="text-xs text-muted-foreground">
                      Sorry for the wait! We're running a full Python environment in your browser with the dateparser library. 
                      This includes downloading ~15MB of Python runtime and dependencies. Future visits will be much faster thanks to caching.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (loadingError) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <Alert>
              <Warning size={16} />
              <AlertDescription>
                {loadingError}
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="mt-3 w-full"
                  onClick={initializePyodide}
                >
                  Try Again
                </Button>
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold tracking-tight flex items-center justify-center gap-3">
            <Calendar size={32} className="text-primary" />
            Date Parser Demo
          </h1>
          <p className="text-muted-foreground mt-2 text-lg">
            Parse natural language dates using Python's dateparser library
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-3">
          {/* Left column - Input and Results (mobile: full width, desktop: 2/3) */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">Enter a Date</CardTitle>
                <CardDescription>
                  Type any natural language date expression
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="flex gap-2">
                    <Input
                      id="date-input"
                      placeholder="e.g., tomorrow, in 2 weeks, 02/03/2024..."
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      className="text-base"
                    />
                    <Button type="submit" disabled={parsing || !input.trim()}>
                      {parsing ? <CircleNotch size={16} className="animate-spin" /> : <Play size={16} />}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Results Section */}
            {result && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-xl flex items-center gap-2">
                    {result.success ? (
                      <>
                        <Check size={20} className="text-accent" />
                        Parsed Result
                      </>
                    ) : (
                      <>
                        <Warning size={20} className="text-destructive" />
                        Parse Error
                      </>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {result.success && result.formatted_outputs ? (
                    <div className="space-y-4">
                      {result.locale_used && (
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Globe size={12} />
                          Parsed using {LOCALE_OPTIONS.find(l => l.code === result.locale_used)?.name || result.locale_used} locale
                          {result.date_order_used && (
                            <span className="ml-1">({result.date_order_used} format)</span>
                          )}
                          {(result as any).timezone_used && (
                            <span className="ml-1">• Timezone: {(result as any).timezone_used}</span>
                          )}
                        </div>
                      )}
                      
                      <div>
                        <h4 className="font-semibold text-sm text-muted-foreground mb-2">HUMAN READABLE</h4>
                        <p className="text-lg font-medium">{result.formatted_outputs.human}</p>
                      </div>
                      
                      <Separator />
                      
                      <div className="grid gap-3">
                        <div>
                          <h4 className="font-semibold text-sm text-muted-foreground mb-1">ISO FORMAT</h4>
                          <code className="text-sm bg-muted px-2 py-1 rounded font-mono">
                            {result.formatted_outputs.iso}
                          </code>
                        </div>
                        
                        <div>
                          <h4 className="font-semibold text-sm text-muted-foreground mb-1">UNIX TIMESTAMP</h4>
                          <code className="text-sm bg-muted px-2 py-1 rounded font-mono">
                            {result.formatted_outputs.timestamp}
                          </code>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {result.locale_used && (
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Globe size={12} />
                          Attempted parsing using {LOCALE_OPTIONS.find(l => l.code === result.locale_used)?.name || result.locale_used} locale
                          {result.language_used && (
                            <span className="ml-1">({result.language_used} language</span>
                          )}
                          {result.date_order_used && (
                            <span>{result.language_used ? ', ' : '('}{result.date_order_used} format)</span>
                          )}
                        </div>
                      )}
                      
                      <Alert>
                        <Warning size={16} />
                        <AlertDescription>
                          {result.error}
                        </AlertDescription>
                      </Alert>
                    </div>
                  )}

                  {/* Debug Section - Collapsible */}
                  <Collapsible open={showDebugInfo} onOpenChange={setShowDebugInfo}>
                    <Separator />
                    <CollapsibleTrigger asChild>
                      <Button variant="ghost" className="w-full justify-between p-0 h-auto font-normal">
                        <h4 className="font-semibold text-sm text-muted-foreground flex items-center gap-2">
                          <Code size={14} />
                          PYTHON CODE
                        </h4>
                        <CaretDown size={16} className={`transition-transform ${showDebugInfo ? 'rotate-180' : ''}`} />
                      </Button>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="space-y-3 mt-3">
                      <div className="bg-muted p-3 rounded-lg">
                        <code className="text-xs font-mono text-foreground block mb-2">
                          {result.debug_info || 'No debug info available'}
                        </code>
                        <div className="text-xs text-muted-foreground">
                          <p className="mb-1"><strong>Locale:</strong> {result.locale_used}</p>
                          <p className="mb-1"><strong>Language:</strong> {result.language_used}</p>
                          <p className="mb-1"><strong>Date Order:</strong> {result.date_order_used}</p>
                          {(result as any).timezone_used && (
                            <p className="mb-1"><strong>Timezone:</strong> {(result as any).timezone_used}</p>
                          )}
                          {advancedSettings && (
                            <div className="mt-2 pt-2 border-t border-border">
                              <p className="font-medium mb-1">Settings:</p>
                              <pre className="text-xs overflow-auto">
{JSON.stringify({
  strictParsing: advancedSettings.strictParsing,
  preferDayOfMonth: advancedSettings.preferDayOfMonth,
  preferDateFrom: advancedSettings.preferDateFrom,
  returnTimezoneAware: advancedSettings.returnTimezoneAware,
  timezone: advancedSettings.timezone,
  toTimezone: advancedSettings.toTimezone,
  skipTokens: advancedSettings.skipTokens,
  dateOrder: advancedSettings.dateOrder
}, null, 2)}
                              </pre>
                            </div>
                          )}
                        </div>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="mt-2"
                          onClick={() => {
                            const codeText = result.debug_info + '\n\n# Settings:\n' + JSON.stringify({
                              locale: result.locale_used,
                              language: result.language_used,
                              dateOrder: result.date_order_used,
                              timezone: (result as any).timezone_used,
                              settings: advancedSettings
                            }, null, 2)
                            navigator.clipboard.writeText(codeText)
                          }}
                        >
                          Copy Code
                        </Button>
                      </div>
                    </CollapsibleContent>
                  </Collapsible>
                </CardContent>
              </Card>
            )}

            {parsing && (
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center space-x-3">
                    <CircleNotch size={20} className="text-primary animate-spin" />
                    <span className="text-sm text-muted-foreground">Parsing date...</span>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right column - Examples and Options (mobile: full width after results, desktop: 1/3) */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Examples</CardTitle>
                <CardDescription>
                  Click any example to try it out
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {currentExamples.map((example) => (
                    <Badge
                      key={example}
                      variant="secondary"
                      className="cursor-pointer hover:bg-accent hover:text-accent-foreground transition-colors"
                      onClick={() => handleExampleClick(example)}
                    >
                      {example}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Collapsible open={showAdvancedOptions} onOpenChange={setShowAdvancedOptions}>
              <Card>
                <CollapsibleTrigger asChild>
                  <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Gear size={18} />
                      Advanced Options
                      <CaretDown size={16} className={`ml-auto transition-transform ${showAdvancedOptions ? 'rotate-180' : ''}`} />
                    </CardTitle>
                    <CardDescription>
                      Configure parsing behavior and locale settings
                    </CardDescription>
                  </CardHeader>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <CardContent className="space-y-6">
                    <div className="space-y-3">
                      <Label htmlFor="locale-select" className="text-sm font-medium flex items-center gap-2">
                        <Globe size={16} />
                        Locale & Date Format
                      </Label>
                      <Select value={selectedLocale} onValueChange={handleLocaleChange}>
                        <SelectTrigger id="locale-select">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="max-h-60">
                          {LOCALE_OPTIONS.map((locale) => (
                            <SelectItem key={locale.code} value={locale.code}>
                              {locale.name} ({locale.dateOrder})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {currentLocaleInfo && (
                        <p className="text-xs text-muted-foreground">
                          <strong>Format:</strong> {currentLocaleInfo.example}
                        </p>
                      )}
                    </div>

                    <Separator />

                    <div className="grid gap-4 sm:grid-cols-1">
                      <div className="space-y-3">
                        <Label htmlFor="date-order-select" className="text-sm font-medium">
                          Date Order Override
                        </Label>
                        <Select 
                          value={advancedSettings?.dateOrder || 'auto'} 
                          onValueChange={(value) => updateAdvancedSetting('dateOrder', value)}
                        >
                          <SelectTrigger id="date-order-select">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="auto">Auto (from locale)</SelectItem>
                            <SelectItem value="DMY">DMY (Day/Month/Year)</SelectItem>
                            <SelectItem value="MDY">MDY (Month/Day/Year)</SelectItem>
                            <SelectItem value="YMD">YMD (Year/Month/Day)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-3">
                        <Label htmlFor="prefer-day-select" className="text-sm font-medium">
                          Prefer Day of Month
                        </Label>
                        <Select 
                          value={advancedSettings?.preferDayOfMonth || 'first'} 
                          onValueChange={(value: 'first' | 'last' | 'current') => updateAdvancedSetting('preferDayOfMonth', value)}
                        >
                          <SelectTrigger id="prefer-day-select">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="first">First</SelectItem>
                            <SelectItem value="last">Last</SelectItem>
                            <SelectItem value="current">Current</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-3">
                        <Label htmlFor="prefer-date-from-select" className="text-sm font-medium">
                          Prefer Dates From
                        </Label>
                        <Select 
                          value={advancedSettings?.preferDateFrom || 'future'} 
                          onValueChange={(value: 'past' | 'future' | 'current_period') => updateAdvancedSetting('preferDateFrom', value)}
                        >
                          <SelectTrigger id="prefer-date-from-select">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="future">Future</SelectItem>
                            <SelectItem value="past">Past</SelectItem>
                            <SelectItem value="current_period">Current Period</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-3">
                        <Label htmlFor="date-detection-slider" className="text-sm font-medium">
                          Date Detection Threshold: {((advancedSettings?.dateDetection || 0.5) * 100).toFixed(0)}%
                        </Label>
                        <Slider
                          id="date-detection-slider"
                          min={0}
                          max={1}
                          step={0.1}
                          value={[advancedSettings?.dateDetection || 0.5]}
                          onValueChange={(value) => updateAdvancedSetting('dateDetection', value[0])}
                          className="w-full"
                        />
                        <p className="text-xs text-muted-foreground">
                          Lower values are more permissive, higher values are more strict
                        </p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="strict-parsing"
                          checked={advancedSettings?.strictParsing || false}
                          onCheckedChange={(checked) => updateAdvancedSetting('strictParsing', checked)}
                        />
                        <Label htmlFor="strict-parsing" className="text-sm">
                          Strict Parsing Mode
                        </Label>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Switch
                          id="timezone-aware"
                          checked={advancedSettings?.returnTimezoneAware !== false}
                          onCheckedChange={(checked) => updateAdvancedSetting('returnTimezoneAware', checked)}
                        />
                        <Label htmlFor="timezone-aware" className="text-sm">
                          Return Timezone Aware Dates
                        </Label>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-1">
                        <div className="space-y-2">
                          <Label htmlFor="timezone-input" className="text-sm font-medium">
                            Input Timezone
                          </Label>
                          <div className="space-y-2">
                            <Input
                              id="timezone-input"
                              placeholder="e.g., America/New_York, UTC, Europe/London"
                              value={advancedSettings?.timezone || getBrowserTimezone()}
                              onChange={(e) => updateAdvancedSetting('timezone', e.target.value)}
                              className="text-sm"
                            />
                            <div className="flex flex-wrap gap-1">
                              {COMMON_TIMEZONES.map((tz) => (
                                <Badge
                                  key={tz}
                                  variant="outline"
                                  className="cursor-pointer text-xs hover:bg-accent hover:text-accent-foreground transition-colors"
                                  onClick={() => updateAdvancedSetting('timezone', tz)}
                                >
                                  {tz}
                                </Badge>
                              ))}
                            </div>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Timezone to assume for input dates (default: browser timezone)
                          </p>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="timezone-output" className="text-sm font-medium">
                            Output Timezone
                          </Label>
                          <div className="space-y-2">
                            <Input
                              id="timezone-output"
                              placeholder="e.g., America/New_York, UTC, Europe/London"
                              value={advancedSettings?.toTimezone || getBrowserTimezone()}
                              onChange={(e) => updateAdvancedSetting('toTimezone', e.target.value)}
                              className="text-sm"
                            />
                            <div className="flex flex-wrap gap-1">
                              {COMMON_TIMEZONES.map((tz) => (
                                <Badge
                                  key={tz}
                                  variant="outline"
                                  className="cursor-pointer text-xs hover:bg-accent hover:text-accent-foreground transition-colors"
                                  onClick={() => updateAdvancedSetting('toTimezone', tz)}
                                >
                                  {tz}
                                </Badge>
                              ))}
                            </div>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Convert output to this timezone (default: same as input timezone)
                          </p>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="skip-tokens" className="text-sm font-medium">
                          Skip Tokens (comma-separated)
                        </Label>
                        <Input
                          id="skip-tokens"
                          placeholder="e.g., at, on, the"
                          value={advancedSettings?.skipTokensInput || ''}
                          onChange={(e) => updateAdvancedSetting('skipTokensInput', e.target.value)}
                          className="text-sm"
                        />
                        <p className="text-xs text-muted-foreground">
                          Words to ignore during parsing
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </CollapsibleContent>
              </Card>
            </Collapsible>
          </div>
        </div>
        
        {loadTime !== null && (
          <div className="text-center mt-8 pt-4 border-t">
            <p className="text-xs text-muted-foreground">
              Loaded in {loadTime.toFixed(2)} seconds
              {loadTime > 1 && (
                <span className="block mt-1">
                  Initial load includes downloading Python runtime and dateparser library (~15MB). Future visits will be much faster thanks to browser caching.
                </span>
              )}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default App