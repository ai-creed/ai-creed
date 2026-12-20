/** @param {HTMLElement} root */
function initPlayer(root) {
	const links = root.querySelector("[data-mars-links]");
	const episodes = new Map(
		Array.from(links.querySelectorAll("a"), (link) => [link.hreflang, link]),
	);
	const dialog = root.querySelector("dialog");
	const video = dialog.querySelector("video");
	dialog
		.querySelector("[data-mars-controls]")
		.prepend(root.querySelector("[data-mars-languages]").cloneNode(true));
	const languageButtons = root.querySelectorAll("[data-mars-language]");
	const titles = root.querySelectorAll("[data-mars-title]");
	let language = "en";
	let loadedLanguage;
	let opener;
	let openingScroll;
	let attempt = 0;

	function playSelected() {
		const currentAttempt = ++attempt;
		if (loadedLanguage !== language) {
			if (video.hasAttribute("src")) video.pause();
			const episode = episodes.get(language);
			const track = document.createElement("track");
			track.kind = "captions";
			track.srclang = language;
			track.label = episode.dataset.trackLabel;
			track.src = episode.dataset.track;
			// Both films already include same-language captions in the picture.
			video.replaceChildren(track);
			video.src = episode.getAttribute("href");
			loadedLanguage = language;
		} else if (video.ended) {
			video.currentTime = 0;
		}
		video.play().catch(() => {
			if (dialog.open && currentAttempt === attempt) video.focus({ preventScroll: true });
		});
	}

	function closePlayer() {
		attempt++;
		video.pause();
		dialog.close();
		opener.focus({ preventScroll: true });
		window.scrollTo({ top: openingScroll, behavior: "instant" });
	}

	for (const button of languageButtons) {
		button.addEventListener("click", () => {
			if (language === button.dataset.marsLanguage) return;
			language = button.dataset.marsLanguage;
			const title = episodes.get(language).dataset.title;
			for (const control of languageButtons) {
				control.setAttribute(
					"aria-pressed",
					String(control.dataset.marsLanguage === language),
				);
			}
			for (const heading of titles) {
				heading.textContent = title;
				heading.lang = language;
			}
			dialog.setAttribute("aria-label", title);
			video.setAttribute("aria-label", title);
			dialog.lang = language;
			if (dialog.open) playSelected();
			else loadedLanguage = undefined;
		});
	}

	for (const button of root.querySelectorAll("[data-mars-open]")) {
		button.addEventListener("click", () => {
			opener = button;
			openingScroll = window.scrollY;
			dialog.showModal();
			playSelected();
		});
	}

	dialog.querySelector("[data-mars-close]").addEventListener("click", closePlayer);
	dialog.addEventListener("cancel", (event) => {
		event.preventDefault();
		closePlayer();
	});
	links.hidden = true;
	for (const element of root.querySelectorAll("[data-mars-enhanced]")) element.hidden = false;
}

document.querySelectorAll("[data-mars]").forEach(initPlayer);
