const fs   = require("fs");
const path = require("path");
const crypto = require("crypto");

module.exports = function (eleventyConfig) {
  eleventyConfig.addShortcode("inlineCSS", function () {
    return fs.readFileSync(path.join(__dirname, "assets/css/main.css"), "utf8");
  });

  // Assets are cached for a year, so their URL must change with their content
  eleventyConfig.addShortcode("assetHash", function (file) {
    return crypto.createHash("sha256").update(fs.readFileSync(path.join(__dirname, file))).digest("hex").slice(0, 10);
  });

  eleventyConfig.addFilter("dateISO", (dateObj) => {
    if (!dateObj) return '';
    return new Date(dateObj).toISOString().split('T')[0];
  });

  eleventyConfig.addFilter("readableDate", (dateObj, lang) => {
    if (!dateObj) return '';
    return new Intl.DateTimeFormat(lang === 'fr' ? 'fr-FR' : 'en-GB', {
      year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC'
    }).format(new Date(dateObj));
  });

  eleventyConfig.ignores.add("README.md");
  eleventyConfig.ignores.add("CLAUDE.md");

  // Source files (camera metadata, .xcf) stay in the repo but are not published
  eleventyConfig.addPassthroughCopy("img", {
    filter: (file) => !/(^|[\\/])original([\\/]|$)/.test(file),
  });
  eleventyConfig.addPassthroughCopy("assets/css");
  eleventyConfig.addPassthroughCopy("assets/js");
  eleventyConfig.addPassthroughCopy("assets/fonts");
  eleventyConfig.addPassthroughCopy("manifest-fr.json");
  eleventyConfig.addPassthroughCopy("en/manifest-en.json");
  eleventyConfig.addPassthroughCopy("robots.txt");
  eleventyConfig.addPassthroughCopy("sw.js");
  eleventyConfig.addPassthroughCopy(".htaccess");

  return {
    dir: {
      input: ".",
      output: "_site",
      includes: "_includes",
      data: "_data",
      layouts: "_layouts",
    },
    templateFormats: ["njk", "md"],
    htmlTemplateEngine: "njk",
  };
};
