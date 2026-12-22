// "#/home" shows the overview of whoever the visitor is acting as.

import { route } from '../router.js';
import { role } from '../store.js';
import { advertiserHome } from './advertiser.js';
import { pharmacyHome } from './pharmacy.js';
import { adminHome } from './admin.js';

const current = () => ({ advertiser: advertiserHome, pharmacy: pharmacyHome, admin: adminHome }[role()] || advertiserHome);

route('home', {
  nav: 'home',
  view: {
    title: () => current().title(),
    render: (params, query) => current().render(params, query),
    mount: (root, params, query) => current().mount?.(root, params, query),
  },
});
