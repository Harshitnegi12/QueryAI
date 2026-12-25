/**
 * The designs the app can wear. All of them share the same pages, data and functions.
 *
 * A design is one folder here. Its index.js exports the parts it draws its own way:
 *   { Shell, FormPage, Landing, '/dashboard': Home }
 * and imports its own theme.css, where every rule starts with [data-design='its id'].
 * A part that is left out comes from the first design. Only the chosen design is loaded.
 *
 * To remove a design, delete its folder and its line below.
 */
export const DESIGNS = [
  { id: 'classic', name: 'Design 1', about: 'Clean green', hasColours: true, load: async () => ({ default: {} }) },
  { id: 'bento', name: 'Design 2', about: 'Tiles, with tabs on top', load: () => import('./bento/index.js') },
  { id: 'sky', name: 'Design 3', about: 'Sky blue, from the picture', load: () => import('./sky/index.js') },
  { id: 'desk', name: 'Design 4', about: 'Everything in view', load: () => import('./desk/index.js') },
]
