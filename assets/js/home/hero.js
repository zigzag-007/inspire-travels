// Hero Module - Manages hero carousel, animations, and touch interactions
// Author: Zig Zag AI
// Description: Handles hero section background carousel, animations, and user interactions

(function() {
    'use strict';

    window.HeroModule = {
        // Hero background images for carousel
        heroImages: [
                  "assets/img/heroes/Sigiriya_Rock_Fortress_Sri_Lanka_4K.jpg",
                  "assets/img/heroes/Ella_Nine_Arch_Bridge_Sri_Lanka_4K.jpg",
                  "assets/img/heroes/Colombo_Sri_Lanka_Cityscape_4K.jpg",
                  "assets/img/heroes/Yapahuwa_Rock_Fortress_Sri_Lanka_4K.jpg"
        ],

        currentImageIndex: 0,
        heroSection: null,
        bg1: null,
        bg2: null,
        activeBg: 1,
        carouselTimer: null,
        heroObserver: null,
        heroVisible: !window.IntersectionObserver,
        pageActive: true,
        carouselDelay: 16000,
        reduceMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,

        init: function() {
            if (window.ImageAssetsModule) this.heroImages = this.heroImages.map(src => window.ImageAssetsModule.background(src));
            this.heroSection = document.getElementById('home');
            this.bg1 = document.getElementById('hero-bg-1');
            this.bg2 = document.getElementById('hero-bg-2');
            this.initHeroBackground();
            this.startHeroCarousel();
            this.initHeroIndicators();
            this.initTouchSupport();
            this.scheduleNextImagePreload();
            this.optimizeHeroPerformance();
            this.initScrollDepthEffect();
            this.observeHeroVisibility();
            this.bindVisibilityControl();
        },

        // Initialize hero background
        initHeroBackground: function() {
            if (this.bg1) {
                this.bg1.style.backgroundImage = `linear-gradient(rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.4)), url('${this.heroImages[this.currentImageIndex]}')`;
            }
        },

        // Optimize hero section for better performance
        optimizeHeroPerformance: function() {
            if (this.bg1 && this.bg2) {
                this.bg1.style.backfaceVisibility = 'hidden';
                this.bg2.style.backfaceVisibility = 'hidden';
            }
        },

        // Hero image carousel
        startHeroCarousel: function() {
            if (this.reduceMotion || this.carouselTimer || document.hidden || !this.pageActive || !this.heroVisible) return;

            this.carouselTimer = setInterval(() => {
                this.currentImageIndex = (this.currentImageIndex + 1) % this.heroImages.length;
                this.updateHeroBackground();
                this.updateHeroIndicators();
            }, this.carouselDelay);
        },

        restartHeroCarousel: function() {
            if (this.carouselTimer) {
                clearInterval(this.carouselTimer);
                this.carouselTimer = null;
            }
            this.startHeroCarousel();
        },

        bindVisibilityControl: function() {
            document.addEventListener('visibilitychange', () => {
                this.syncHeroCarousel();
            });
            window.addEventListener('pagehide', () => {
                this.pageActive = false;
                this.syncHeroCarousel();
            });
            window.addEventListener('pageshow', () => {
                this.pageActive = true;
                this.syncHeroCarousel();
            });
            const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
            const handleMotionChange = event => {
                this.reduceMotion = event.matches;
                this.syncHeroCarousel();
            };
            if (motionPreference.addEventListener) motionPreference.addEventListener('change', handleMotionChange);
            else if (motionPreference.addListener) motionPreference.addListener(handleMotionChange);
        },

        syncHeroCarousel: function() {
            if (this.reduceMotion || document.hidden || !this.pageActive || !this.heroVisible) {
                if (this.carouselTimer) clearInterval(this.carouselTimer);
                this.carouselTimer = null;
                return;
            }
            this.startHeroCarousel();
        },

        // Pause image changes until the hero is near the viewport.
        observeHeroVisibility: function() {
            if (!this.heroSection || !window.IntersectionObserver) return;

            this.heroObserver = new window.IntersectionObserver((entries) => {
                this.heroVisible = Boolean(entries[0] && entries[0].isIntersecting);
                this.syncHeroCarousel();
            }, { threshold: 0.01 });
            this.heroObserver.observe(this.heroSection);
        },

        // Update hero background with smooth transition
        updateHeroBackground: function() {
            const nextImage = this.heroImages[this.currentImageIndex];

            if (this.activeBg === 1) {
                if (this.bg2 && this.bg1) {
                    // Set image on the inactive layer
                    this.bg2.style.backgroundImage = `linear-gradient(rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.4)), url('${nextImage}')`;

                    // Perform crossfade and zoom transition
                    this.bg2.classList.remove('hero-bg-inactive');
                    this.bg2.classList.add('hero-bg-active');

                    this.bg1.classList.remove('hero-bg-active');
                    this.bg1.classList.add('hero-bg-inactive');
                }
                this.activeBg = 2;
            } else {
                if (this.bg1 && this.bg2) {
                    // Set image on the inactive layer
                    this.bg1.style.backgroundImage = `linear-gradient(rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.4)), url('${nextImage}')`;

                    // Perform crossfade and zoom transition
                    this.bg1.classList.remove('hero-bg-inactive');
                    this.bg1.classList.add('hero-bg-active');

                    this.bg2.classList.remove('hero-bg-active');
                    this.bg2.classList.add('hero-bg-inactive');
                }
                this.activeBg = 1;
            }

            this.scheduleNextImagePreload();
        },

        // Update hero indicators
        updateHeroIndicators: function() {
            const indicators = document.querySelectorAll('.hero-indicator');
            indicators.forEach((indicator, index) => {
                if (index === this.currentImageIndex) {
                    indicator.classList.add('bg-white', 'scale-125');
                    indicator.classList.remove('bg-white/50');
                } else {
                    indicator.classList.remove('bg-white', 'scale-125');
                    indicator.classList.add('bg-white/50');
                }
            });
        },

        // Initialize hero indicator click handlers
        initHeroIndicators: function() {
            document.querySelectorAll('.hero-indicator').forEach((indicator, index) => {
                indicator.addEventListener('click', () => {
                    this.currentImageIndex = index;
                    this.updateHeroBackground();
                    this.updateHeroIndicators();
                    this.restartHeroCarousel();
                });
            });
        },

        // Hero animations
        initHeroAnimations: function() {
            const heroContent = document.querySelector('.hero-content');
            const statsCards = document.querySelectorAll('.stats-card');

            if (heroContent) {
                heroContent.classList.remove('opacity-0', 'translate-y-8');
                heroContent.classList.add('opacity-100', 'translate-y-0');
            }

            // Animate stats cards with delay
            statsCards.forEach((card, index) => {
                setTimeout(() => {
                    card.classList.remove('opacity-0', 'translate-y-4');
                    card.classList.add('opacity-100', 'translate-y-0');
                }, 500 + (index * 200));
            });
        },

        // Add touch/swipe support for mobile hero carousel
        initTouchSupport: function() {
            if (!this.heroSection) return;

            this.touchStartX = 0;
            this.touchEndX = 0;

            this.heroSection.addEventListener('touchstart', (e) => {
                this.touchStartX = e.changedTouches[0].screenX;
            });

            this.heroSection.addEventListener('touchend', (e) => {
                this.touchEndX = e.changedTouches[0].screenX;
                this.handleSwipe();
            });
        },

        handleSwipe: function() {
            const swipeThreshold = 50;
            const swipeDistance = this.touchEndX - this.touchStartX;

            if (Math.abs(swipeDistance) > swipeThreshold) {
                if (swipeDistance > 0) {
                    // Swipe right - previous image
                    this.currentImageIndex = (this.currentImageIndex - 1 + this.heroImages.length) % this.heroImages.length;
                } else {
                    // Swipe left - next image
                    this.currentImageIndex = (this.currentImageIndex + 1) % this.heroImages.length;
                }
                this.updateHeroBackground();
                this.updateHeroIndicators();
                this.restartHeroCarousel();
            }
        },

        // Load only the next slide while the browser is idle.
        scheduleNextImagePreload: function() {
            const preload = () => {
                if (document.hidden || !this.heroVisible || this.reduceMotion) return;
                const nextIndex = (this.currentImageIndex + 1) % this.heroImages.length;
                this.nextImagePreload = new Image();
                this.nextImagePreload.decoding = 'async';
                this.nextImagePreload.src = this.heroImages[nextIndex];
            };

            // Give the first screen time to settle before requesting another photo.
            setTimeout(preload, 12000);
        },

        // Classic Parallax Scroll Effect & Interactive Mouse Sway
        initScrollDepthEffect: function() {
            if (!this.heroSection) return;
            const bgWrapper = document.getElementById('hero-bg-wrapper');
            let visible = !window.IntersectionObserver;
            let ticking = false;

            // Only the visible hero still has scroll driven decoration.
            const onScroll = () => {
                ticking = false;
                if (!visible || !bgWrapper) return;
                bgWrapper.style.transform = this.reduceMotion ? '' : `translate3d(0, ${window.scrollY * 0.4}px, 0)`;
            };

            const requestUpdate = () => {
                if (!ticking) {
                    window.requestAnimationFrame(onScroll);
                    ticking = true;
                }
            };

            if (window.IntersectionObserver) {
                const observer = new window.IntersectionObserver(([entry]) => {
                    visible = entry.isIntersecting;
                    this.heroSection.classList.toggle('is-depth-visible', visible);
                    if (visible) requestUpdate();
                });
                observer.observe(this.heroSection);
            }
            window.addEventListener('scroll', () => {
                if (visible) requestUpdate();
            }, { passive: true });

            // 5. Lerped Mousemove Listener for Silk-Smooth Interactive Canopy Sway (with Inertia)
            const allowMouseSway = window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
                !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            if (!allowMouseSway) return;

            let targetMouseX = 0;
            let targetMouseY = 0;
            let currentMouseX = 0;
            let currentMouseY = 0;
            let rafId = null;
            const self = this;

            this.heroSection.addEventListener('mousemove', (e) => {
                if (this.reduceMotion) return;
                targetMouseX = (e.clientX / window.innerWidth) - 0.5;
                targetMouseY = (e.clientY / window.innerHeight) - 0.5;

                if (!rafId) {
                    rafId = window.requestAnimationFrame(updateLerpedMouse);
                }
            }, { passive: true });

            function updateLerpedMouse() {
                if (self.reduceMotion || !visible || document.hidden) {
                    rafId = null;
                    return;
                }
                const dx = targetMouseX - currentMouseX;
                const dy = targetMouseY - currentMouseY;

                if (Math.abs(dx) > 0.0001 || Math.abs(dy) > 0.0001) {
                    currentMouseX += dx * 0.08;
                    currentMouseY += dy * 0.08;
                    if (self.heroSection) {
                        self.heroSection.style.setProperty('--mouse-x', currentMouseX.toFixed(4));
                        self.heroSection.style.setProperty('--mouse-y', currentMouseY.toFixed(4));
                    }
                    rafId = window.requestAnimationFrame(updateLerpedMouse);
                } else {
                    rafId = null;
                }
            }
        },

    };
})();
