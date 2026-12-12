import { createCn } from "cn/config";

/**
 * Class merger that knows Closely's custom type scale, radii and shadows
 * (see globals.css). Without this, `text-caption` is mistaken for a text
 * colour and dropped when merged with e.g. `text-warning`. Always import
 * `cn` from here, not from "cn".
 */
export const cn = createCn({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "display",
            "headline",
            "title",
            "title-sm",
            "heading",
            "subheading",
            "body",
            "prose",
            "label",
            "meta",
            "caption",
            "metric",
            "button",
            "button-lg",
            "mono-meta",
          ],
        },
      ],
      rounded: [{ rounded: ["badge", "control", "card", "dialog"] }],
      "rounded-r": [{ "rounded-r": ["badge", "control", "card", "dialog"] }],
      shadow: [{ shadow: ["popover", "dialog"] }],
    },
  },
});
