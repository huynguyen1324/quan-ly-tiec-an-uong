export async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: options.body ? { "Content-Type": "application/json", ...(options.headers || {}) } : options.headers
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Có lỗi xảy ra");
  return data;
}