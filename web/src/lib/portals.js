/**
 * Sign-in portals.
 *
 * Each post has its own door and its own home screen. The API enforces the
 * same mapping (POST /auth/login with `portal`), so hiding a link is never the
 * only thing keeping a technician out of the admin console.
 */
export const PORTALS = {
  REQUESTER: {
    key: 'REQUESTER',
    path: '/login',
    home: '/',
    label: 'Reporter',
    heading: 'Reporter sign-in',
    subtitle: 'Raise a ticket, follow the technician and confirm the fix.',
    audience: 'Residents, tenants and staff reporting a fault',
    accent: 'brand',
    demoRoles: ['REQUESTER'],
  },
  TECHNICIAN: {
    key: 'TECHNICIAN',
    path: '/technician/login',
    home: '/technician',
    label: 'Technician',
    heading: 'Technician sign-in',
    subtitle: 'Your work queue, availability and proof-of-fix uploads.',
    audience: 'Field technicians carrying out and closing jobs',
    accent: 'info',
    demoRoles: ['TECHNICIAN'],
  },
  MANAGER: {
    key: 'MANAGER',
    path: '/manager/login',
    home: '/manager',
    label: 'Manager',
    heading: 'Manager sign-in',
    subtitle: 'The whole queue, SLA risk, assignment and analytics.',
    audience: 'Facilities managers running day-to-day operations',
    accent: 'brand',
    demoRoles: ['MANAGER', 'ADMIN'],
  },
  ADMIN: {
    key: 'ADMIN',
    path: '/admin/login',
    home: '/admin',
    label: 'Administrator',
    heading: 'Administrator sign-in',
    subtitle: 'Accounts, roles, workspace setup and platform health.',
    audience: 'Workspace owners and system administrators',
    accent: 'danger',
    demoRoles: ['ADMIN'],
  },
};

export const PORTAL_LIST = [PORTALS.REQUESTER, PORTALS.TECHNICIAN, PORTALS.MANAGER, PORTALS.ADMIN];

/** Which portal a role belongs to. */
export function portalForRole(role) {
  if (role === 'ADMIN') return PORTALS.ADMIN.key;
  if (role === 'MANAGER') return PORTALS.MANAGER.key;
  if (role === 'TECHNICIAN') return PORTALS.TECHNICIAN.key;
  return PORTALS.REQUESTER.key;
}

/** Landing page for a role — where sign-in and "/" both send them. */
export function homeForRole(role) {
  return PORTALS[portalForRole(role)].home;
}

/** The portal definition for a role. */
export function portalOf(role) {
  return PORTALS[portalForRole(role)];
}
