export function getAdminRoute(): string {
  const route = process.env.PAYLOAD_ADMIN_ROUTE
  if (!route) throw new Error('Thiếu biến môi trường PAYLOAD_ADMIN_ROUTE')
  return route
}
