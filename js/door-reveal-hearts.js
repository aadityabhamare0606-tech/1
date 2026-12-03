(() => {
    "use strict";

    const heartLanes = [14, 20, 26, 32, 68, 74, 80, 86];
    const heartColors = ["#ff3658", "#f12849", "#ff6477", "#e91e3d"];
    const fireworkColors = [
        [255, 54, 88],
        [241, 40, 73],
        [255, 214, 158],
        [255, 100, 119],
        [255, 242, 219]
    ];

    function createHeartFlow(card) {
        const stream = document.createElement("div");
        stream.className = "im-door-heart-stream";
        stream.setAttribute("aria-hidden", "true");

        let heartIndex = 0;
        const spawnHeart = () => {
            if (!stream.isConnected || document.hidden || stream.childElementCount >= 18) return;

            const lane = heartLanes[heartIndex % heartLanes.length];
            const position = Math.max(10, Math.min(90, lane + (Math.random() * 4 - 2)));
            const direction = position < 50 ? -1 : 1;
            const heart = document.createElement("span");
            heart.className = "im-door-card__heart";
            heart.textContent = "♥";
            heart.style.setProperty("--heart-x", `${position}%`);
            heart.style.setProperty("--heart-color", heartColors[heartIndex % heartColors.length]);
            heart.style.setProperty("--heart-size", `${24 + Math.floor(Math.random() * 4) * 6}px`);
            heart.style.setProperty("--heart-duration", `${5.4 + Math.random() * 1.6}s`);
            heart.style.setProperty("--heart-drift", `${direction * (18 + Math.random() * 16)}px`);
            heart.style.setProperty("--heart-turn", `${(Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * 14)}deg`);
            heartIndex += 1;
            heart.addEventListener("animationend", () => heart.remove(), { once: true });
            stream.appendChild(heart);
        };

        card.insertBefore(stream, card.firstChild);
        spawnHeart();
        window.setTimeout(spawnHeart, 220);
        window.setTimeout(spawnHeart, 440);

        const emitter = window.setInterval(() => {
            if (!stream.isConnected) {
                window.clearInterval(emitter);
                return;
            }

            spawnHeart();
        }, 420);
    }

    function createFireworkCelebration(card) {
        const canvas = document.createElement("canvas");
        canvas.className = "im-door-celebration-canvas";
        canvas.setAttribute("aria-hidden", "true");
        Object.assign(canvas.style, {
            inset: "0",
            pointerEvents: "none",
            position: "fixed",
            width: "100%",
            height: "100%",
            zIndex: "9999"
        });
        document.body.appendChild(canvas);

        const context = canvas.getContext("2d");
        if (!context) {
            canvas.remove();
            throw new Error("Could not create the wedding celebration canvas.");
        }

        let width = 0;
        let height = 0;
        const resize = () => {
            const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = Math.round(width * pixelRatio);
            canvas.height = Math.round(height * pixelRatio);
            context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        };

        resize();
        window.addEventListener("resize", resize);

        const cardBounds = card.getBoundingClientRect();
        const originY = Math.max(48, Math.min(height - 48, cardBounds.bottom - 12));
        const origins = [width * 0.12, width * 0.5, width * 0.88];
        const particles = [];
        const startTime = performance.now();
        const particlesPerBurst = 100;

        origins.forEach((originX, burstIndex) => {
            for (let index = 0; index < particlesPerBurst; index += 1) {
                const angle = (Math.PI * 2 * index) / particlesPerBurst + (Math.random() - 0.5) * 0.08;
                const speed = 1.7 + Math.random() * 3.3;
                particles.push({
                    x: originX,
                    y: originY,
                    previousX: originX,
                    previousY: originY,
                    velocityX: Math.cos(angle) * speed,
                    velocityY: Math.sin(angle) * speed,
                    startsAt: startTime + burstIndex * 180,
                    life: 1,
                    decay: 0.009 + Math.random() * 0.005,
                    radius: 1 + Math.random() * 1.6,
                    color: fireworkColors[Math.floor(Math.random() * fireworkColors.length)]
                });
            }
        });

        const render = (time) => {
            context.clearRect(0, 0, width, height);
            context.globalCompositeOperation = "lighter";

            for (let index = particles.length - 1; index >= 0; index -= 1) {
                const particle = particles[index];
                if (time < particle.startsAt) continue;

                particle.previousX = particle.x;
                particle.previousY = particle.y;
                particle.velocityX *= 0.985;
                particle.velocityY = particle.velocityY * 0.985 + 0.035;
                particle.x += particle.velocityX;
                particle.y += particle.velocityY;
                particle.life -= particle.decay;

                if (particle.life <= 0) {
                    particles.splice(index, 1);
                    continue;
                }

                const [red, green, blue] = particle.color;
                context.strokeStyle = `rgba(${red}, ${green}, ${blue}, ${particle.life})`;
                context.lineWidth = particle.radius;
                context.beginPath();
                context.moveTo(particle.previousX, particle.previousY);
                context.lineTo(particle.x, particle.y);
                context.stroke();
                context.fillStyle = context.strokeStyle;
                context.beginPath();
                context.arc(particle.x, particle.y, particle.radius * 0.7, 0, Math.PI * 2);
                context.fill();
            }

            context.globalCompositeOperation = "source-over";
            if (particles.length) {
                window.requestAnimationFrame(render);
                return;
            }

            window.removeEventListener("resize", resize);
            canvas.remove();
        };

        window.requestAnimationFrame(render);
    }

    function celebrate(card) {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        createFireworkCelebration(card);
        createHeartFlow(card);
    }

    function initializeCard(card) {
        let isOpen = false;
        let isDragging = false;
        let startY = 0;

        const reveal = () => {
            if (isOpen) return;
            isOpen = true;
            card.classList.add("is-open");
            celebrate(card);
        };

        const pull = card.querySelector(".im-door-card__pull");
        const handle = card.querySelector("[data-door-pull-handle]");

        if (!pull || !handle) {
            card.addEventListener("click", reveal, { once: true });
            return;
        }

        const setPullDistance = (distance) => {
            const boundedDistance = Math.max(0, Math.min(60, distance));
            handle.style.transform = `translateY(${boundedDistance}px)`;
            pull.style.setProperty("--im-pull-offset", `${boundedDistance}px`);
        };

        const finishPull = (event) => {
            if (!isDragging) return;
            isDragging = false;

            if (event.clientY - startY >= 38) {
                setPullDistance(60);
                reveal();
                return;
            }

            handle.style.transform = "";
            pull.style.setProperty("--im-pull-offset", "0px");
        };

        handle.addEventListener("pointerdown", (event) => {
            if (isOpen) return;
            isDragging = true;
            startY = event.clientY;
            handle.setPointerCapture(event.pointerId);
        });
        handle.addEventListener("pointermove", (event) => {
            if (isDragging) setPullDistance(event.clientY - startY);
        });
        handle.addEventListener("pointerup", finishPull);
        handle.addEventListener("pointercancel", finishPull);
        handle.addEventListener("keydown", (event) => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            reveal();
        });
    }

    document.addEventListener("DOMContentLoaded", () => {
        document.querySelectorAll(".im-door-card__card").forEach(initializeCard);
    });
})();
