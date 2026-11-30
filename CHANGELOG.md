# Changelog

## 2.2.2 (2026-12-01)

### Site updates

- Added a Travel FAQ and a Privacy Policy with the shared header, mobile menu, and footer.
- Added a branded 404 page and a server error fallback. The footer now includes a direct link to the XML sitemap.

### Reliability

- Added content based cache keys to production scripts and styles so a new page loads its matching assets.
- Updated deployment checks for versioned asset URLs and added browser coverage for the help pages and their links.

[Compare with 2.2.1](https://github.com/zigzag-007/inspire-travels/compare/9f88868...d0c69c1)

## 2.2.1 (2026-11-30)

### Site updates

- Refined the homepage offers, tour packages, destinations, gallery, and trip planning sections. Tour cards now use an Explore link.
- Enlarged the logo in the scrolled header and made navigation highlight the section in view. Improved keyboard access and added smooth wheel scrolling that respects reduced motion.

### Fixes

- Kept both edges of the Offers carousel filled during autoplay and rapid pagination, including jumps from the seventh dot to the third.
- Separated tour collection titles from their breadcrumbs, corrected safari poster assignments, and preserved usable Gallery lightbox navigation.

### Performance and reliability

- Reduced icon font and carousel downloads, removed unused scripts, and limited GSAP and ScrollTrigger to tour collection routes.
- Reduced rendering work while scrolling through About, the homepage Gallery, and the footer.
- Added responsive production images, prerendered route content, and offline recovery for previously visited pages.

[Compare with 2.2.0](https://github.com/zigzag-007/inspire-travels/compare/v2.2.0...403bd7c)
