(function () {
  "use strict";

  function getBackendUrl() {
    if (typeof BACKEND !== "undefined" && BACKEND) return String(BACKEND).replace(/\/$/, "");
    if (typeof window !== "undefined" && window.BACKEND) return String(window.BACKEND).replace(/\/$/, "");
    return "";
  }

  function resolveImageUrl(img) {
    if (!img) return "";
    var s = String(img).trim();
    if (s.startsWith("members/")) {
      var base = getBackendUrl();
      return (base ? base : "") + "/api/images/" + s;
    }
    return s;
  }

  function resolveApiUrl(source) {
    var s = String(source || "").trim();
    var base = getBackendUrl();

    // Map known panel names / files to public API endpoints
    var panelMap = {
      "/executives.json": "executive",
      "executives.json": "executive",
      "executive": "executive",
      "executives": "executive",
      "/teachers.json": "teacher",
      "teachers.json": "teacher",
      "teacher": "teacher",
      "teachers": "teacher",
      "/advisors.json": "advisor",
      "advisors.json": "advisor",
      "advisor": "advisor",
      "advisors": "advisor",
      "/alumni.json": "alumni",
      "alumni.json": "alumni",
      "alumni": "alumni"
    };

    var panel = panelMap[s.toLowerCase()];
    if (panel) {
      if (base) return base + "/api/public/members?panel=" + panel;
      return "/" + panel + (panel === "alumni" ? "" : "s") + ".json";
    }

    if (s.startsWith("http://") || s.startsWith("https://") || s.startsWith("/api/")) {
      return s;
    }

    return base ? base + "/api/public/members?panel=" + encodeURIComponent(s) : s;
  }

  

  function getInitials(name) {
    return name
      .trim()
      .split(/\s+/)
      .map(function (w) { return w.charAt(0).toUpperCase(); })
      .join("");
  }

  function memberCard(member, index) {
    var rawImage = member.image || member.image_url || "";
    var src = resolveImageUrl(rawImage);
    var initials = getInitials(member.name || "");
    var escapedInitials = encodeURIComponent(initials);

    if (!src) {
      src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Crect fill='%231a1f2e' width='400' height='400'/%3E%3Ctext fill='%234a5568' font-size='120' x='200' y='220' text-anchor='middle' font-family='Inter,sans-serif'%3E" + escapedInitials + "%3C/text%3E%3C/svg%3E";
    }

    return (
      '<div class="member-card" data-member-index="' + index + '" style="cursor: pointer;">' +
        '<div class="member-img-wrapper skeleton">' +
          '<img class="member-img" src="' + src + '" alt="' + (member.name || "") + '" loading="lazy" onerror="this.src=\'data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27400%27 height=%27400%27%3E%3Crect fill=%27%231a1f2e%27 width=%27400%27 height=%27400%27/%3E%3Ctext fill=%27%234a5568%27 font-size=%27120%27 x=%27200%27 y=%27220%27 text-anchor=%27middle%27 font-family=%27Inter,sans-serif%27%3E' + escapedInitials + '%3C/text%3E%3C/svg%3E\';this.parentElement.classList.remove(\'skeleton\')" onload="this.parentElement.classList.remove(\'skeleton\')">' +
        '</div>' +
        '<div class="member-card-text">' +
          '<h3 class="member-name">' + (member.name || "") + '</h3>' +
          '<p class="member-role">' + (member.role || member.panel_name || "") + '</p>' +
        '</div>' +
      '</div>'
    );
  }

  function setupCardClicks(container) {
    container.addEventListener("click", function (e) {
      var card = e.target.closest(".member-card");
      if (!card) return;
      var index = card.getAttribute("data-member-index");
      if (index === null || index === undefined) return;
      var member = container.memberData[index];
      if (member) {
        window.openProfileModal(member);
      }
    });
  }

  window.renderMembers = function (source, containerId) {
    var container = document.getElementById(containerId);
    if (!container) return;

    var limit = container.hasAttribute("data-limit")
      ? parseInt(container.getAttribute("data-limit"), 10)
      : Infinity;

    var endpointUrl = resolveApiUrl(source);

    fetch(endpointUrl)
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (data) {
        var items = Array.isArray(data) ? data : [];
        if (limit < Infinity) items = items.slice(0, limit);
        container.memberData = items;
        container.innerHTML = items.map(function (item, index) {
          return memberCard(item, index);
        }).join("");
        setupCardClicks(container);
        initStagger(container);
      })
      .catch(function (err) {
        console.error("members.js: failed to load from " + endpointUrl, err);
      });
  };

  /* --- MODAL LOGIC INJECTION --- */
  if (!window.openProfileModal) {
    window.openProfileModal = function (member, isAlumni) {
      var modal = document.getElementById("profile-detail-modal");
      if (!modal) {
        modal = document.createElement("div");
        modal.id = "profile-detail-modal";
        modal.className = "profile-detail-modal";
        modal.innerHTML = 
          '<div class="profile-modal-backdrop"></div>' +
          '<div class="profile-modal-container">' +
            '<button class="profile-modal-close" aria-label="Close modal">×</button>' +
            '<div class="profile-modal-card-wrapper">' +
              '<button class="profile-info-btn" aria-label="Toggle Details">' +
                '<svg class="info-svg" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>' +
                '<svg class="back-svg" viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>' +
              '</button>' +
              '<div class="profile-modal-card">' +
                '<div class="profile-card-front">' +
                  '<div class="profile-card-img-container">' +
                    '<img class="profile-card-img" src="" alt="">' +
                  '</div>' +
                  '<div class="profile-card-text">' +
                    '<h2 class="profile-front-name"></h2>' +
                    '<p class="profile-front-role"></p>' +
                  '</div>' +
                '</div>' +
                '<div class="profile-card-back">' +
                  '<div class="profile-card-batch"></div>' +
                  '<div class="profile-card-scrollable"></div>' +
                  
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>';
        document.body.appendChild(modal);

        var closeBtn = modal.querySelector(".profile-modal-close");
        var backdrop = modal.querySelector(".profile-modal-backdrop");
        var infoBtn = modal.querySelector(".profile-info-btn");
        var wrapper = modal.querySelector(".profile-modal-card-wrapper");
        var setBackgroundInteractions = function (allow) {
          var pointerVal = allow ? "" : "none";
          var selectors = [".scroll-container", ".page-header", ".page-content", ".navbar", ".site-footer"];
          for (var i = 0; i < selectors.length; i++) {
            var el = document.querySelector(selectors[i]);
            if (el) el.style.pointerEvents = pointerVal;
          }
        };

        var closeModal = function () {
          modal.classList.remove("active");
          document.body.style.overflow = "";
          document.documentElement.style.overflow = "";
          var scrollContainer = document.querySelector(".scroll-container");
          if (scrollContainer) {
            scrollContainer.style.overflowY = "";
          }
          setBackgroundInteractions(true);
          setTimeout(function () {
            wrapper.classList.remove("flipped-state");
          }, 400);
        };

        closeBtn.addEventListener("click", closeModal);
        backdrop.addEventListener("click", closeModal);
        infoBtn.addEventListener("click", function () {
          wrapper.classList.toggle("flipped-state");
        });

        modal.addEventListener("click", function (e) {
          // Close when clicking outside the card wrapper / close button
          if (!e.target.closest('.profile-modal-card-wrapper') && !e.target.closest('.profile-modal-close')) {
            closeModal();
          }
        });

        document.addEventListener("keydown", function (e) {
          if (e.key === "Escape" && modal.classList.contains("active")) {
            closeModal();
          }
        });

        // Touch/scroll locking on backdrop and background
        modal.addEventListener("touchmove", function (e) {
          var scrollable = e.target.closest(".profile-card-scrollable");
          if (scrollable) {
            var scrollTop = scrollable.scrollTop;
            var scrollHeight = scrollable.scrollHeight;
            var clientHeight = scrollable.clientHeight;
            var contentHeight = scrollHeight - clientHeight;
            
            if (contentHeight <= 0) {
              e.preventDefault();
              return;
            }
            
            var touch = e.touches[0] || e.changedTouches[0];
            var isSwipingDown = touch.clientY > (scrollable.lastTouchY || 0);
            scrollable.lastTouchY = touch.clientY;
            
            if (scrollTop <= 0 && isSwipingDown) {
              e.preventDefault();
            } else if (scrollTop >= contentHeight && !isSwipingDown) {
              e.preventDefault();
            }
          } else {
            e.preventDefault();
          }
        }, { passive: false });

        modal.addEventListener("touchstart", function (e) {
          var scrollable = e.target.closest(".profile-card-scrollable");
          if (scrollable && e.touches.length > 0) {
            scrollable.lastTouchY = e.touches[0].clientY;
          }
        }, { passive: true });
      }

      var name = member.name || "";
      var role = member.role || member.panel_name || "";
      var rawImage = member.image || member.image_url || "";
      var image = resolveImageUrl(rawImage);
      
      var initials = name.split(" ").map(function (w) { return w.charAt(0); }).join("").substring(0, 2).toUpperCase();
      var escapedInitials = encodeURIComponent(initials);

      if (!image) {
        image = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Crect fill='%231a1f2e' width='400' height='400'/%3E%3Ctext fill='%234a5568' font-size='120' x='200' y='220' text-anchor='middle' font-family='Inter,sans-serif'%3E" + escapedInitials + "%3C/text%3E%3C/svg%3E";
      }

      var imgEl = modal.querySelector(".profile-card-img");
      imgEl.src = image;
      imgEl.alt = name;
      imgEl.onerror = function () {
        this.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Crect fill='%231a1f2e' width='400' height='400'/%3E%3Ctext fill='%234a5568' font-size='120' x='200' y='220' text-anchor='middle' font-family='Inter,sans-serif'%3E" + escapedInitials + "%3C/text%3E%3C/svg%3E";
      };

      modal.querySelector(".profile-front-name").textContent = name;
      modal.querySelector(".profile-front-role").textContent = role;

      var scrollable = modal.querySelector(".profile-card-scrollable");
      scrollable.innerHTML = generateProfileDetailsHTML(member, isAlumni);
      scrollable.scrollTop = 0;

      var batchEl = modal.querySelector(".profile-card-batch");
      if (batchEl) {
        if (isAlumni && member.year) {
          batchEl.textContent = member.year;
          batchEl.style.display = "block";
        } else {
          batchEl.textContent = "";
          batchEl.style.display = "none";
        }
      }

      
      modal.querySelector(".profile-modal-card-wrapper").classList.remove("flipped-state");
      modal.classList.add("active");
      
      // Lock scrolling on body and bento scroll container
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
      var scrollContainer = document.querySelector(".scroll-container");
      if (scrollContainer) {
        scrollContainer.style.overflowY = "hidden";
      }
      setBackgroundInteractions(false);
    };

    function generateProfileDetailsHTML(member, isAlumni) {
      var html = "";
      
      html += '<div class="profile-modal-details-header">';
      html += '  <h2 class="profile-detail-name">' + escapeHtml(member.name || "") + '</h2>';
      var designation = member.role || member.panel_name || "";
      if (designation) {
        html += '  <p class="profile-detail-role">' + escapeHtml(designation) + '</p>';
      }
      if (member.year && !isAlumni) {
        html += '  <p class="profile-detail-year">Batch: ' + escapeHtml(member.year) + '</p>';
      }
      html += '</div>';

      if (member.quote) {
        html += '<div class="profile-detail-quote">';
        html += '  <span class="quote-mark">“</span>';
        html += '  <p>' + escapeHtml(member.quote) + '</p>';
        html += '</div>';
      }

      return html;
    }

    function escapeHtml(str) {
      var d = document.createElement("div");
      d.appendChild(document.createTextNode(str));
      return d.innerHTML;
    }

    function escapeAttr(str) {
      return String(str).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    }
  }

  window.initStagger = function (container) {
    var section = container.closest('.snap-section');
    if (!section) return;
    if (section.classList.contains('card-stagger')) return;

    section.classList.add('card-stagger');

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('card-stagger-in');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.3 });

    observer.observe(section);

    // If already visible, trigger immediately
    var rect = section.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      section.classList.add('card-stagger-in');
      observer.unobserve(section);
    }
  };
})();
