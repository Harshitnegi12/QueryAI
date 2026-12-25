/**
 * The themes of the app. All of them share the same pages, data and functions.
 *
 * A theme is one folder here. Its index.js exports the parts it draws its own way:
 *   { Shell, FormPage, Landing, '/dashboard': Home }
 * and imports its own theme.css, where every rule starts with [data-design='its id'].
 * A part that is left out comes from Classic. Only the chosen theme is loaded.
 *
 * To remove a theme, delete its folder and its line below.
 */
export const DESIGNS = [
  { id: 'classic', name: 'Classic', about: 'Clean and simple', colours: ['#f4f7f5', '#12613f', '#0f2a20'], hasColours: true, load: async () => ({ default: {} }) },
  { id: 'bento', name: 'Bento', about: 'Big tiles, with tabs on top', colours: ['#e8e9ef', '#14161f', '#d13c17'], load: () => import('./bento/index.js') },
  { id: 'sky', name: 'Sky', about: 'Soft blue, with waves', colours: ['#dbe7ff', '#2f6ff0', '#8a5cf0'], load: () => import('./sky/index.js') },
  { id: 'desk', name: 'Desk', about: 'Everything in view', colours: ['#eff3f4', '#0c6872', '#c98613'], load: () => import('./desk/index.js') },
]

/** For everybody who has not chosen yet. */
export const FIRST_DESIGN = 'sky'
