import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { restaurantGuideLinks, restaurantGuideParagraph } from "./restaurant-keyword-links";
import { RESTAURANT_GUIDES } from "./restaurant-guides";

describe("internlänkar i Restaurangbokens guider", () => {
  it("varje guide länkar till schemaläggningssidan med ankartexten schemaläggning för restaurang", () => {
    for (const g of RESTAURANT_GUIDES) assert.match(restaurantGuideParagraph(g), /\[schemaläggning för restaurang\]\(\/schemalaggning-restaurang\)/, g.slug);
  });
  it("varje guide länkar till /personalliggare-restaurang", () => {
    for (const g of RESTAURANT_GUIDES) assert.match(restaurantGuideParagraph(g), /\[personalliggare för restaurang\]\(\/personalliggare-restaurang\)/, g.slug);
  });
  it("guider om tidrapportering och lön länkar till OB-sidan", () => {
    assert.ok(restaurantGuideLinks({ slug: "tidrapportering-restaurang-loneunderlag", title: "Tidrapportering i restaurang" }).includes("ob"));
  });
  it("schemaguider länkar till schemamallen", () => {
    assert.match(restaurantGuideParagraph({ slug: "schemalaggning-restaurang-publicera-veckan", title: "Veckoschema" }), /\(\/schemamall-restaurang\)/);
  });
  it("kontrollavgiftsguiden länkar inte till OB-sidan", () => {
    assert.ok(!restaurantGuideLinks({ slug: "kontrollavgift-personalliggare-restaurang", title: "Kontrollavgift för personalliggare i restaurang" }).includes("ob"));
  });
});
