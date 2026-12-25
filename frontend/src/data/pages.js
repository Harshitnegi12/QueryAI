/** Every page behind the login: menu name, heading text, icon and help tips. */
export const MENU = [
  {
    title: 'Start',
    pages: [
      {
        path: '/dashboard',
        name: 'Home',
        about: 'Ask a question, or see how sales are going',
        icon: 'home',
        help: [
          'Type a question in the box at the top, or tap one of the ideas.',
          'Tap a year to change every number on the page.',
          'Move over the line chart to read each month.',
        ],
      },
      {
        path: '/chat',
        name: 'Ask a question',
        about: 'Type it the way you would say it',
        icon: 'chat',
        help: [
          'Write a question in plain English and press Ask.',
          'Every answer is checked before you see it.',
          'Switch between chart, table and SQL above each result.',
        ],
      },
    ],
  },
  {
    title: 'Explore',
    pages: [
      { path: '/studio', name: 'Make a chart', about: 'Pick what to compare and how it should look', icon: 'chart', help: [] },
      { path: '/explorer', name: 'Browse data', about: 'Tap a table to see what is inside', icon: 'database', help: [] },
      { path: '/maps', name: 'World map', about: 'All-time revenue by billing country', icon: 'pin', help: [] },
    ],
  },
  {
    title: 'My work',
    pages: [
      { path: '/reports', name: 'Reports', about: 'Turn an answer into a file you can share', icon: 'report', help: [] },
      { path: '/history', name: 'My history', about: 'Every question you have asked', icon: 'history', help: [] },
    ],
  },
  {
    title: 'Admin',
    adminOnly: true,
    pages: [
      { path: '/admin/employees', name: 'Employees', about: 'Create accounts and switch them on or off', icon: 'people', help: [] },
      { path: '/admin/activity', name: 'Activity log', about: 'Who did what, and when', icon: 'activity', help: [] },
    ],
  },
]

export const PROFILE_PAGE = {
  path: '/profile',
  name: 'Profile',
  about: 'Your details and your own work record',
  help: [],
}

export const ALL_PAGES = [...MENU.flatMap((group) => group.pages), PROFILE_PAGE]
