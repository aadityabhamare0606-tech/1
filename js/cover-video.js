(() => {
    function initializeCover(cover) {
        const video = cover.querySelector(".im-cover-video__video");
        const duration = 1000 * Number.parseFloat(cover.dataset.duration || "5");
        let isStarted = false;
        let endingSoonDispatched = false;

        document.dispatchEvent(new CustomEvent("iw:lock-scroll"));

        function dispatchEndingSoon() {
            if (endingSoonDispatched) {
                return;
            }

            endingSoonDispatched = true;
            document.dispatchEvent(new CustomEvent("iw:cover-ending-soon"));
        }

        function closeCover() {
            if (cover.classList.contains("is-closing") || cover.style.display === "none") {
                return;
            }

            dispatchEndingSoon();
            if (video) {
                video.pause();
            }
            cover.classList.add("is-closing");
            document.dispatchEvent(new CustomEvent("iw:cover-closing"));
            window.setTimeout(() => {
                cover.style.display = "none";
                document.dispatchEvent(new CustomEvent("iw:unlock-scroll"));
                document.dispatchEvent(new CustomEvent("iw:cover-opened"));
            }, 1300);
        }

        if (!video) {
            window.setTimeout(dispatchEndingSoon, Math.max(0, duration - 1000));
            window.setTimeout(closeCover, duration);
            return;
        }

        video.addEventListener("playing", () => {
            cover.classList.add("is-video-ready");
        }, { once: true });

        function scheduleClose() {
            window.setTimeout(dispatchEndingSoon, Math.max(0, duration - 1000));
            window.setTimeout(closeCover, duration);
        }

        video.addEventListener("ended", closeCover);
        cover.addEventListener("click", () => {
            if (isStarted) {
                return;
            }

            isStarted = true;
            document.dispatchEvent(new CustomEvent("iw:cover-started"));

            document.querySelectorAll("audio, video").forEach((media) => {
                if (
                    media === video
                    || !media.paused
                    || media.matches(".im-music-toggle__audio")
                ) {
                    return;
                }

                const wasMuted = media.muted;
                media.muted = true;
                media.play().then(() => {
                    media.pause();
                    media.muted = wasMuted;
                }).catch(() => {
                    media.muted = wasMuted;
                });
            });

            const playback = video.play();
            if (!playback || typeof playback.then !== "function") {
                cover.classList.add("is-playing");
                scheduleClose();
                return;
            }

            playback.then(() => {
                cover.classList.add("is-playing");
                scheduleClose();
            }).catch(() => {
                isStarted = false;
            });
        });
    }

    document.addEventListener("DOMContentLoaded", () => {
        document.querySelectorAll(".im-cover-video").forEach(initializeCover);
    });
})();
