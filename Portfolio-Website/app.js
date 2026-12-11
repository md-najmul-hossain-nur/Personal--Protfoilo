"use strict";

(() => {
    const EMAIL_ADDRESS = "mnajmulhossainnur@gmail.com";
    const MAX_LENGTHS = {
        name: 100,
        email: 254,
        topic: 150,
        message: 3000
    };
    const RESUBMIT_COOLDOWN_MS = 15000;

    // Mobile Navigation
    const menuBtn = document.getElementById("menuBtn");
    const navMenu = document.getElementById("navMenu");

    function setMenuOpen(open) {
        if (!menuBtn || !navMenu) return;
        navMenu.classList.toggle("open", open);
        menuBtn.setAttribute("aria-expanded", String(open));
    }

    if (menuBtn && navMenu) {
        menuBtn.addEventListener("click", () => {
            const isOpen = navMenu.classList.contains("open");
            setMenuOpen(!isOpen);
        });

        navMenu.querySelectorAll("a").forEach((link) => {
            link.addEventListener("click", () => {
                setMenuOpen(false);
            });
        });

        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && navMenu.classList.contains("open")) {
                setMenuOpen(false);
                menuBtn.focus();
            }
        });

        document.addEventListener("click", (event) => {
            if (
                navMenu.classList.contains("open") &&
                event.target instanceof Node &&
                !navMenu.contains(event.target) &&
                !menuBtn.contains(event.target)
            ) {
                setMenuOpen(false);
            }
        });
    }

    // Contact Form
    const contactForm = document.getElementById("contactForm");
    const formStatus = document.getElementById("formStatus");
    const contactSubmitBtn = document.getElementById("contactSubmitBtn");

    let isSubmitting = false;
    let lastSubmittedAt = 0;
    let lastSubmittedSignature = "";

    function setFormErrorWithMailto(prefixText, suffixText) {
        if (!formStatus) return;
        formStatus.className = "form-status error";
        const mailLink = document.createElement("a");
        mailLink.className = "inline-link";
        mailLink.href = `mailto:${EMAIL_ADDRESS}`;
        mailLink.textContent = EMAIL_ADDRESS;

        formStatus.replaceChildren(
            document.createTextNode(prefixText),
            mailLink,
            document.createTextNode(suffixText)
        );
    }

    function setFormStatus(type, message) {
        if (!formStatus) return;
        formStatus.className = `form-status ${type}`;
        formStatus.textContent = message;
    }

    function isExpectedFormSubmitEndpoint(urlString) {
        try {
            const parsed = new URL(urlString, window.location.origin);
            return parsed.protocol === "https:" && parsed.hostname === "formsubmit.co" && parsed.pathname.startsWith("/ajax/");
        } catch (_) {
            return false;
        }
    }

    if (contactForm && formStatus && contactSubmitBtn) {
        contactForm.addEventListener("submit", async (event) => {
            event.preventDefault();

            if (isSubmitting) {
                return;
            }

            if (!contactForm.checkValidity()) {
                contactForm.reportValidity();
                return;
            }

            const honeyVal = (contactForm.elements._honey?.value || "").trim();
            if (honeyVal.length > 0) {
                // Silent rejection for automated honeypot fills
                setFormStatus("error", "Unable to submit this request.");
                return;
            }

            const nameVal = (contactForm.elements.name?.value || "").trim();
            const emailVal = (contactForm.elements.email?.value || "").trim();
            const topicVal = (contactForm.elements.topic?.value || "").trim();
            const messageVal = (contactForm.elements.message?.value || "").trim();

            if (nameVal.length < 2 || nameVal.length > MAX_LENGTHS.name) {
                setFormStatus("error", `Please enter a name between 2 and ${MAX_LENGTHS.name} characters.`);
                contactForm.elements.name?.focus();
                return;
            }
            if (emailVal.length > MAX_LENGTHS.email) {
                setFormStatus("error", `Email address must be at most ${MAX_LENGTHS.email} characters.`);
                contactForm.elements.email?.focus();
                return;
            }
            if (topicVal.length < 2 || topicVal.length > MAX_LENGTHS.topic) {
                setFormStatus("error", `Please enter a subject between 2 and ${MAX_LENGTHS.topic} characters.`);
                contactForm.elements.topic?.focus();
                return;
            }
            if (messageVal.length < 10 || messageVal.length > MAX_LENGTHS.message) {
                setFormStatus("error", `Please enter a message between 10 and ${MAX_LENGTHS.message} characters.`);
                contactForm.elements.message?.focus();
                return;
            }

            const signature = `${nameVal}|${emailVal}|${topicVal}|${messageVal}`;
            const now = Date.now();
            if (signature === lastSubmittedSignature && now - lastSubmittedAt < RESUBMIT_COOLDOWN_MS) {
                setFormStatus("error", "This message was already sent. Please wait a moment before sending again.");
                return;
            }

            if (!isExpectedFormSubmitEndpoint(contactForm.action)) {
                setFormErrorWithMailto(
                    "Form endpoint configuration error. Please email ",
                    " directly."
                );
                return;
            }

            isSubmitting = true;
            contactSubmitBtn.disabled = true;
            contactSubmitBtn.textContent = "Sending...";
            contactForm.setAttribute("aria-busy", "true");
            setFormStatus("pending", "Sending message...");

            try {
                const payload = new FormData(contactForm);
                payload.set("name", nameVal);
                payload.set("email", emailVal);
                payload.set("topic", topicVal);
                payload.set("message", messageVal);

                const response = await fetch(contactForm.action, {
                    method: "POST",
                    body: payload,
                    headers: { Accept: "application/json" }
                });

                let data = null;
                try {
                    data = await response.json();
                } catch (_) {
                    data = null;
                }

                const confirmed = response.ok && data && (data.success === true || data.success === "true");
                if (!confirmed) {
                    const serverMsg = data && data.message ? String(data.message) : "Submission could not be confirmed.";
                    throw new Error(serverMsg);
                }

                lastSubmittedAt = Date.now();
                lastSubmittedSignature = signature;
                setFormStatus("success", "Message sent successfully. Thank you for reaching out.");
                contactForm.reset();
            } catch (_) {
                setFormErrorWithMailto(
                    "Unable to send right now. Please try again or email ",
                    " directly."
                );
            } finally {
                isSubmitting = false;
                contactSubmitBtn.disabled = false;
                contactSubmitBtn.textContent = "Send Message";
                contactForm.removeAttribute("aria-busy");
            }
        });
    }

    // Back to Top Button
    const backToTopBtn = document.getElementById("backToTop");
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    if (backToTopBtn) {
        window.addEventListener("scroll", () => {
            backToTopBtn.classList.toggle("show", window.scrollY > 350);
        }, { passive: true });

        backToTopBtn.addEventListener("click", () => {
            window.scrollTo({
                top: 0,
                behavior: prefersReducedMotion.matches ? "auto" : "smooth"
            });
        });
    }
})();
