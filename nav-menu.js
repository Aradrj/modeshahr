/* ==========================================================================
   MODESHAHR — Bulletproof Portal Three-Dot Menu Controller
   Portals dropdown into document.body so no parent overflow/clip/stacking
   context can ever hide or block clicks on Desktop or Mobile.
   ========================================================================== */
(function () {
  "use strict";

  function initThreeDotMenu() {
    const wraps = document.querySelectorAll("[data-nav-more-wrap]");
    if (!wraps.length) return;

    wraps.forEach((wrap) => {
      const btn = wrap.querySelector("[data-nav-more-btn]");
      const dropdown = wrap.querySelector("[data-nav-more-dropdown]");
      if (!btn || !dropdown) return;

      // Portal dropdown directly to body so site-navbar overflow/backdrop-filter never clips it
      if (dropdown.parentNode !== document.body) {
        document.body.appendChild(dropdown);
      }

      function positionDropdown() {
        const rect = btn.getBoundingClientRect();
        const rightGap = Math.max(10, Math.round(window.innerWidth - rect.right));
        const topPos = Math.round(rect.bottom + 8);
        dropdown.style.top = topPos + "px";
        dropdown.style.right = rightGap + "px";
        dropdown.style.left = "auto";
      }

      function setOpen(open) {
        if (open) {
          positionDropdown();
        }
        btn.setAttribute("aria-expanded", open ? "true" : "false");
        dropdown.classList.toggle("is-open", open);
        dropdown.setAttribute("aria-hidden", open ? "false" : "true");
      }

      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const isOpen = dropdown.classList.contains("is-open");
        setOpen(!isOpen);
      });

      // Prevent scrollytelling touch handlers on window from hijacking touches inside the dropdown
      dropdown.addEventListener("touchstart", (e) => {
        e.stopPropagation();
      }, { passive: true });
      dropdown.addEventListener("touchmove", (e) => {
        e.stopPropagation();
      }, { passive: true });
      dropdown.addEventListener("wheel", (e) => {
        e.stopPropagation();
      }, { passive: true });

      dropdown.addEventListener("click", (e) => {
        e.stopPropagation();
        const link = e.target.closest("a");
        if (link) {
          setOpen(false);
        }
      });

      document.addEventListener("click", (e) => {
        if (
          dropdown.classList.contains("is-open") &&
          !btn.contains(e.target) &&
          !dropdown.contains(e.target)
        ) {
          setOpen(false);
        }
      });

      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && dropdown.classList.contains("is-open")) {
          setOpen(false);
          btn.focus();
        }
      });

      window.addEventListener("resize", () => {
        if (dropdown.classList.contains("is-open")) {
          positionDropdown();
        }
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initThreeDotMenu);
  } else {
    initThreeDotMenu();
  }
})();
