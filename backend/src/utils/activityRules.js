export const ACTIVITY_POINTS = Object.freeze({
 homepage_visit: 5,
 product_page_visit: 10,
 pricing_page_visit: 20,
 brochure_download: 15,
 contact_form_submission: 30,
 repeated_visit: 10
});

export const ACTIVITY_EVENT_TYPES = Object.freeze(Object.keys(ACTIVITY_POINTS));
export const CLIENT_ACTIVITY_TYPES = Object.freeze([
 "homepage_visit",
 "product_page_visit",
 "pricing_page_visit",
 "brochure_download",
 "contact_form_submission"
]);
export const ACTIVITY_PAGES = Object.freeze(["home", "product", "pricing", "about", "contact", "brochure"]);

export const EVENT_PAGE = Object.freeze({
 homepage_visit: "home",
 product_page_visit: "product",
 pricing_page_visit: "pricing",
 brochure_download: "brochure",
 contact_form_submission: "contact"
});
