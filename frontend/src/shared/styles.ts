/**
 * The address of one of the site's stylesheets in public/styles. Each deploy gets its own
 * version tag, so a browser never mixes a cached old stylesheet with new page code.
 */
export const styleHref = (name: string) => `/styles/${name}.css?v=${process.env.NEXT_PUBLIC_STYLE_VERSION ?? "dev"}`;
