import { createCn } from "cn/config";

/**
 * Class merger that knows CallProof's custom type scale (see globals.css).
 * Without this, `text-caption` is mistaken for a text colour and dropped when
 * merged with e.g. `text-warning`. Always import `cn` from here, not from "cn".
 */
export const cn = createCn({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "display",
            "display-sm",
            "landing-h2",
            "landing-h2-sm",
            "page-title",
            "section-title",
            "card-title",
            "body",
            "body-lg",
            "prose",
            "label",
            "meta",
            "caption",
            "metric",
            "button",
          ],
        },
      ],
    },
  },
});
