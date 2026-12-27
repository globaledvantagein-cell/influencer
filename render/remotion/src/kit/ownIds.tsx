import React, { createContext, useContext, useId } from "react";

/**
 * Ids of clips, gradients and re-used groups that belong to one copy of an object only. An svg id counts for the whole
 * page: when an object stands on it twice (a transition, the copies of the camera blur), the second copy would take the
 * clip of the first, which shows another moment. So every copy gets a word of its own in front of its ids.
 *
 * In a drawing: write `<Own.clipPath id="lens">`, `<Own.g clipPath="url(#lens)">`, `<Own.use href="#lens">` with plain
 * names. It works in drawings kept in a constant as well, because the word is put in when they are shown.
 * `<OwnIds>` stands around the drawing once, in SceneObject.
 */
const Word = createContext("");

export const OwnIds: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const word = useId().replace(/[^a-zA-Z0-9]/g, ""); // useId has signs that do not work inside url(#…)
  return <Word.Provider value={`k${word}-`}>{children}</Word.Provider>;
};

type Tag = "circle" | "clipPath" | "ellipse" | "filter" | "g" | "image" | "line" | "linearGradient" | "mask" | "path" | "pattern" | "polygon" | "polyline" | "radialGradient" | "rect" | "svg" | "symbol" | "text" | "textPath" | "use";
const TAGS: Tag[] = ["circle", "clipPath", "ellipse", "filter", "g", "image", "line", "linearGradient", "mask", "path", "pattern", "polygon", "polyline", "radialGradient", "rect", "svg", "symbol", "text", "textPath", "use"];

const renameIds = (props: Record<string, unknown>, word: string) =>
  Object.fromEntries(
    Object.entries(props).map(([key, value]) => {
      if (typeof value !== "string") return [key, value];
      if (key === "id") return [key, word + value];
      if (key === "href") return [key, value.replace(/^#/, `#${word}`)];
      return [key, value.replace(/url\(#/g, `url(#${word}`)];
    }),
  );
const createOwn = (tag: Tag) => {
  const OwnTag = (props: Record<string, unknown>) => React.createElement(tag, renameIds(props, useContext(Word)));
  OwnTag.displayName = `Own.${tag}`;
  return OwnTag;
};

export const Own = Object.fromEntries(TAGS.map((tag) => [tag, createOwn(tag)])) as unknown as { [K in Tag]: React.FC<React.SVGProps<SVGElementTagNameMap[K & keyof SVGElementTagNameMap]>> };
