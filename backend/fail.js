// Pakai: throw fail(400, "pesan untuk user")
export default function fail(status, message) {
  return Object.assign(new Error(message), { status });
}
