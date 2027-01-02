import { createContext } from "react";

/**
 * Whether what holds a component draws small scroll bars: a small
 * `ClassicyWindow` (`scrollBarSize`) or a small `ClassicyScrollArea`
 * (`smallBars`), each of which provides its own answer to what is inside it.
 * A scroll area is small wherever this is `true`. Always `false` under a
 * package without `layout.scrollBar.small`, and outside any window.
 */
export const ClassicySmallScrollBarsContext = createContext<boolean>(false);
