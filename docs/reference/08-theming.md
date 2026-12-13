[Reference index](../AGENT-REFERENCE.md) · §8

## 8. Theming

Themes are JSON presets of an Appearance Package (`ClassicyTheme` objects;
see "Appearance Packages" below). Platinum's 21 built-ins, the `presets` of
`packages/appearance/platinum/src/platinum.json`, ship with ids
`default, azul, bondi, copper, crimson, emerald, frenchBlue, gold, ivy,
lavender, pistachio, magenta, nutmeg, poppy, plum, rose, sapphire, silver,
teal, turquoise, sunny`.

```ts
type ClassicyTheme = {
    id: string
    name: string
    package: string   // the Appearance Package it belongs to ("platinum")
    color: { outline; select; highlight; black; white; alert; error;
             system: number[7]; theme: number[7];
             window: { border; borderOutset; borderInset; frame; title; document } }  // colors are ints
    typography: { ui; uiSize; header; headerSize; body; bodySize; mono; monoSize; digital; digitalSize;
                  uiSmall?;                // the small UI text's family (System 7's Geneva)
                  appleGuideBody?;         // Apple Guide's body family; absent, its package's default (classicyThemeAppleGuideBody), else the body family
                  families?: Record<string, { font; size?; weight? }> }  // a package's own fonts (below)
    measurements: { window; control; button; groupBox; layout;  // the 20 core metrics (below)
                    [family: string]: Record<string, number> }   // plus a package's own families
    desktop: { iconSize; iconFontSize; backgroundImage; backgroundColor;
               backgroundSize; backgroundRepeat; backgroundPosition }
    sound: { pack: string; disabled: string[] }
}
```

There is **no `registerTheme` function**. The registration seam is the store:

```ts
import { getAllThemes, getTheme, getThemeVars } from '@classicy/classicy'

// Add/replace themes (replaces the whole list — include the stock ones to keep them):
dispatch({ type: 'ClassicyDesktopLoadThemes', availableThemes: [...getAllThemes(), myTheme] })
dispatch({ type: 'ClassicyDesktopChangeTheme', activeTheme: 'myTheme' })  // no-op if id unknown
```

The loaded list is not persisted (built-ins come from the code; below), so
dispatch `ClassicyDesktopLoadThemes` on every boot.
