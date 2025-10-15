# DTCC Market Explorer - Design Guidelines

## Design Approach
**System-Based Approach:** Enterprise design principles inspired by Fluent Design and Material Design, emphasizing clarity, professionalism, and trust for financial sector users.

## Core Design Principles
- Professional credibility through clean, structured layouts
- Clear information hierarchy for efficient data input
- Corporate sophistication with subtle modern touches
- Trustworthy interface befitting financial services

## Color Palette

**Light Mode:**
- Primary: 217 91% 25% (DTCC corporate blue - deep, authoritative)
- Background: 210 20% 98% (soft off-white)
- Surface: 0 0% 100% (pure white for cards/forms)
- Text Primary: 220 13% 18%
- Text Secondary: 220 9% 46%
- Border: 220 13% 91%
- Success: 142 76% 36%
- Error: 0 84% 60%

**Dark Mode:**
- Primary: 217 91% 60% (brighter blue for contrast)
- Background: 222 47% 11% (deep navy)
- Surface: 217 33% 17% (elevated surfaces)
- Text Primary: 210 40% 98%
- Text Secondary: 217 20% 70%
- Border: 217 33% 24%

## Typography
- **Primary Font:** Inter (Google Fonts) - Clean, modern sans-serif for professional readability
- **Headings:** 
  - H1: 2.5rem (40px), font-weight: 700, letter-spacing: -0.02em
  - H2: 1.875rem (30px), font-weight: 600
- **Body:** 1rem (16px), font-weight: 400, line-height: 1.6
- **Form Labels:** 0.875rem (14px), font-weight: 500, letter-spacing: 0.01em

## Layout System
**Spacing Primitives:** Tailwind units of 4, 6, 8, 12, 16 for consistent rhythm
- Container: max-w-6xl mx-auto
- Section Padding: py-16 md:py-24
- Component Spacing: gap-6 to gap-8
- Form Element Spacing: space-y-6

## Component Library

**Hero Section:**
- Centered layout with gradient background (primary blue to deeper navy)
- Large, bold heading explaining the tool's purpose
- Concise subheading describing the value proposition
- Clean, spacious design with py-20 md:py-32

**Form Container:**
- Elevated white card (dark mode: elevated surface) with shadow-lg
- Rounded corners: rounded-xl
- Padding: p-8 md:p-12
- Max width: max-w-2xl for optimal form readability

**Form Elements:**
- **Country/Region Dropdown:** Custom-styled select with search functionality, flag icons for visual clarity
- **Services Multi-Select:** Checkbox group with clear labels, organized in grid on desktop (grid-cols-2)
- **Input Fields:** h-12 with rounded-lg borders, focus states with ring-2 ring-primary
- **Submit Button:** Full-width on mobile, auto-width on desktop, h-12, bg-primary with white text, rounded-lg

**Status Indicators:**
- Loading State: Animated spinner with "Processing your request..." text
- Success Message: Green background with checkmark icon and confirmation text
- Error State: Red border on failed fields with descriptive error text below

**Trust Elements:**
- DTCC logo in header (top-left)
- Powered by indicators for n8n/ChatGPT integrations (subtle footer mention)
- Security badge: "Enterprise-grade data security" with lock icon

## Images

**Hero Background:**
- Abstract data visualization or network nodes pattern
- Subtle, non-distracting overlay with 60% opacity
- Conveys: Global connectivity, financial data flow, digital transformation
- Placement: Full-width hero section background

**Optional Decorative Elements:**
- Small globe icon or market chart illustration near form title
- Minimalist line art representing global markets

## Animations
- Form submission: Button transforms to loading spinner
- Success state: Gentle fade-in of confirmation message
- Input focus: Smooth border color transition (200ms)
- Page load: Subtle fade-in for main content (avoid excessive motion)

## Accessibility & Polish
- All form inputs with proper labels and ARIA attributes
- High contrast ratios (WCAG AAA where possible)
- Keyboard navigation with visible focus states
- Responsive breakpoints: sm:640px, md:768px, lg:1024px
- Touch-friendly targets (minimum 44px height)