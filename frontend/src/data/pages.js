/** Every page behind the login: menu name, short name, heading text, icon and help tips. */
export const MENU = [
  {
    title: 'Start',
    pages: [
      {
        path: '/dashboard',
        name: 'Home',
        short: 'Home',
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
        short: 'Ask',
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
      {
        path: '/studio',
        name: 'Make a chart',
        short: 'Charts',
        about: 'Pick what to compare and how it should look',
        icon: 'chart',
        help: [
          'Start from a ready-made chart, or choose what to compare.',
          'Choose the number to measure, a chart type, a colour and a name.',
          'Download the chart as a PNG picture.',
        ],
      },
      {
        path: '/explorer',
        name: 'Browse data',
        short: 'Data',
        about: 'Tap a table to see what is inside',
        icon: 'database',
        help: [
          'Each box is a table, like a sheet in Excel.',
          'Tap a box. The lines show which tables it links to.',
          'Open Rows to search the real data. Click a column name to sort by it.',
        ],
      },
      {
        path: '/maps',
        name: 'Sales map',
        short: 'Map',
        about: 'See where sales come from, month by month',
        icon: 'pin',
        help: [
          'Light yellow means low sales, red means high sales.',
          'Tap a place on the map or in the list to see what sells best there.',
          'Play the year shows how sales move from January to December.',
        ],
      },
    ],
  },
  {
    title: 'My work',
    pages: [
      {
        path: '/reports',
        name: 'Reports',
        short: 'Reports',
        about: 'Turn an answer into a file you can share',
        icon: 'report',
        help: [
          'Pick one of your answers.',
          'Choose PDF, Excel or CSV.',
          'Check the page on the right, then download.',
        ],
      },
      {
        path: '/history',
        name: 'My history',
        short: 'History',
        about: 'Every question you have asked',
        icon: 'history',
        help: [
          'Search, or tap one of the words you use most.',
          'Use the buttons to see only corrected or unanswered questions.',
          'Star the questions you need often. Your admin can see this list too.',
        ],
      },
    ],
  },
  {
    title: 'Admin',
    adminOnly: true,
    pages: [
      {
        path: '/admin/employees',
        name: 'Employees',
        short: 'Team',
        about: 'Create, switch off and remove accounts',
        icon: 'people',
        help: [
          'Approve or reject people who asked for access.',
          'Add an employee to create their account yourself.',
          'Use New password when somebody cannot log in.',
          'Switch off stops an account for a while. Remove ends it for good.',
        ],
      },
      {
        path: '/admin/activity',
        name: 'Activity log',
        short: 'Activity',
        about: 'Who did what, and when',
        icon: 'activity',
        help: [
          'Pick a day, a person or an activity to narrow the list.',
          'Choose Failed login to see wrong passwords.',
          'Export CSV saves the list you picked.',
        ],
      },
    ],
  },
]

export const PROFILE_PAGE = {
  path: '/profile',
  name: 'Profile',
  about: 'Your details, your ID card and your work record',
  help: [
    'Edit your photo, name, department and phone. Your admin manages the rest.',
    'Your ID card appears, ready to download, after all your details are filled in.',
    'Active time leaves out breaks over 15 minutes.',
    'Logins show when you signed in and with which browser.',
  ],
}

export const ALL_PAGES = [...MENU.flatMap((group) => group.pages), PROFILE_PAGE]

/** The menu groups this person may open. */
export const menuFor = (user) => MENU.filter((group) => !group.adminOnly || user.role === 'admin')
/** The same pages in one list, without the groups. */
export const pagesFor = (user) => menuFor(user).flatMap((group) => group.pages)
