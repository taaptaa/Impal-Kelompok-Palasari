export const warehouseStages = {
  'warehouse-prepare': 'prepare',
  'warehouse-handoff': 'handoff',
  'warehouse-returns': 'returns',
} as const;
export type WarehouseScreen = keyof typeof warehouseStages;
export type WarehouseStage = 'dashboard' | typeof warehouseStages[WarehouseScreen];
export type MainScreen = 'home' | 'catalog' | 'rooms' | 'plan' | 'profile' | 'dashboard' | 'loan-form' | 'loans' | 'schedule' | 'credits' | WarehouseScreen;

export function isWarehouseScreen(screen:MainScreen):screen is WarehouseScreen {
  return Object.hasOwn(warehouseStages,screen);
}

export type PublicScreen = Extract<MainScreen, 'catalog' | 'rooms' | 'plan' | 'loan-form' | 'schedule' | 'credits'>;

export function isPublicScreen(screen: MainScreen): screen is PublicScreen {
  return screen === 'catalog' || screen === 'rooms' || screen === 'plan' || screen === 'loan-form' || screen === 'schedule' || screen === 'credits';
}
