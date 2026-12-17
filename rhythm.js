// One pass per section. Keep the first screen and reduced-motion visits still.
(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    if (reduced.matches || !window.IntersectionObserver || !Element.prototype.animate) return;

    const beat = 640;
    const swing = [0, beat * 2 / 3, beat];
    const active = new Set();
    function play(el, frames, delay = 0, duration = beat * 2) {
        const animation = el.animate(frames, {
            duration, delay, fill: 'backwards', easing: 'cubic-bezier(.32,.08,.22,1)'
        });
        active.add(animation);
        animation.onfinish = animation.oncancel = () => active.delete(animation);
    }

    const lift = [
        { transform: 'translateY(32px)' },
        { transform: 'translateY(-4px)', offset: .68 },
        { transform: 'translateY(0)' }
    ];
    const reveal = [
        { clipPath: 'inset(0 0 100% 0 round 18px)' },
        { clipPath: 'inset(0 0 0 0 round 18px)' }
    ];

    const observer = new IntersectionObserver(entries => {
        const rows = new Map();
        for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const el = entry.target;
            observer.unobserve(el);
            el.classList.remove("rhythm-pending");
            if (entry.boundingClientRect.top < 0) continue;

            if (el.matches('.card, .artist-card')) {
                // Only stagger photos sharing a row. A phone gets one beat per card.
                const row = Math.round(entry.boundingClientRect.top);
                const column = rows.get(row) || 0;
                rows.set(row, column + 1);
                const delay = swing[column] || 0;
                play(el.querySelector('img'), reveal, delay);
                for (const text of el.querySelectorAll('h2, h3, p')) {
                    play(text, lift, delay + beat / 3);
                }
            } else if (el.matches('.banner h1, .park-quote')) {
                el.querySelectorAll('span').forEach((phrase, i) => {
                    play(phrase, [
                        { transform: 'translateY(24px) rotate(-2deg)', opacity: 0 },
                        { transform: 'translateY(-3px) rotate(.4deg)', opacity: 1, offset: .7 },
                        { transform: 'none', opacity: 1 }
                    ], swing[i]);
                });
            } else if (el.matches('.faq-text h2')) {
                play(el, [{ transform: 'translateY(14px)' }, { transform: 'none' }], 0, beat);
            } else if (el.matches('img')) {
                play(el, reveal);
            } else {
                play(el, lift, el.matches('.festival-info-text, .history-text') ? beat / 3 : 0);
            }
        }
    }, { rootMargin: "0px 0px -64px 0px" });

    const targets = document.querySelectorAll(
        '.card, .artist-card, .banner h1, .park-quote, .festival-info-img img, ' +
        '.festival-info-text, .featured-artists-title, .history-images img, ' +
        '.history-text, .faq-text h2, .lineup-container'
    );
    for (const el of targets) {
        if (el.getBoundingClientRect().top < innerHeight) continue;
        el.classList.add('rhythm-pending');
        observer.observe(el);
    }
    reduced.addEventListener('change', event => {
        if (!event.matches) return;
        observer.disconnect();
        for (const el of targets) el.classList.remove('rhythm-pending');
        for (const animation of active) animation.cancel();
    });
})();
