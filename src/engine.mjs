/** A route reserves one slot on each undirected link it crosses. */
export function linkBetween(level, from, to) {
  return level.links.find(([left, right]) =>
    (left === from && right === to) || (left === to && right === from)
  );
}

export function freshRoutes(level) {
  return level.dispatches.map(({ from }) => [from]);
}

export function usesLink(route, left, right) {
  return route.some((station, index) => {
    const next = route[index + 1];
    return (station === left && next === right) || (station === right && next === left);
  });
}

export function linkUsage(routes, [left, right]) {
  return routes.flatMap((route, index) => usesLink(route, left, right) ? [index] : []);
}

export function moveStatus(level, routes, dispatchIndex, destination) {
  const route = routes[dispatchIndex];
  const dispatch = level.dispatches[dispatchIndex];
  const head = route.at(-1);
  if (destination === head) return 'current';
  if (destination === route.at(-2)) return 'undo';
  if (head === dispatch.to) return 'delivered';
  if (route.includes(destination)) return 'visited';

  const link = linkBetween(level, head, destination);
  if (!link) return 'disconnected';
  if (route.length - 1 >= dispatch.hops) return 'budget';
  if (linkUsage(routes, link).length >= (link[2] ?? 1)) return 'full';
  return 'available';
}

export function step(level, routes, dispatchIndex, destination) {
  const status = moveStatus(level, routes, dispatchIndex, destination);
  if (status === 'undo') return undo(routes, dispatchIndex);
  if (status !== 'available') return routes;
  return routes.map((route, index) => index === dispatchIndex ? [...route, destination] : route);
}

export function undo(routes, dispatchIndex) {
  if (routes[dispatchIndex].length === 1) return routes;
  return routes.map((route, index) => index === dispatchIndex ? route.slice(0, -1) : route);
}

export function clearRoute(routes, dispatchIndex) {
  if (routes[dispatchIndex].length === 1) return routes;
  return routes.map((route, index) => index === dispatchIndex ? route.slice(0, 1) : route);
}

export function isComplete(level, routes) {
  return level.dispatches.every(({ to }, index) => routes[index].at(-1) === to);
}
