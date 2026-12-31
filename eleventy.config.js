import { DateTime } from "luxon";
import slugify from "slugify";
import eleventyNavigationPlugin from "@11ty/eleventy-navigation";
import path from "path";
import { execSync } from 'child_process';
import pluginRss from "@11ty/eleventy-plugin-rss";
import fs from 'fs';
import markdownIt from "markdown-it";
import markdownItAnchor from "markdown-it-anchor";
import markdownItTaskLists from "markdown-it-task-lists";
import { imageSize } from "image-size";
import { fileURLToPath } from 'url';

// ES module equivalent of __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const is_production = typeof process.env.NODE_ENV === "string" && process.env.NODE_ENV === "production";

export default function (eleventyConfig) {

  eleventyConfig.on('eleventy.after', () => {
      // Concatenate the site's CSS files into a single cached stylesheet
      const cssFiles = [
        "_includes/assets/css/fonts.css",
        "_includes/assets/css/fixed-elements.css",
        "_includes/assets/css/inline.css",
        "_includes/assets/css/slideshow.css",
        "_includes/assets/css/hamburgers.css",
        "_includes/assets/css/svg-overlay.css",
        "_includes/assets/css/glightbox.min.css",
        "_includes/assets/css/timeline-two-sections.css",
        "_includes/assets/css/micromodal.css",
        "_includes/assets/css/homepage.css",
        "_includes/assets/css/horizontal-gallery.css",
        "static/webfonts/ShadowGrotesque/stylesheet.css",
      ];
      const combinedCss = cssFiles
        .filter((file) => fs.existsSync(file))
        .map((file) => fs.readFileSync(file, "utf-8"))
        .join("\n");
      const cssOutDir = path.join(__dirname, "_site/_includes/assets/css");
      fs.mkdirSync(cssOutDir, { recursive: true });
      fs.writeFileSync(path.join(cssOutDir, "site.css"), combinedCss);

      execSync(`npx pagefind --site _site --glob \"**/*.html\"`, { encoding: 'utf-8' })
    })

  eleventyConfig.addPlugin(eleventyNavigationPlugin);

  eleventyConfig.addPlugin(pluginRss);

  // https://www.11ty.dev/docs/data-deep-merge/
  eleventyConfig.setDataDeepMerge(true);

  eleventyConfig.addFilter("readableDate", (dateObj) => {
    return DateTime.fromJSDate(dateObj).toFormat("LLLL d, yyyy");
  });

  eleventyConfig.addFilter("dayNumber", (dateObj) => {
    const day = DateTime.fromJSDate(dateObj).startOf("day");
    return Math.floor(day.diff(DateTime.local(1967, 3, 2), "days").days);
  });

  eleventyConfig.addFilter("machineDate", (dateObj) => {
    return DateTime.fromJSDate(dateObj).toFormat("yyyy-MM-dd");
  });

  eleventyConfig.addFilter("justYear", (dateObj) => {
    // Handle both Date objects and ISO strings
    if (typeof dateObj === 'string') {
      // Extract year from ISO string like "2023-05-21T11:00:00.000Z"
      return dateObj.substring(0, 4);
    }
    if (dateObj instanceof Date) {
      return DateTime.fromJSDate(dateObj).toFormat("yyyy");
    }
    return dateObj; // fallback

    
  });

  eleventyConfig.addFilter("shortDate", (dateObj) => {
    return DateTime.fromJSDate(dateObj).toFormat("LLLL d");
  });

  eleventyConfig.addFilter(
    "relative",
    (page, root = "/") =>
      `${path.relative(page.filePathStem, root)}/`,
  );

  eleventyConfig.addCollection("bySize", (collectionApi) => {
    const allPosts = collectionApi.getAll();

    const countPostsByTag = new Map();
    allPosts.forEach((post) => {
      // short circuit eval sets tags to an empty array if there are no tags set
      const tags = post.data.tags || [];
      tags.forEach((tag) => {
        const count = countPostsByTag.get(tag) || 0;
        countPostsByTag.set(tag, count + 1);
      });
    });

    const sortedArray = [...countPostsByTag].sort((a, b) => b[1] - a[1]);
    return sortedArray;
  });

  eleventyConfig.addCollection("posts", function (collection) {
    const coll = collection.getFilteredByTag("post");

    for (let i = 0; i < coll.length; i++) {
      const prevPost = coll[i - 1];
      const nextPost = coll[i + 1];

      coll[i].data["prevPost"] = prevPost;
      coll[i].data["nextPost"] = nextPost;
    }

    return coll;
  });

  eleventyConfig.addCollection("notes", function (collection) {
    const allNotes = collection.getFilteredByTag("note");

    for (let i = 0; i < allNotes.length; i++) {
      const prevNote = allNotes[i - 1];
      const nextNote = allNotes[i + 1];

      allNotes[i].data["prevNote"] = prevNote;
      allNotes[i].data["nextNote"] = nextNote;
    }

    return allNotes;
  });

  eleventyConfig.addCollection("newsletter", function (collection) {
    const allNewsletters = collection.getFilteredByTag("newsletter");

    for (let i = 0; i < allNewsletters.length; i++) {
      const prevNewsletter = allNewsletters[i - 1];
      const nextNewsletter = allNewsletters[i + 1];

      allNewsletters[i].data["prevNewsletter"] = prevNewsletter;
      allNewsletters[i].data["nextNewsletter"] = nextNewsletter;
    }

    return allNewsletters;
  });

  eleventyConfig.addCollection("things i like", function (collection) {
    const allThings = collection.getFilteredByTag("things i like");

    for (let i = 0; i < allThings.length; i++) {
      const prevThing = allThings[i - 1];
      const nextThing = allThings[i + 1];

      allThings[i].data["prevThing"] = prevThing;
      allThings[i].data["nextThing"] = nextThing;
    }

    return allThings;
  });

  eleventyConfig.addCollection("Daily Drawing", function (collection) {
    const allDrawings = collection.getFilteredByTag("Daily Drawing");

    for (let i = 0; i < allDrawings.length; i++) {
      const prevDrawing = allDrawings[i - 1];
      const nextDrawing = allDrawings[i + 1];

      allDrawings[i].data["prevDrawing"] = prevDrawing;
      allDrawings[i].data["nextDrawing"] = nextDrawing;
    }

    return allDrawings;
  });

  eleventyConfig.addCollection("postsAndNotes", function (collectionApi) {
      const posts = collectionApi.getFilteredByTag("post");
      const notes = collectionApi.getFilteredByTag("note");
      const things = collectionApi.getFilteredByTag("things i like");

      // Combine and sort by date (oldest → newest)
      const combined = posts.concat(notes).concat(things).sort((a, b) => a.date - b.date);

      return combined;
    });

  eleventyConfig.addCollection("bands", function (collection) {
    return collection.getFilteredByGlob("bands/*.md").sort((a, b) => {
      return a.data.startYear - b.data.startYear;
    });
  });

  function filterTagList(tags) {
    return (tags || []).filter(
      (tag) => ["all", "nav", "post", "posts"].indexOf(tag) === -1,
    );
  }

  eleventyConfig.addFilter("filterTagList", filterTagList);

  eleventyConfig.addFilter("isFuture", (date) => new Date(date) > new Date());

  eleventyConfig.addFilter("arraySlice", (arr, start, end) => (arr || []).slice(start, end));

  eleventyConfig.addFilter("firstNonAnnouncement", (arr) =>
    [...(arr || [])].reverse().find(post => !post.data.announcement) || null);

  eleventyConfig.addFilter("prioritizeFirstImage", function(content) {
    let done = false;
    return (content || "").replace(/<img /g, function(match) {
      if (!done) { done = true; return '<img fetchpriority="high" '; }
      return match;
    });
  });

  eleventyConfig.addFilter("firstAnnouncement", (arr) =>
    [...(arr || [])].reverse().find(post => post.data.announcement) || null);

  // Create an array of all tags
  eleventyConfig.addCollection("tagList", function (collection) {
    let tagSet = new Set();
    collection.getAll().forEach((item) => {
      (item.data.tags || []).forEach((tag) => tagSet.add(tag));
    });

    return filterTagList([...tagSet]);
  });

  // Universal slug filter strips unsafe chars from URLs
  eleventyConfig.addFilter("slugify", function (str) {
    // console.log(str); use this to find empty tags if the slugify string expected error happens again
    return slugify(str, {
      lower: true,
      replacement: "-",
      remove: /[*+~.·,()'"`´%!?¿:@]/g,
    });
  });

  // Filter to get all images from a directory
  eleventyConfig.addFilter("getImagesFromDir", function(dirPath) {
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.bmp'];
    
    try {
      // Convert web path to filesystem path
      const fsPath = dirPath.startsWith('/static') 
        ? path.join(__dirname, dirPath.replace(/^\//, ''))
        : path.join(__dirname, 'static', dirPath);
      
      if (!fs.existsSync(fsPath)) {
        console.log(`Directory not found: ${fsPath}`);
        return [];
      }
      
      const files = fs.readdirSync(fsPath);
      
      return files
        .filter(file => {
          const ext = path.extname(file).toLowerCase();
          return imageExtensions.includes(ext);
        })
        .map(file => {
          const stats = fs.statSync(path.join(fsPath, file));
          // Convert back to web path
          const webPath = dirPath.startsWith('/') ? dirPath : '/static/' + dirPath;
          return {
            filename: file,
            path: webPath + (webPath.endsWith('/') ? '' : '/') + file,
            name: path.basename(file, path.extname(file)),
            ext: path.extname(file),
            created: stats.birthtime,
            modified: stats.mtime
          };
        })
        .sort((a, b) => b.created - a.created); // Sort by creation date, newest first
    } catch (err) {
      console.error(`Error reading directory ${dirPath}:`, err);
      return [];
    }
  });

  // Don't process folders with static assets e.g. images
  eleventyConfig.addPassthroughCopy("favicon.ico");
  eleventyConfig.addPassthroughCopy("static/img");
  eleventyConfig.addPassthroughCopy("static/pdf");
  eleventyConfig.addPassthroughCopy("static/audio");
  eleventyConfig.addPassthroughCopy("static/video");
  eleventyConfig.addPassthroughCopy("static/banners");
  eleventyConfig.addPassthroughCopy("static/webfonts");
  eleventyConfig.addPassthroughCopy("admin");
  eleventyConfig.addPassthroughCopy("_includes/assets/");
  eleventyConfig.addPassthroughCopy("singapore.html");

  /* YouTube facade transform - replaces iframes with click-to-play thumbnails */
  eleventyConfig.addTransform("youtube-facade", function(content) {
    if (!this.page.outputPath || !this.page.outputPath.endsWith(".html")) {
      return content;
    }
    return content.replace(
      /<iframe([^>]*)><\/iframe>/g,
      function(match, attrs) {
        var srcMatch = attrs.match(/\bsrc="([^"]*youtube\.com\/embed\/([a-zA-Z0-9_-]+)[^"]*)"/);
        if (!srcMatch) return match;
        var src = srcMatch[1];
        var videoId = srcMatch[2];
        var titleMatch = attrs.match(/\btitle="([^"]*)"/);
        var title = titleMatch ? titleMatch[1].replace(/"/g, '&quot;') : 'YouTube video';
        return '<div class="youtube-facade" data-src="' + src + '" data-title="' + title + '">'
          + '<img src="https://img.youtube.com/vi/' + videoId + '/hqdefault.jpg" alt="' + title + '" loading="lazy">'
          + '<button class="youtube-play-btn" aria-label="Play ' + title + '"></button>'
          + '</div>';
      }
    );
  });

  /* Image dimensions transform - adds explicit width/height to <img> tags to prevent CLS */
  eleventyConfig.addTransform("img-dimensions", async function (content) {
    if (!this.page.outputPath || !this.page.outputPath.endsWith(".html")) {
      return content;
    }
    // console.log("[img-dimensions] transform running for", this.page.outputPath);
    var self = this;
    var matches = [];
    var replacements = [];

    content.replace(/<img\b([^>]*)>/g, function (match, attrs) {
      // Skip images that already declare dimensions
      if (/\bwidth\s*=/i.test(attrs) && /\bheight\s*=/i.test(attrs)) {
        matches.push(match);
        replacements.push(match);
        return match;
      }
      var srcMatch = attrs.match(/\bsrc\s*=\s*"([^"]*)"/);
      if (!srcMatch) {
        matches.push(match);
        replacements.push(match);
        return match;
      }
      var src = srcMatch[1];

      // Only handle root-relative local images; skip external, data URIs, SVGs
      if (!src.startsWith("/") || src.startsWith("//") || src.startsWith("data:") || /\.svg($|\?)/i.test(src)) {
        matches.push(match);
        replacements.push(match);
        return match;
      }

      // Strip query string / fragment, then URL-decode
      var cleanSrc = src.split("?")[0].split("#")[0];
      var decoded;
      try {
        decoded = decodeURIComponent(cleanSrc);
      } catch (e) {
        matches.push(match);
        replacements.push(match);
        return match;
      }

      var fsPath = path.join(__dirname, decoded.replace(/^\//, ""));
      matches.push(match);
      replacements.push(Promise.resolve().then(function () {
        try {
          var buf = fs.readFileSync(fsPath);
          var dims = imageSize(buf);
          if (!dims || !dims.width || !dims.height) return match;
          return '<img width="' + dims.width + '" height="' + dims.height + '"' + attrs + '>';
        } catch (e) {
         // console.log("[img-dimensions] FAILED for", fsPath, "-", e && e.message, "- exists:", fs.existsSync(fsPath));
          return match; // missing file or unsupported format - leave tag alone
        }
      }));
      return match;
    });

    var resolved = await Promise.all(replacements);
    for (var i = 0; i < matches.length; i++) {
      content = content.replace(matches[i], resolved[i]);
    }
    return content;
  });

  /* Homepage responsive images - srcset via Netlify Image CDN (resizes + serves webp/avif automatically).
     Only runs on Netlify builds because /.netlify/images does not exist in local dev. Must stay after img-dimensions. */
  eleventyConfig.addTransform("homepage-responsive-images", function (content) {
    if (!process.env.NETLIFY || this.page.url !== "/" || !(this.page.outputPath || "").endsWith(".html")) {
      return content;
    }
    var cdn = function (src, w) {
      return "/.netlify/images?url=" + encodeURIComponent(src) + "&amp;w=" + w;
    };
    return content.replace(/<img\b([^>]*)>/g, function (match, attrs) {
      if (/\bsrcset\s*=/i.test(attrs)) return match;
      var srcMatch = attrs.match(/\bsrc\s*=\s*"([^"]*)"/);
      if (!srcMatch) return match;
      var src = srcMatch[1];
      if (!/^\/static\/img\/.+\.(jpe?g|png|webp)$/i.test(src)) return match;
      var isThumb = /\bloading="lazy"/i.test(attrs);
      var widths = isThumb ? [320, 480, 640, 800] : [400, 640, 768, 1024, 1536];
      var sizes = isThumb ? "(max-width: 600px) 100vw, 400px" : "(max-width: 768px) 100vw, 768px";
      var srcset = widths.map(function (w) { return cdn(src, w) + " " + w + "w"; }).join(", ");
      var newAttrs = attrs.replace(srcMatch[0], 'src="' + cdn(src, isThumb ? 480 : 768) + '" srcset="' + srcset + '" sizes="' + sizes + '"');
      return "<img" + newAttrs + ">";
    });
  });

  /* Markdown Plugins */
  let options = {
    html: true,
    breaks: true,
    linkify: true,
    typographer: true,
  };
  let opts = {
    permalink: false,
  };

  eleventyConfig.setLibrary(
    "md",
    markdownIt(options).use(markdownItAnchor, opts).use(markdownItTaskLists),
  );

  return {
    incremental: process.env.ELEVENTY_RUN_MODE === "serve" || process.env.ELEVENTY_RUN_MODE === "watch",
    templateFormats: ["md", "njk", "html", "liquid"],
    pathPrefix: "/",
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
    dataTemplateEngine: "njk",
    dir: {
      input: ".",
      includes: "_includes",
      data: "_data",
      output: "_site",
    },
  };
};
