import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Calendar, Play, Warning, Check, CircleNotch, Globe } from '@phosphor-icons/react'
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
}

// Common locale configurations with their display names and date order
const LOCALE_OPTIONS = [
  { code: 'en-US', name: 'English (US)', dateOrder: 'MDY', example: '02/03/2024 = Feb 3rd' },
  { code: 'en-GB', name: 'English (UK)', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'en-AU', name: 'English (AU)', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'de-DE', name: 'German', dateOrder: 'DMY', example: '02.03.2024 = Mar 2nd' },
  { code: 'fr-FR', name: 'French', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'es-ES', name: 'Spanish', dateOrder: 'DMY', example: '02/03/2024 = Mar 2nd' },
  { code: 'ja-JP', name: 'Japanese', dateOrder: 'YMD', example: '2024/03/02 = Mar 2nd' },
  { code: 'ko-KR', name: 'Korean', dateOrder: 'YMD', example: '2024.03.02 = Mar 2nd' }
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

const EXAMPLE_DATES = [
  "tomorrow",
  "in two weeks",
  "December 25th",
  "3 days ago",
  "yesterday",
  "next month",
  "2 hours from now",
  "02/03/2024"
]

function App() {
  const [pyodide, setPyodide] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [loadingError, setLoadingError] = useState<string | null>(null)
  const [input, setInput] = useState('')
  const [parsing, setParsing] = useState(false)
  const [result, setResult] = useState<ParseResult | null>(null)
  const [recentInputs, setRecentInputs] = useKV<string[]>("recent-date-inputs", [])
  const [selectedLocale, setSelectedLocale] = useKV<string>("selected-locale", detectBrowserLocale())
  
  const pyodideRef = useRef<any>(null)

  useEffect(() => {
    initializePyodide()
  }, [])

  const initializePyodide = async () => {
    try {
      setLoading(true)
      setLoadingError(null)
      
      // @ts-ignore - Dynamic import for Pyodide
      const pyodideModule = await import("https://cdn.jsdelivr.net/pyodide/v0.28.3/full/pyodide.mjs")
      const pyodideInstance = await pyodideModule.loadPyodide()
      
      await pyodideInstance.loadPackage(["micropip", "regex"])
      
      await pyodideInstance.runPythonAsync(`
import micropip
await micropip.install("dateparser==1.2.0")
`)

      await pyodideInstance.runPythonAsync(`
import dateparser
from datetime import datetime
import json

def parse_date_input(input_text, locale_code='en-US'):
    try:
        if not input_text or not input_text.strip():
            return {
                "success": False,
                "error": "Please enter a date to parse",
                "debug_info": "Input was empty or whitespace only",
                "locale_used": locale_code
            }
        
        # Configure dateparser settings based on locale
        settings = {
            'PREFER_DAY_OF_MONTH': 'first',
            'PREFER_DATES_FROM': 'future',
            'RETURN_AS_TIMEZONE_AWARE': False
        }
        
        # Set date order based on locale
        if locale_code in ['en-US']:
            settings['DATE_ORDER'] = 'MDY'
        elif locale_code in ['ja-JP', 'ko-KR', 'zh-CN']:
            settings['DATE_ORDER'] = 'YMD'
        else:  # Most other locales use DMY
            settings['DATE_ORDER'] = 'DMY'
        
        # Parse with locale-specific settings
        parsed = dateparser.parse(input_text.strip(), settings=settings)
        
        if parsed is None:
            date_order = settings.get('DATE_ORDER', 'DMY')
            return {
                "success": False,
                "error": f"Could not parse '{input_text}'. Using {date_order} format. Try formats like 'tomorrow', 'in 2 days', or explicit dates",
                "debug_info": f"dateparser.parse() returned None for input: '{input_text}' with locale {locale_code} and date order {date_order}",
                "locale_used": locale_code
            }
        
        # Format the date in multiple ways
        iso_format = parsed.isoformat()
        human_format = parsed.strftime("%A, %B %d, %Y at %I:%M %p")
        timestamp = int(parsed.timestamp())
        
        return {
            "success": True,
            "parsed_date": str(parsed),
            "formatted_outputs": {
                "iso": iso_format,
                "human": human_format,
                "timestamp": timestamp
            },
            "locale_used": locale_code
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
      setLoading(false)
    } catch (error) {
      console.error('Failed to initialize Pyodide:', error)
      setLoadingError(`Failed to load Python environment: ${error}`)
      setLoading(false)
    }
  }

  const parseDate = async (inputText: string) => {
    if (!pyodideRef.current || !inputText.trim()) return
    
    setParsing(true)
    setResult(null)
    
    try {
      const pythonResult = pyodideRef.current.runPython(`parse_date_input(${JSON.stringify(inputText)}, ${JSON.stringify(selectedLocale)})`)
      const result = pythonResult.toJs({ dict_converter: Object.fromEntries })
      
      setResult(result)
      
      if (result.success) {
        setRecentInputs(current => {
          const currentArray = current || []
          const updated = [inputText, ...currentArray.filter(item => item !== inputText)].slice(0, 5)
          return updated
        })
      }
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

  const currentLocaleInfo = LOCALE_OPTIONS.find(locale => locale.code === selectedLocale)

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center space-y-4">
              <CircleNotch size={32} className="text-primary animate-spin" />
              <div className="text-center">
                <h3 className="font-semibold">Loading Python Environment</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Setting up Pyodide and dateparser library...
                </p>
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
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold tracking-tight flex items-center justify-center gap-3">
            <Calendar size={32} className="text-primary" />
            Date Parser Demo
          </h1>
          <p className="text-muted-foreground mt-2 text-lg">
            Parse natural language dates using Python's dateparser library
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          <div className="space-y-6">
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

            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Globe size={18} />
                  Locale & Date Format
                </CardTitle>
                <CardDescription>
                  Choose your region to parse dates correctly
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Select value={selectedLocale} onValueChange={handleLocaleChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LOCALE_OPTIONS.map((locale) => (
                      <SelectItem key={locale.code} value={locale.code}>
                        {locale.name} ({locale.dateOrder})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {currentLocaleInfo && (
                  <p className="text-sm text-muted-foreground">
                    <strong>Format:</strong> {currentLocaleInfo.example}
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Examples</CardTitle>
                <CardDescription>
                  Click any example to try it out
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {EXAMPLE_DATES.map((example) => (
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

            {recentInputs && recentInputs.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Recent Inputs</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {recentInputs.map((recent, index) => (
                      <Button
                        key={index}
                        variant="ghost"
                        className="w-full justify-start text-sm h-auto py-2"
                        onClick={() => handleExampleClick(recent)}
                      >
                        {recent}
                      </Button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          <div className="space-y-6">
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
                        </div>
                      )}
                      
                      <Alert>
                        <Warning size={16} />
                        <AlertDescription>
                          {result.error}
                        </AlertDescription>
                      </Alert>
                      
                      {result.debug_info && (
                        <details className="text-xs">
                          <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                            Debug Information
                          </summary>
                          <pre className="mt-2 bg-muted p-2 rounded text-xs overflow-auto">
                            {result.debug_info}
                          </pre>
                        </details>
                      )}
                    </div>
                  )}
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
        </div>
      </div>
    </div>
  )
}

export default App