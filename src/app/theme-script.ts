/** Colours of the browser bar in each mode. They match --background. */
export const THEME_COLORS = { light: "#fff9f5", night: "#211a2d" } as const;
export const THEME_STORAGE_KEY = "bloomfit-theme";

/**
 * Runs before the first paint so night mode never flashes white. The choice itself
 * lives in her profile; the browser only keeps a copy.
 */
export const themeScript = `(function(){try{
var t=localStorage.getItem("${THEME_STORAGE_KEY}")||"light";
var dark=t==="night"||(t==="auto"&&matchMedia("(prefers-color-scheme: dark)").matches);
var r=document.documentElement;
if(dark){r.setAttribute("data-theme","night")}else{r.removeAttribute("data-theme")}
var m=document.querySelector('meta[name="theme-color"]');
if(m){m.setAttribute("content",dark?"${THEME_COLORS.night}":"${THEME_COLORS.light}")}
}catch(e){}})()`;
