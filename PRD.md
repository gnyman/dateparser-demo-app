# Date Parser Demo App

A web-based demonstration tool that leverages Python's dateparser library through Pyodide to parse natural language date inputs and display formatted results.

**Experience Qualities**: 
1. **Immediate** - Real-time parsing with instant visual feedback
2. **Intuitive** - Clear input/output flow with helpful examples and error guidance
3. **Educational** - Shows parsing process and helps debug failed inputs

**Complexity Level**: Light Application (multiple features with basic state)
- Combines Python integration, real-time parsing, error handling, and result display with persistent examples

## Essential Features

### Natural Language Date Input
- **Functionality**: Accept free-form text input like "next Friday", "in two weeks", "December 25th"
- **Purpose**: Demonstrate dateparser's natural language capabilities
- **Trigger**: User types in input field
- **Progression**: Type input → Real-time validation → Parse on enter/button → Display results
- **Success criteria**: Accepts various date formats and provides immediate feedback

### Python Date Parsing Engine  
- **Functionality**: Load Pyodide runtime and dateparser library, execute parsing
- **Purpose**: Provide accurate, robust date parsing using Python's dateparser
- **Trigger**: App initialization and parse requests
- **Progression**: Load Pyodide → Install dateparser → Ready for parsing → Execute parsing
- **Success criteria**: Successfully loads Python environment and parses dates

### Result Display & Debugging
- **Functionality**: Show parsed date in multiple formats, display parsing errors with suggestions
- **Purpose**: Help users understand results and debug failed inputs
- **Trigger**: Successful or failed parse attempt
- **Progression**: Parse attempt → Process result → Display formatted output or error guidance
- **Success criteria**: Clear output formatting and constructive error messages

### Example Gallery
- **Functionality**: Provide clickable examples of supported date formats
- **Purpose**: Help users discover dateparser capabilities and get started quickly
- **Trigger**: Click example buttons or app load
- **Progression**: View examples → Click example → Populate input → Parse automatically
- **Success criteria**: Comprehensive examples that demonstrate range of capabilities

## Edge Case Handling
- **Loading Failures**: Show progress and retry options if Pyodide/dateparser fails to load
- **Parse Errors**: Display friendly error messages with suggestions for common mistakes
- **Ambiguous Dates**: Show when dateparser makes assumptions (e.g., "12/01" could be Dec 1 or Jan 12)
- **Invalid Input**: Handle empty inputs, very long strings, or completely unparseable text
- **Slow Parsing**: Show loading states for complex parsing operations

## Design Direction
The interface should feel clean, focused, and educational - like a developer tool that's also approachable for casual users. Minimal but informative, with clear visual hierarchy that guides users through the input-process-output flow.

## Color Selection
Complementary (opposite colors) - Blue primary for trust and technical competence, with warm orange accents for results and success states.

- **Primary Color**: Deep Blue (oklch(0.4 0.15 240)) - Conveys technical reliability and focus
- **Secondary Colors**: Light Blue (oklch(0.95 0.02 240)) for backgrounds and Cool Gray (oklch(0.6 0.01 240)) for secondary text
- **Accent Color**: Warm Orange (oklch(0.65 0.15 45)) for highlighting results and call-to-action elements
- **Foreground/Background Pairings**:
  - Background (White oklch(1 0 0)): Dark Gray text (oklch(0.2 0 0)) - Ratio 16:1 ✓
  - Primary (Deep Blue oklch(0.4 0.15 240)): White text (oklch(1 0 0)) - Ratio 10.4:1 ✓  
  - Accent (Warm Orange oklch(0.65 0.15 45)): White text (oklch(1 0 0)) - Ratio 4.8:1 ✓
  - Card (Light Blue oklch(0.95 0.02 240)): Dark Gray text (oklch(0.2 0 0)) - Ratio 15.2:1 ✓

## Font Selection
Use Inter for its excellent readability and technical feel, with clear distinction between input/output text and interface labels.

- **Typographic Hierarchy**:
  - H1 (App Title): Inter Bold/32px/tight letter spacing
  - H2 (Section Headers): Inter Semibold/20px/normal spacing  
  - Input Text: Inter Regular/16px/relaxed spacing for easy reading
  - Output Text: Inter Medium/18px/monospace feel for parsed results
  - Body Text: Inter Regular/14px/normal spacing
  - Captions: Inter Regular/12px/wide spacing for hints and examples

## Animations
Subtle functionality with moments of delight - smooth transitions for state changes and gentle feedback for user actions without delaying core functionality.

- **Purposeful Meaning**: Loading animations communicate Python environment setup, result transitions show successful parsing
- **Hierarchy of Movement**: Input validation gets immediate feedback, parsing gets loading state, results appear with gentle transition

## Component Selection
- **Components**: 
  - Input with real-time validation styling
  - Button for parsing with loading states
  - Card for results display with success/error styling
  - Badge components for example date formats
  - Alert for error messages and debugging help
  - Separator for visual organization
- **Customizations**: Custom result display component with multiple date format outputs
- **States**: Input (default/focus/error), Button (default/loading/disabled), Results (loading/success/error)
- **Icon Selection**: Calendar for date inputs, Play for parse action, AlertCircle for errors, Check for success
- **Spacing**: Consistent 4-unit (16px) gaps between major sections, 2-unit (8px) for related elements
- **Mobile**: Stack layout on mobile with full-width input, responsive grid for examples, maintain clear hierarchy