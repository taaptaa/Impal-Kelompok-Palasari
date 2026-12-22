// Fixed credentials for the disposable, loopback-only demo.
export const demoStaff = [
  { role: 'admin', label: 'Admin', email: 'admin@smartlend.test', password: 'smartlendadmin' },
  { role: 'warehouse', label: 'Petugas Gudang', email: 'petugas@smartlend.test', password: 'smartlendgudang' },
];

export const legacyDemoStaff = demoStaff.map(account => ({
  ...account,
  password: account.role === 'admin' ? 'AdminDemo123' : 'GudangDemo123',
}));
