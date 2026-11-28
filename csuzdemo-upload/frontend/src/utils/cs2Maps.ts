export function getMapImage(mapName: string): string {
  const n = (mapName || '').toLowerCase().replace(/^de_|^cs_/g, '').replace(/\s+/g, '');
  if (n.includes('dust')) return '/maps/dust2.jpg';
  if (n.includes('anubis') || n.includes('ancient') || n.includes('nuke')) return '/maps/anubis.jpg';
  return '/maps/mirage.jpg';
}
