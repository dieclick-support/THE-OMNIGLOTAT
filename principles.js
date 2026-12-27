(() => {
	const stage = document.querySelector('#principles .stage');
	const blocks = [...document.querySelectorAll('#principles .principle')];
	if (!stage || !blocks.length) {
		console.warn('shuffle: .stage or .principle not found');
		return;
	}
	console.log('shuffle: running,', blocks.length, 'sections');

	const img = stage.querySelector('img');
	const extra = (stage.dataset.extra || '').split(',').map(s => s.trim()).filter(Boolean);
	const pool = [...blocks.map(b => b.dataset.img), ...extra];
	let cache; // preloaded once the page has finished loading
	const preload = () => (cache = pool.map(src => Object.assign(new Image(), { src })));
	document.readyState === 'complete' ? preload() : addEventListener('load', preload, { once: true });

	const FLIPS = 10;
	const SPEED = 70;
	const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
	let active = blocks[0];
	let timer;

	function show(block) {
		if (block === active) return;
		active = block;
		clearTimeout(timer);
		let n = reduced ? FLIPS : 0;
		let last = img.getAttribute('src');
		(function tick() {
			if (n++ >= FLIPS) {
				img.src = block.dataset.img;
				img.alt = block.dataset.alt || '';
				return;
			}
			const options = pool.filter(src => src !== last);
			last = options[Math.floor(Math.random() * options.length)] || pool[0];
			img.src = last;
			timer = setTimeout(tick, SPEED);
		})();
	}

	// the active section is the last one whose top passed 60% of the screen
	function check() {
		const line = innerHeight * 0.6;
		let current = blocks[0];
		blocks.forEach(b => {
			if (b.getBoundingClientRect().top <= line) current = b;
		});
		show(current);
	}

	// capture: true also catches scrolling inside a wrapper or body
	document.addEventListener('scroll', check, { capture: true, passive: true });
	addEventListener('resize', check);
	check();
})();