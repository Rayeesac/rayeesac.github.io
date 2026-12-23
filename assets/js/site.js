/* Rayees AC: portfolio interactions (no dependencies) */
(function () {
	'use strict';

	var root = document.documentElement;
	var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var $ = function (s, c) { return (c || document).querySelector(s); };
	var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

	/* Year ------------------------------------------------------------------ */
	var year = $('#year');
	if (year) year.textContent = new Date().getFullYear();

	/* Theme toggle ---------------------------------------------------------- */
	var themeColor = $('#themeColor');
	function syncThemeColor() {
		if (themeColor) themeColor.setAttribute('content', root.getAttribute('data-theme') === 'light' ? '#f7f5f2' : '#0b0b0f');
	}
	syncThemeColor();
	$('#themeToggle').addEventListener('click', function () {
		var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
		var apply = function () {
			root.setAttribute('data-theme', next);
			try { localStorage.setItem('theme', next); } catch (e) {}
			syncThemeColor();
		};
		if (document.startViewTransition && !reduceMotion) document.startViewTransition(apply);
		else apply();
	});

	/* Mobile menu ----------------------------------------------------------- */
	var nav = $('#nav');
	var menuBtn = $('#menuToggle');
	function setMenu(open) {
		nav.classList.toggle('open', open);
		menuBtn.setAttribute('aria-expanded', String(open));
		menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
	}
	menuBtn.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
	$$('a', nav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
	document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

	/* Header state + scroll progress --------------------------------------- */
	var header = $('.site-header');
	var progress = $('#scrollProgress');
	var ticking = false;
	/* Measure layout once (and on resize) instead of on every scroll frame,
	   so reading scrollHeight never forces a reflow during scrolling. */
	var maxScroll = 0;
	function measure() {
		maxScroll = document.documentElement.scrollHeight - window.innerHeight;
	}
	function onScroll() {
		var y = window.scrollY;
		var scrolled = y > 10;
		if (header.classList.contains('scrolled') !== scrolled) header.classList.toggle('scrolled', scrolled);
		progress.style.transform = 'scaleX(' + (maxScroll > 0 ? y / maxScroll : 0) + ')';
		ticking = false;
	}
	/* ResizeObserver fires after layout (including once on observe), so measuring
	   and the first scroll-state update both happen without forcing a reflow. */
	function measureAndUpdate() { measure(); onScroll(); }
	if ('ResizeObserver' in window) {
		new ResizeObserver(measureAndUpdate).observe(document.documentElement);
	} else {
		window.addEventListener('resize', measureAndUpdate, { passive: true });
		window.addEventListener('load', measureAndUpdate);
	}
	window.addEventListener('scroll', function () {
		if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
	}, { passive: true });

	/* Active nav link ------------------------------------------------------- */
	var links = $$('a[href^="#"]', nav);
	var sections = links.map(function (a) { return $(a.getAttribute('href')); }).filter(Boolean);
	if ('IntersectionObserver' in window) {
		var navObserver = new IntersectionObserver(function (entries) {
			entries.forEach(function (entry) {
				if (!entry.isIntersecting) return;
				links.forEach(function (a) {
					var on = a.getAttribute('href') === '#' + entry.target.id;
					a.classList.toggle('active', on);
					if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
				});
			});
		}, { rootMargin: '-45% 0px -50% 0px' });
		sections.forEach(function (s) { navObserver.observe(s); });
	}

	/* Reveal on scroll ------------------------------------------------------ */
	var revealTargets = $$('.reveal');
	if ('IntersectionObserver' in window && !reduceMotion) {
		var revealObserver = new IntersectionObserver(function (entries) {
			entries.forEach(function (entry) {
				if (entry.isIntersecting) {
					entry.target.classList.add('in');
					revealObserver.unobserve(entry.target);
				}
			});
		}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
		revealTargets.forEach(function (el, i) {
			// small stagger for siblings
			var sib = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
			el.style.transitionDelay = Math.min(sib, 5) * 70 + 'ms';
			revealObserver.observe(el);
		});
	} else {
		revealTargets.forEach(function (el) { el.classList.add('in'); });
	}

	/* Hero word rotator ----------------------------------------------------- */
	var rotator = $('#rotator');
	var words = ['scales.', 'performs.', 'delights.', 'ships.', 'lasts.'];
	if (rotator && !reduceMotion) {
		var w = 0;
		setInterval(function () {
			rotator.classList.add('out');
			setTimeout(function () {
				w = (w + 1) % words.length;
				rotator.textContent = words[w];
				rotator.classList.remove('out');
			}, 350);
		}, 2600);
	}

	/* Count-up stats -------------------------------------------------------- */
	$$('[data-from-year]').forEach(function (el) {
		el.setAttribute('data-count', String(new Date().getFullYear() - parseInt(el.getAttribute('data-from-year'), 10)));
	});
	function countUp(el) {
		var target = parseFloat(el.getAttribute('data-count'));
		var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
		if (reduceMotion || isNaN(target)) { el.textContent = target.toFixed(decimals); return; }
		var start = null, dur = 1400;
		function step(t) {
			if (!start) start = t;
			var p = Math.min((t - start) / dur, 1);
			var eased = 1 - Math.pow(1 - p, 3);
			el.textContent = (target * eased).toFixed(decimals);
			if (p < 1) requestAnimationFrame(step);
		}
		requestAnimationFrame(step);
	}
	var counters = $$('[data-count]');
	if ('IntersectionObserver' in window) {
		var countObserver = new IntersectionObserver(function (entries) {
			entries.forEach(function (entry) {
				if (entry.isIntersecting) { countUp(entry.target); countObserver.unobserve(entry.target); }
			});
		}, { threshold: 0.6 });
		counters.forEach(function (c) { countObserver.observe(c); });
	} else {
		counters.forEach(countUp);
	}

	/* Stack filter ---------------------------------------------------------- */
	var tabs = $$('.stack-tabs button');
	var items = $$('#stackGrid li');
	tabs.forEach(function (tab) {
		tab.addEventListener('click', function () {
			var f = tab.getAttribute('data-filter');
			tabs.forEach(function (t) { t.setAttribute('aria-pressed', String(t === tab)); });
			items.forEach(function (li) {
				li.classList.toggle('dim', f !== 'all' && li.getAttribute('data-cat').split(' ').indexOf(f) === -1);
			});
		});
	});
})();
