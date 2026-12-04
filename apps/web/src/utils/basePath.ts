// next/image, plain <img> and window.location do not prepend the configured basePath.
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const withBasePath = (path: string) => `${basePath}${path}`;
