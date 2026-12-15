const LIGHTBOX_ANIM_DURATION = 600;
var lightboxSlideIndex = 0;
var lightboxSlides = [];
var lightboxImageRequest = 0;

function lightboxSetLoading(loading) {
	document.getElementById('lightboxLoading').classList.toggle('hidden', !loading);
	lightboxImg.setAttribute('aria-busy', loading ? 'true' : 'false');
}

document.addEventListener('DOMContentLoaded', function() {
	var elements = gallery.querySelectorAll('.photo-item, .video-item');
	for(i = 0; i < elements.length; i ++) {
		elements[i].addEventListener('click', function(e) {
			e.preventDefault();
			this.style.transform = '';

			// get all images in gallery
			var elements = gallery.querySelectorAll('.photo-item img, .video-item video');
			//elements = Array.prototype.slice.call(elements, 0);
			lightboxSlides = [];
			for(var i = 0; i < elements.length; i++) {
				lightboxSlides.push(elements[i]);
				if(elements[i].parentNode == this) {
					lightboxSlideIndex = i;
				}
			}
			// Clear the previous session's image before opening a new one.
			lightboxImg.onload = null;
			lightboxImg.onerror = null;
			lightboxImg.removeAttribute('src');
			lightboxNext(0);
			lightboxShow(this);
		});
	}
}, false);
document.addEventListener('keydown', function(event) {
	// arrow left + arrow right - prev/next image
	if((event.which || event.keyCode) == 37) {
		if(lightbox.style.display == 'block') lightboxNext(-1, true);
	}
	if((event.which || event.keyCode) == 39) {
		if(lightbox.style.display == 'block') lightboxNext(1, true);
	}
	// esc - close lightbox
	if((event.which || event.keyCode) == 27) {
		lightboxClose();
	}
});
var mouseMoveTimeout = null;
var showLightboxControls = function() {
	lightboxTop.classList.add('visible');
	clearTimeout(mouseMoveTimeout);
	mouseMoveTimeout = setTimeout(function(e){ lightboxTop.classList.remove('visible'); }, 2000);
}
document.addEventListener('mousemove', showLightboxControls);
document.addEventListener('touchend', showLightboxControls);

// swipe left/right - next/prev image
const LIGHTBOX_SWIPE_MIN_DISTANCE = 50; // px
const LIGHTBOX_SWIPE_MAX_DURATION = 800; // ms
var lightboxSwipeStart = null;
document.addEventListener('DOMContentLoaded', function() {
	lightbox.addEventListener('touchstart', function(e) {
		lightboxSwipeStart = null;
		// ignore multi-touch gestures (pinch zoom)
		if(e.touches.length != 1) return;
		// ignore while zoomed in, the user wants to pan
		if(window.visualViewport && window.visualViewport.scale > 1) return;
		// ignore touches on the native video controls (e.g. seek bar)
		if(e.target.tagName == 'VIDEO') {
			let rect = e.target.getBoundingClientRect();
			if(e.touches[0].clientY > rect.bottom - 80) return;
		}
		lightboxSwipeStart = { x: e.touches[0].clientX, y: e.touches[0].clientY, time: Date.now() };
	}, { passive: true });
	lightbox.addEventListener('touchmove', function(e) {
		// a second finger was added, so this is no swipe
		if(e.touches.length != 1) lightboxSwipeStart = null;
	}, { passive: true });
	lightbox.addEventListener('touchend', function(e) {
		if(!lightboxSwipeStart || e.changedTouches.length != 1) return;
		let dx = e.changedTouches[0].clientX - lightboxSwipeStart.x;
		let dy = e.changedTouches[0].clientY - lightboxSwipeStart.y;
		let duration = Date.now() - lightboxSwipeStart.time;
		lightboxSwipeStart = null;
		if(duration > LIGHTBOX_SWIPE_MAX_DURATION) return;
		if(Math.abs(dx) < LIGHTBOX_SWIPE_MIN_DISTANCE) return;
		// mainly horizontal movement only, so vertical scrolling is not affected
		if(Math.abs(dx) < Math.abs(dy) * 1.5) return;
		if(lightboxSlides.length < 2) return;
		lightboxNext(dx < 0 ? 1 : -1, true);
	}, { passive: true });
	lightbox.addEventListener('touchcancel', function() {
		lightboxSwipeStart = null;
	}, { passive: true });
}, false);

function formatSeconds(totalSeconds) {
	hours = Math.floor(totalSeconds / 3600);
	totalSeconds %= 3600;
	minutes = Math.floor(totalSeconds / 60);
	seconds = Math.round(totalSeconds % 60); // Math.round() for mobile Safari, the new Internet Explorer...
	return pad(hours,1)+':'+pad(minutes,2)+':'+pad(seconds,2);
}
function pad(num, size) {
	num = num.toString();
	while (num.length < size) num = '0' + num;
	return num;
}

function lightboxShow(element) {
	if(lightboxSlides.length > 1) {
		btnLightboxNext.classList.remove('hidden');
		btnLightboxPrev.classList.remove('hidden');
		btnLightboxSlideshowPlay.classList.remove('hidden');
	} else {
		btnLightboxNext.classList.add('hidden');
		btnLightboxPrev.classList.add('hidden');
		btnLightboxSlideshowPlay.classList.add('hidden');
	}

	let maximizeElement = lightboxImg;
	if(element.classList.contains('video-item')) {
		maximizeElement = lightboxVideo;
		lightboxVideo.classList.remove('hidden');
		lightboxImg.classList.add('hidden');
	} else {
		lightboxVideo.classList.add('hidden');
		lightboxImg.classList.remove('hidden');
	}

	let viewportOffset = element.getBoundingClientRect();
	maximizeElement.animate(
		[
			{ top:viewportOffset.top+'px', left:viewportOffset.left+'px', width:viewportOffset.width+'px', height:viewportOffset.height+'px' },
			{ top:'var(--lightboxpadtop)', left:'var(--lightboxpad)', width:'calc(100% - (var(--lightboxpad) * 2))', height:'calc(100% - var(--lightboxpad) - var(--lightboxpadtop))' },
		],
		{ duration: LIGHTBOX_ANIM_DURATION, easing: 'ease-in-out' }
	);
	maximizeElement.animate(
		[
			{ opacity: '0' },
			{ opacity: '1' },
		],
		{ duration: LIGHTBOX_ANIM_DURATION/4, easing: 'ease-in-out' }
	);
	[lightboxBack, lightboxTop, btnLightboxPrev, btnLightboxNext].forEach(function(item) {
		item.animate(
			[
				{ opacity: '0' },
				{ opacity: '1' },
			],
			{ duration: LIGHTBOX_ANIM_DURATION, easing: 'ease-in-out' }
		);
	});
	lightbox.style.display = 'block';
}

function lightboxClose() {
	++lightboxImageRequest;
	lightboxSetLoading(false);
	lightboxSlideshowPause();

	let maximizeElement = lightboxImg;
	if(lightboxSlides[lightboxSlideIndex].tagName == 'VIDEO') {
		maximizeElement = lightboxVideo;
		lightboxVideo.pause();
	}

	let viewportOffset = lightboxSlides[lightboxSlideIndex].getBoundingClientRect();
	maximizeElement.animate(
		[
			{ top: viewportOffset.top+'px', left: viewportOffset.left+'px', width: viewportOffset.width+'px', height: viewportOffset.height+'px' },
		],
		{ duration: LIGHTBOX_ANIM_DURATION, easing: 'ease-in-out' }
	).onfinish = (event) => {
		lightbox.style.display = '';
	};
	setTimeout(function(e){
		maximizeElement.animate(
			[
				{ opacity: '1' },
				{ opacity: '0' },
			],
			{ duration: LIGHTBOX_ANIM_DURATION/4, easing: 'ease-in-out' }
		);
	}, LIGHTBOX_ANIM_DURATION/4*3).onfinish = (event) => {
		lightbox.style.display = '';
	};
	[lightboxBack, lightboxTop, btnLightboxPrev, btnLightboxNext].forEach(function(item) {
		item.animate(
			[
				{ opacity: '1' },
				{ opacity: '0' },
			],
			{ duration: LIGHTBOX_ANIM_DURATION, easing: 'ease-in-out' }
		).onfinish = (event) => {
			lightbox.style.display = '';
		};
	});
	lightboxFullscreenExit();
}

function lightboxNext(step, manual = false) {
	if(!lightboxSlides.length) return;
	const request = ++lightboxImageRequest;
	lightboxSetLoading(manual);
	lightboxVideo.pause();
	lightboxChapters.replaceChildren();
	lightboxUpdateInfoButton();

	if(lightboxSlideIndex + step >= lightboxSlides.length) {
		// jump to first if next btn clicked on last element
		lightboxSlideIndex = 0;
	} else if(lightboxSlideIndex + step < 0) {
		// jump to last if prev btn clicked on first element
		lightboxSlideIndex = lightboxSlides.length - 1;
	} else {
		// jump to direct neighbour
		lightboxSlideIndex += step;
	}

	// setup download btn
	btnLightboxDownload.href = lightboxSlides[lightboxSlideIndex].getAttribute('media_src');
	btnLightboxDownload.download = lightboxSlides[lightboxSlideIndex].getAttribute('media_filename');

	// setup video or img element
	if(lightboxSlides[lightboxSlideIndex].tagName == 'VIDEO') {
		lightboxSetLoading(false);
		// remove prev text tracks
		// creating a new video element is necessary for working chapters in Firefox
		let element = document.getElementById('lightboxVideo');
		if(element) element.remove();
		element = document.createElement('VIDEO');
		element.id = 'lightboxVideo';
		element.controls = true;
		element.setAttribute('playsinline', true);
		element.addEventListener('loadeddata', function(){
			// ignore late events from a video which is no longer displayed
			if(request !== lightboxImageRequest) return;
			lightboxChapters.replaceChildren();
			for(var i=0; i<lightboxVideo.textTracks.length; i++) {
				if(lightboxVideo.textTracks[i].kind != 'chapters') continue;
				for(var n=0; n<lightboxVideo.textTracks[i].cues.length; n++) {
					//console.log(lightboxVideo.textTracks[i].cues[n]);
					let cuePoint = lightboxVideo.textTracks[i].cues[n];
					let btn = document.createElement('A');
					btn.classList.add('chapter');
					btn.href = '#';
					let spnTime = document.createElement('SPAN');
					spnTime.classList.add('time');
					spnTime.innerText = formatSeconds(cuePoint.startTime);
					let spnText = document.createElement('SPAN');
					spnText.innerText = cuePoint.text;
					btn.appendChild(spnTime);
					btn.appendChild(spnText);
					btn.addEventListener('click', function(e){
						e.preventDefault();
						lightboxVideo.currentTime = cuePoint.startTime;
						lightboxVideo.play();
					});
					lightboxChapters.appendChild(btn);
				}
			}
			lightboxUpdateInfoButton();
		});
		lightbox.insertBefore(element, lightboxChapterContainer);
		// add new text tracks
		let elements = lightboxSlides[lightboxSlideIndex].querySelectorAll('track');
		for(i = 0; i < elements.length; i ++) {
			let clone = elements[i].cloneNode();
			lightboxVideo.appendChild(clone);
		}

		lightboxVideo.classList.remove('hidden');
		lightboxImg.classList.add('hidden');
		lightboxVideo.src = lightboxSlides[lightboxSlideIndex].src;

		element.addEventListener('ended', function(){
			if(btnLightboxSlideshowPlay.classList.contains('hidden')) {
				// continue slideshow when ended
				lightboxSlideshowPlay();
				lightboxNext(1);
			}
		});
		if(btnLightboxSlideshowPlay.classList.contains('hidden')) {
			// pause slideshow until video ended
			lightboxSlideshowPause(false);
			lightboxVideo.play();
		}
	} else {
		lightboxVideo.classList.add('hidden');
		lightboxImg.classList.remove('hidden');
		const source = lightboxSlides[lightboxSlideIndex].getAttribute('media_src');
		const loadImage = function() {
			if(request !== lightboxImageRequest) return;
			lightboxImg.onload = null;
			lightboxImg.onerror = null;
			if(manual) {
				const finished = function() {
					if(request === lightboxImageRequest) lightboxSetLoading(false);
				};
				lightboxImg.onerror = finished;
				lightboxImg.onload = function() {
					if(request !== lightboxImageRequest) return;
					// Wait for load first: decode() can reject while a new source is pending.
					const displayed = function() {
						requestAnimationFrame(() => requestAnimationFrame(finished));
					};
					if(typeof lightboxImg.decode === 'function') {
						lightboxImg.decode().then(displayed, displayed);
					} else {
						displayed();
					}
				};
			}
			lightboxImg.src = source;
		};
		if(manual) {
			// Give the browser a paint opportunity before starting the image request.
			requestAnimationFrame(() => requestAnimationFrame(loadImage));
		} else {
			loadImage();
		}
	}

	// update text
	lightboxCaptionTitle.innerText = lightboxSlides[lightboxSlideIndex].getAttribute('media_title');
	lightboxCaptionText.innerText = lightboxSlides[lightboxSlideIndex].getAttribute('media_subtitle');
}

var lightboxInfoVisible = false;
function lightboxUpdateInfoButton() {
	// the info button toggles the chapter list, so only offer it if there are chapters
	const hasChapters = lightboxChapters.children.length > 0;
	lightboxChapterContainer.classList.toggle('visible', hasChapters && lightboxInfoVisible);
	btnLightboxInfoOpen.classList.toggle('hidden', !hasChapters || lightboxInfoVisible);
	btnLightboxInfoClose.classList.toggle('hidden', !hasChapters || !lightboxInfoVisible);
}
function lightboxInfoOpen() {
	lightboxInfoVisible = true;
	lightboxUpdateInfoButton();
}
function lightboxInfoClose() {
	lightboxInfoVisible = false;
	lightboxUpdateInfoButton();
}

function lightboxFullscreen() {
	if(lightbox.requestFullscreen) {
		lightbox.requestFullscreen();
	} else if(lightbox.webkitRequestFullscreen) {
		lightbox.webkitRequestFullscreen();
	}
	btnLightboxFullscreen.classList.add('hidden');
	btnLightboxFullscreenExit.classList.remove('hidden');
	lightbox.classList.add('fullscreen');
}
function lightboxFullscreenExit() {
	if(!window.screenTop && !window.screenY) {
		if(document.exitFullscreen) {
			document.exitFullscreen();
		} else if(document.webkitExitFullscreen) {
			document.webkitExitFullscreen();
		}
	}
	btnLightboxFullscreen.classList.remove('hidden');
	btnLightboxFullscreenExit.classList.add('hidden');
	lightbox.classList.remove('fullscreen');
}

var lightboxSlideshowInterval = null;
function lightboxSlideshowPlay() {
	if(lightboxVideo.paused) {
		lightboxSlideshowInterval = setInterval(function(e){
			lightboxNext(1);
		}, 3000);
	}
	lightbox.classList.add('slideshow');
	btnLightboxSlideshowPlay.classList.add('hidden');
	btnLightboxSlideshowPause.classList.remove('hidden');
}
function lightboxSlideshowPause(switchButton=true) {
	clearInterval(lightboxSlideshowInterval);
	lightboxSlideshowInterval = null;
	if(switchButton) {
		lightbox.classList.remove('slideshow');
		btnLightboxSlideshowPlay.classList.remove('hidden');
		btnLightboxSlideshowPause.classList.add('hidden');
	}
}
