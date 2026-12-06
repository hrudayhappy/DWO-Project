// The theme choice, applied in <head> before the first paint so the page never flashes the wrong mode.
// The saved choice, otherwise the system setting.
export const THEME_INIT = `(function(){try{var t=localStorage.getItem("aa-theme");if(t!=="light"&&t!=="dark")t=window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme="dark";}})();`;
