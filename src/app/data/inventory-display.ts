// Presentation cleanup for old demo labels; stored inventory identifiers remain unchanged.
export function displayInventoryName(name: string) {
  return name.replace(/\s*\((?:uji|test)\)$/i, '');
}

export function displayInventoryCode(code: string) {
  return code.replace(/^UJI-/i, '');
}
