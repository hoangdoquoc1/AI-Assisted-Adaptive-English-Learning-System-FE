# DESIGN SYSTEM: Soft Minimalist Teal & Slate

This document defines the official visual design guidelines for the AI-Assisted Adaptive English Learning platform frontend. Follow these rules strictly for all components, routes, and styles.

---

## 1. Layout & Page Backgrounds
*   **Viewport Background**: Always use an ultra-clean, soft gray-slate tint:
    ```tailwind
    bg-slate-50 text-slate-900 font-sans antialiased
    ```
*   **Content Container/Cards**: Wrap elements in elegant floating panels:
    ```tailwind
    bg-white rounded-2xl md:rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100/80
    ```

## 2. Color Palette & Typography
*   **Primary Brand Color**: Vibrant Teal/Emerald:
    *   Text: `text-teal-600 hover:text-teal-700`
    *   Backgrounds: `bg-teal-600 hover:bg-teal-700`
    *   Borders: `border-teal-500`
*   **Text Hierarchy**:
    *   Primary Headings: `text-slate-900 font-extrabold tracking-tight` (or `text-slate-950`)
    *   Secondary Labels: `text-slate-500 font-medium` (or `text-slate-600`)
*   **Iconography**:
    *   Always use `lucide-react` with thin strokes (e.g., `<Mail className="h-4.5 w-4.5 text-slate-400" />`).

## 3. Inputs & Form Fields
*   **Default State**: Clean white backgrounds with elegant border styling:
    ```tailwind
    bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-900 placeholder-slate-400 transition-all duration-200 text-sm
    ```
*   **Focus Ring (Smooth Transitions)**:
    ```tailwind
    focus:outline-none focus:ring-4 focus:ring-teal-600/10 focus:border-teal-600 focus:bg-white
    ```

## 4. Interactive Components & Micro-interactions
*   **Primary Buttons**: Solid teal with soft brand shadow and click scale transition:
    ```tailwind
    bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-xl shadow-md shadow-teal-600/10 transition-all duration-200 active:scale-[0.98]
    ```
*   **Secondary/OAuth Buttons**: Crisp white, clean borders, smooth hover shift:
    ```tailwind
    bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 transition-all duration-200 active:scale-[0.99]
    ```
*   **Micro-animations**: Ensure hover and click states feel highly premium and alive using the standard transitions above.
