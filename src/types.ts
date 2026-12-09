/** Page metadata for `BaseHead` and layouts. */
export interface SeoProps {
  /** Page title. The site name is appended. */
  title?: string;
  /** Page and social description. Defaults to the Site Settings SEO description. */
  description?: string;
  /** Social image. Defaults to `/og-image.jpg`. */
  image?: string;
  /** Open Graph type. */
  type?: "website" | "article";
  /** Override `NOINDEX_ROUTES` for this page's robots tag. */
  noindex?: boolean;
  /** What kind of page this is, so search engines can describe it correctly. */
  schemaType?:
    /** A standard page. The safe default. */
    | "WebPage"
    /** Tells search engines this page is about your company or team. */
    | "AboutPage"
    /** Tells search engines this is where people contact you. */
    | "ContactPage"
    /** A page that lists things, like a blog index or product category. */
    | "CollectionPage"
    /** A news-style or long-form article. Includes the headline and social image. */
    | "Article"
    /** A blog post. Includes the headline and social image. */
    | "BlogPosting"
    /** A page of questions and answers. Search engines ignore it unless you also pass the questions through `schema`. */
    | "FAQPage";
  /**
   * Advanced override for the extra information search engines read about the
   * page. Leave it out to use the automatic version. An object adds to or
   * replaces parts of it, an array replaces it, and `false` turns it off.
   * Skipped on noindex pages.
   */
  schema?: Record<string, unknown> | Record<string, unknown>[] | false;
}

/** One gallery image as sent to the browser, cropped and resized for display. */
export interface GalleryImage {
  src: string;
  /** The same crop at each size up to `width`, so the browser can pick one for the screen. */
  srcset: string;
  /** The same crop at a larger size, swapped in when the image is focused. */
  fullSrc: string;
  width: number;
  height: number;
  /** Services provided. Empty when the image has none. */
  services: string[];
  /** Site path of a clip the size of the still, played over it when it's focused. */
  video?: string;
}
