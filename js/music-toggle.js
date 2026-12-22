(() => {
    function initializeMusicToggle(toggle) {
        const audio = toggle.querySelector(".im-music-toggle__audio");
        const button = toggle.querySelector(".im-music-toggle__btn");

        if (!audio || !button) {
            return;
        }

        const volume = Math.min(1, Math.max(0, Number.parseFloat(toggle.dataset.volume || "0.4")));
        const fadeIn = Math.max(0, Number.parseFloat(toggle.dataset.fadeIn || "0")) * 1000;
        const fadeOut = Math.max(0, Number.parseFloat(toggle.dataset.fadeOut || "0")) * 1000;
        const startOnLoad = toggle.dataset.startOnLoad === "true";
        let animationFrame = 0;
        let isStarting = false;
        let isFadingOut = false;
        let playbackAttempt = 0;
        let gestureAttemptInProgress = false;

        function setPlaying(isPlaying) {
            toggle.classList.toggle("im-music-toggle--playing", isPlaying);
            button.setAttribute(
                "aria-label",
                isPlaying ? "Pause background music" : "Play background music"
            );
            if (isPlaying) {
                button.removeAttribute("title");
            }
        }

        function reportPlaybackError(error) {
            setPlaying(false);
            button.setAttribute("aria-label", "Play background music");
            button.title = "Autoplay may be blocked. Tap anywhere or use this button to start the music.";
            console.error("Background music could not start:", error);
        }

        function removeGestureRetry() {
            document.removeEventListener("pointerdown", retryFromGesture, true);
            document.removeEventListener("touchstart", retryFromGesture, true);
            document.removeEventListener("keydown", retryFromGesture, true);
            document.removeEventListener("iw:cover-started", retryFromCoverStart);
        }

        function requestPlaybackRetry(force) {
            if (!audio.paused) {
                removeGestureRetry();
                return;
            }

            if (gestureAttemptInProgress && !force) {
                return;
            }

            gestureAttemptInProgress = true;
            void startPlayback(true).finally(() => {
                gestureAttemptInProgress = false;
            });
        }

        function retryFromGesture() {
            requestPlaybackRetry(false);
        }

        function retryFromCoverStart() {
            requestPlaybackRetry(true);
        }

        function fadeTo(targetVolume, duration, onComplete) {
            window.cancelAnimationFrame(animationFrame);

            if (duration <= 0) {
                audio.volume = targetVolume;
                if (onComplete) {
                    onComplete();
                }
                return;
            }

            const startVolume = audio.volume;
            const startTime = performance.now();

            function animate(now) {
                const progress = Math.min(1, (now - startTime) / duration);
                const eased = targetVolume > startVolume
                    ? progress * progress
                    : 1 - (1 - progress) * (1 - progress);
                audio.volume = startVolume + (targetVolume - startVolume) * eased;

                if (progress < 1) {
                    animationFrame = window.requestAnimationFrame(animate);
                    return;
                }

                animationFrame = 0;
                if (onComplete) {
                    onComplete();
                }
            }

            animationFrame = window.requestAnimationFrame(animate);
        }

        async function startPlayback(fromGesture = false) {
            if ((isStarting && !fromGesture) || !audio.paused) {
                return;
            }

            isStarting = true;
            const attempt = ++playbackAttempt;
            isFadingOut = false;
            window.cancelAnimationFrame(animationFrame);
            audio.muted = false;
            audio.volume = fadeIn > 0 ? 0 : volume;
            button.setAttribute("aria-label", "Play background music");
            button.removeAttribute("title");

            try {
                await audio.play();
                if (attempt !== playbackAttempt) {
                    return;
                }
                button.removeAttribute("title");
                if (fadeIn > 0) {
                    fadeTo(volume, fadeIn);
                }
            } catch (error) {
                if (attempt !== playbackAttempt) {
                    return;
                }
                audio.volume = volume;
                reportPlaybackError(error);
            } finally {
                if (attempt === playbackAttempt) {
                    isStarting = false;
                }
            }
        }

        function pausePlayback() {
            if (isFadingOut) {
                isFadingOut = false;
                fadeTo(volume, fadeIn || 400);
                return;
            }

            if (fadeOut > 0 && audio.volume > 0) {
                isFadingOut = true;
                fadeTo(0, fadeOut, () => {
                    isFadingOut = false;
                    audio.pause();
                });
                return;
            }

            audio.pause();
        }

        audio.addEventListener("playing", () => {
            setPlaying(true);
            removeGestureRetry();
        });
        audio.addEventListener("pause", () => setPlaying(false));
        audio.addEventListener("ended", () => setPlaying(false));
        audio.addEventListener("error", () => {
            reportPlaybackError(new Error(`Audio loading failed (media error ${audio.error?.code || "unknown"}).`));
        });

        button.addEventListener("click", () => {
            if (audio.paused) {
                void startPlayback();
            } else {
                pausePlayback();
            }
        });

        setPlaying(false);
        if (startOnLoad) {
            document.addEventListener("pointerdown", retryFromGesture, { capture: true, passive: true });
            document.addEventListener("touchstart", retryFromGesture, { capture: true, passive: true });
            document.addEventListener("keydown", retryFromGesture, true);
            document.addEventListener("iw:cover-started", retryFromCoverStart);
            void startPlayback();
        }
    }

    document.addEventListener("DOMContentLoaded", () => {
        document.querySelectorAll(".im-music-toggle").forEach(initializeMusicToggle);
    });
})();
