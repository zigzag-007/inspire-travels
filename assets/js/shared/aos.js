// Reveal each marked element once while keeping the existing CSS timings.
(function() {
    'use strict';

    window.AOSModule = {
        init: function() {
            const elements = document.querySelectorAll('[data-aos]');
            const motion = window.matchMedia('(min-width: 768px) and (prefers-reduced-motion: no-preference)');
            const reveal = element => element.classList.add('aos-animate');

            if (!window.IntersectionObserver || !motion.matches) {
                elements.forEach(reveal);
                return;
            }

            document.body.dataset.aosDuration = '1000';
            document.body.dataset.aosEasing = 'ease-out-cubic';
            document.body.dataset.aosDelay = '0';

            // Match the previous offset without polling document positions on scroll.
            const observer = new window.IntersectionObserver(entries => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) show(entry.target);
                });
            }, { rootMargin: '0px 0px -120px 0px' });

            function show(element) {
                reveal(element);
                observer.unobserve(element);
            }

            const start = () => elements.forEach(element => {
                if (element.classList.contains('aos-animate')) return;
                element.classList.add('aos-init');
                observer.observe(element);
            });

            // The first entrance should play when the loading overlay leaves.
            if (document.getElementById('loading') && window.PreloaderModule && !window.PreloaderModule.completed) {
                document.addEventListener('app-loaded', start, { once: true });
            } else {
                start();
            }

            // A link reached by keyboard should be visible even near the viewport edge.
            document.addEventListener('focusin', event => {
                for (let element = event.target.closest('[data-aos]'); element; element = element.parentElement.closest('[data-aos]')) {
                    show(element);
                }
            });

            const onMotionChange = () => {
                if (!motion.matches) elements.forEach(show);
            };
            if (motion.addEventListener) motion.addEventListener('change', onMotionChange);
            else if (motion.addListener) motion.addListener(onMotionChange);
        }
    };
})();
