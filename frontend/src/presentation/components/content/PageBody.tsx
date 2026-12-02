import parse, { Element, type HTMLReactParserOptions } from "html-react-parser";
import { localizeHref } from "@/application/use-cases/site-links";
import type { Directory as DirectoryData } from "@/domain/entities/directory";
import type { Locale } from "@/domain/locale";
import { Directory, type DirectoryWords } from "../directory/Directory";

export interface DirectoryWidgetData {
  mode: string;
  data: DirectoryData;
  words: DirectoryWords;
  returnNames: Record<string, string>;
}

/** Directory modes a page body asks for (<div data-widget="directory" data-mode="…">). */
export function directoryModes(html: string): string[] {
  return [...html.matchAll(/data-widget="directory"\s+data-mode="([a-z0-9-]+)"/g)].map((m) => m[1]!);
}

/**
 * Turns a stored page body into React: links get the reader's language, the directory
 * placeholder becomes the live directory, and anything executable is dropped.
 */
export function PageBody({ html, locale, directories }: { html: string; locale: Locale; directories: DirectoryWidgetData[] }) {
  const options: HTMLReactParserOptions = {
    replace(node) {
      if (!(node instanceof Element)) return;
      if (["script", "iframe", "object", "embed"].includes(node.name)) return <></>;
      for (const name of Object.keys(node.attribs)) if (/^on/i.test(name)) delete node.attribs[name];
      // React spells this one in camel case.
      if (node.attribs.fetchpriority) {
        node.attribs.fetchPriority = node.attribs.fetchpriority;
        delete node.attribs.fetchpriority;
      }
      if (node.attribs["data-widget"] === "directory") {
        const d = directories.find((x) => x.mode === node.attribs["data-mode"]);
        return d ? <Directory locale={locale} mode={d.mode} data={d.data} words={d.words} returnNames={d.returnNames} /> : <></>;
      }
      const href = node.attribs.href;
      if (node.name === "a" && href) {
        if (/^\s*javascript:/i.test(href)) node.attribs.href = "#";
        else node.attribs.href = localizeHref(href, locale);
        return undefined;
      }
      return undefined;
    },
  };
  return <>{parse(html, options)}</>;
}

