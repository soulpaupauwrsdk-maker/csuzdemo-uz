export function getMapImage(mapName: string): string {
  const n = (mapName || '').toLowerCase().replace(/^de_|^cs_/g, '').replace(/\s+/g, '');
  if (n.includes('dust')) return '/maps/dust2.jpg';
  if (n.includes('ancient')) return '/maps/ancient.jpg';
  if (n.includes('inferno')) return '/maps/inferno.jpg';
  if (n.includes('anubis')) return '/maps/anubis.jpg';
  if (n.includes('nuke')) return '/maps/nuke.jpg';
  if (n.includes('vertigo')) return '/maps/vertigo.jpg';
  if (n.includes('cache')) return '/maps/cache.jpg';
  return '/maps/mirage.jpg';
}
