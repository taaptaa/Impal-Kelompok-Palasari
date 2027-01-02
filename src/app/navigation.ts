export const warehouseStages = {
  'warehouse-prepare': 'prepare',
  'warehouse-handoff': 'handoff',
  'warehouse-returns': 'returns',
  'warehouse-inventory': 'inventory',
  'warehouse-room-dashboard': 'room-dashboard',
  'warehouse-room-requests': 'room-requests',
  'warehouse-room-schedule': 'room-schedule',
  'warehouse-room-handover': 'room-handover',
} as const;
export type WarehouseScreen = keyof typeof warehouseStages;
export type AdminScreen = 'admin-item-requests' | 'admin-room-requests' | 'admin-inventory';
export type WarehouseItemStage = 'dashboard' | 'prepare' | 'handoff' | 'returns';
export type WarehouseStage = WarehouseItemStage | 'inventory' | 'room-dashboard' | 'room-requests' | 'room-schedule' | 'room-handover';
export type MainScreen = 'home' | 'catalog' | 'rooms' | 'plan' | 'profile' | 'dashboard' | 'loan-form' | 'loans' | 'schedule' | 'credits' | AdminScreen | WarehouseScreen;

export function isAdminScreen(screen:MainScreen):screen is AdminScreen {
  return screen === 'admin-item-requests' || screen === 'admin-room-requests' || screen === 'admin-inventory';
}

export function isWarehouseScreen(screen:MainScreen):screen is WarehouseScreen {
  return Object.hasOwn(warehouseStages,screen);
}

export type PublicScreen = Extract<MainScreen, 'catalog' | 'rooms' | 'plan' | 'loan-form' | 'schedule' | 'credits'>;

export function isPublicScreen(screen: MainScreen): screen is PublicScreen {
  return screen === 'catalog' || screen === 'rooms' || screen === 'plan' || screen === 'loan-form' || screen === 'schedule' || screen === 'credits';
}
